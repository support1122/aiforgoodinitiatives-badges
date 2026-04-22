import mongoose from 'mongoose';
import Certification, { ICertification } from '../models/Certification';
import logger from '../config/logger';

import { GoogleCloudScraper } from './googleCloud';
import { IBMScraper } from './ibm';
import { AWSScraper } from './aws';
import { MicrosoftScraper } from './microsoft';
import { DeepLearningAIScraper } from './deeplearningai';
import { KaggleScraper } from './kaggle';
import { HarvardScraper } from './harvard';
import { NVIDIAScraper } from './nvidia';
import { HuggingFaceScraper } from './huggingface';
import { CourseraScraper } from './coursera';
import { LinkedInScraper } from './linkedin';
import { BaseScraper } from './base';

export interface ScrapeSummary {
  provider: string;
  scraped: number;
  inserted: number;
  updated: number;
  errors: number;
  duration: number;
}

export interface RunAllScrapersResult {
  totalScraped: number;
  totalInserted: number;
  totalUpdated: number;
  totalErrors: number;
  summaries: ScrapeSummary[];
  startedAt: Date;
  completedAt: Date;
}

const ALL_SCRAPERS: BaseScraper[] = [
  new GoogleCloudScraper(),
  new IBMScraper(),
  new AWSScraper(),
  new MicrosoftScraper(),
  new DeepLearningAIScraper(),
  new KaggleScraper(),
  new HarvardScraper(),
  new NVIDIAScraper(),
  new HuggingFaceScraper(),
  new CourseraScraper(),
  new LinkedInScraper(),
];

/**
 * Normalize a URL for deduplication (remove trailing slashes, query params, etc.)
 */
function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}`.replace(/\/+$/, '').toLowerCase();
  } catch {
    return url.toLowerCase().replace(/\/+$/, '');
  }
}

/**
 * Fuzzy title matching: returns true if two titles are >80% similar
 */
function isSimilarTitle(a: string, b: string): boolean {
  const normalize = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();

  const na = normalize(a);
  const nb = normalize(b);

  if (na === nb) return true;

  // Check if one contains the other (substring match)
  if (na.length > 10 && nb.length > 10) {
    if (na.includes(nb) || nb.includes(na)) return true;
  }

  // Jaccard similarity on words
  const setA = new Set(na.split(' '));
  const setB = new Set(nb.split(' '));
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  const similarity = intersection.size / union.size;

  return similarity >= 0.8;
}

/**
 * Deduplicate certifications by URL and fuzzy title matching
 */
function deduplicateCertifications(
  certs: Partial<ICertification>[]
): Partial<ICertification>[] {
  const seen = new Map<string, Partial<ICertification>>();
  const deduplicated: Partial<ICertification>[] = [];

  for (const cert of certs) {
    if (!cert.link || !cert.title) continue;

    const normalizedUrl = normalizeUrl(cert.link);

    // Check URL deduplication first
    if (seen.has(normalizedUrl)) {
      continue;
    }

    // Check title fuzzy matching against existing entries
    let isDuplicate = false;
    for (const [, existing] of seen) {
      if (existing.provider === cert.provider && isSimilarTitle(existing.title!, cert.title)) {
        isDuplicate = true;
        break;
      }
    }

    if (!isDuplicate) {
      seen.set(normalizedUrl, cert);
      deduplicated.push(cert);
    }
  }

  return deduplicated;
}

/**
 * Upsert certifications into MongoDB
 */
async function upsertCertifications(
  certs: Partial<ICertification>[]
): Promise<{ inserted: number; updated: number; errors: number }> {
  let inserted = 0;
  let updated = 0;
  let errors = 0;

  for (const cert of certs) {
    if (!cert.link || !cert.title) {
      errors++;
      continue;
    }

    try {
      const result = await Certification.findOneAndUpdate(
        { link: cert.link },
        {
          $set: {
            ...cert,
            lastVerified: new Date(),
            isActive: true,
            scrapedAt: new Date(),
          },
          $setOnInsert: {
            clickCount: 0,
            enrollCount: 0,
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true,
        }
      );

      if (result) {
        // Check if it was a new insert or update
        const timeDiff = Date.now() - result.scrapedAt.getTime();
        if (timeDiff < 5000) {
          inserted++;
        } else {
          updated++;
        }
      }
    } catch (error) {
      const err = error as Error;
      if (!err.message.includes('duplicate key')) {
        logger.warn('Failed to upsert certification', {
          title: cert.title,
          link: cert.link,
          error: err.message,
        });
      }
      errors++;
    }
  }

  return { inserted, updated, errors };
}

/**
 * Run all scrapers and upsert results into MongoDB
 */
export async function runAllScrapers(): Promise<RunAllScrapersResult> {
  const startedAt = new Date();
  const summaries: ScrapeSummary[] = [];
  let totalScraped = 0;
  let totalInserted = 0;
  let totalUpdated = 0;
  let totalErrors = 0;

  logger.info(`Starting all scrapers (${ALL_SCRAPERS.length} scrapers)`);

  for (const scraper of ALL_SCRAPERS) {
    const scraperStart = Date.now();
    let scraped = 0;
    let inserted = 0;
    let updated = 0;
    let errors = 0;

    try {
      logger.info(`Running ${scraper.provider} scraper...`);

      const rawResults = await scraper.scrapeAll();
      const deduped = deduplicateCertifications(rawResults);

      scraped = deduped.length;
      logger.info(`${scraper.provider}: scraped ${rawResults.length}, after dedup: ${deduped.length}`);

      if (deduped.length > 0) {
        const upsertResult = await upsertCertifications(deduped);
        inserted = upsertResult.inserted;
        updated = upsertResult.updated;
        errors = upsertResult.errors;
      }
    } catch (error) {
      const err = error as Error;
      logger.error(`${scraper.provider} scraper failed`, { error: err.message });
      errors = 1;
    }

    const duration = Date.now() - scraperStart;
    summaries.push({
      provider: scraper.provider,
      scraped,
      inserted,
      updated,
      errors,
      duration,
    });

    totalScraped += scraped;
    totalInserted += inserted;
    totalUpdated += updated;
    totalErrors += errors;

    logger.info(`${scraper.provider} done: +${inserted} new, ~${updated} updated, ${errors} errors (${duration}ms)`);

    // Respectful delay between scrapers
    await new Promise((r) => setTimeout(r, 2000));
  }

  const completedAt = new Date();

  const result: RunAllScrapersResult = {
    totalScraped,
    totalInserted,
    totalUpdated,
    totalErrors,
    summaries,
    startedAt,
    completedAt,
  };

  logger.info('All scrapers completed', {
    totalScraped,
    totalInserted,
    totalUpdated,
    totalErrors,
    durationMs: completedAt.getTime() - startedAt.getTime(),
  });

  return result;
}

export {
  GoogleCloudScraper,
  IBMScraper,
  AWSScraper,
  MicrosoftScraper,
  DeepLearningAIScraper,
  KaggleScraper,
  HarvardScraper,
  NVIDIAScraper,
  HuggingFaceScraper,
  CourseraScraper,
  LinkedInScraper,
  ALL_SCRAPERS,
};
