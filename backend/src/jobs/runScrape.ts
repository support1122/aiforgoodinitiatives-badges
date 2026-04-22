/**
 * One-shot scraping script.
 * Run with: npm run scrape
 *
 * This script connects to MongoDB, runs all scrapers, reports results, and exits.
 */

import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { runAllScrapers } from '../scrapers';
import logger from '../config/logger';

async function main(): Promise<void> {
  logger.info('Manual scrape triggered via npm run scrape');

  try {
    // Connect to MongoDB
    await connectDatabase();
    logger.info('Database connected. Starting scrapers...');

    const startTime = Date.now();
    const result = await runAllScrapers();
    const elapsed = Date.now() - startTime;

    // Print summary table
    logger.info('='.repeat(60));
    logger.info('SCRAPING COMPLETE - SUMMARY');
    logger.info('='.repeat(60));

    for (const summary of result.summaries) {
      logger.info(`${summary.provider.padEnd(25)} | scraped: ${String(summary.scraped).padStart(4)} | +${String(summary.inserted).padStart(3)} new | ~${String(summary.updated).padStart(3)} updated | ${summary.errors} errors | ${summary.duration}ms`);
    }

    logger.info('='.repeat(60));
    logger.info(`TOTAL: scraped=${result.totalScraped}, new=${result.totalInserted}, updated=${result.totalUpdated}, errors=${result.totalErrors}`);
    logger.info(`Total time: ${(elapsed / 1000).toFixed(1)}s`);
    logger.info('='.repeat(60));

    // Exit cleanly
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    const err = error as Error;
    logger.error('Manual scrape failed', {
      message: err.message,
      stack: err.stack,
    });
    try {
      await disconnectDatabase();
    } catch {
      // Ignore disconnect errors
    }
    process.exit(1);
  }
}

main();
