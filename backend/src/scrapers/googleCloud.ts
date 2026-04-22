import { chromium } from 'playwright';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class GoogleCloudScraper extends BaseScraper {
  provider = 'Google Cloud';
  private baseUrl = 'https://cloudskillsboost.google';
  private catalogUrl = 'https://cloudskillsboost.google/catalog?keywords=machine+learning&locale=en&format%5B%5D=courses&format%5B%5D=learning_paths&skill_badge%5B%5D=skill_badge';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    const results: Partial<ICertification>[] = [];

    try {
      const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      });
      const page = await context.newPage();

      this.log('info', 'Starting scrape of Google Cloud Skills Boost');

      // Load catalog page
      await page.goto(this.catalogUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await this.delay(2000);

      // Scroll to load lazy content
      for (let i = 0; i < 5; i++) {
        await page.evaluate(() => window.scrollBy(0, 800));
        await this.delay(1000);
      }

      // Find all course cards
      const cards = await page.$$('ql-activity-card, .catalog-card, [class*="activity-card"]');
      this.log('info', `Found ${cards.length} course cards`);

      for (const card of cards) {
        try {
          const titleEl = await card.$('h3, .catalog-card-title, [class*="title"]');
          const title = titleEl ? this.cleanText(await titleEl.innerText()) : '';
          if (!title) continue;

          const descEl = await card.$('p, .catalog-card-description, [class*="description"]');
          const description = descEl
            ? this.cleanText(await descEl.innerText())
            : `Learn ${title} with Google Cloud`;

          const linkEl = await card.$('a');
          const href = linkEl ? await linkEl.getAttribute('href') : null;
          const link = href
            ? href.startsWith('http')
              ? href
              : `${this.baseUrl}${href}`
            : '';
          if (!link) continue;

          const levelEl = await card.$('[class*="level"], .activity-level');
          const levelText = levelEl ? await levelEl.innerText() : 'Foundational';
          const level = this.normalizeLevel(levelText);

          const durationEl = await card.$('[class*="duration"], [class*="time"]');
          const durationText = durationEl ? await durationEl.innerText() : '1 hour';
          const duration = this.cleanText(durationText) || '1 hour';
          const durationHours = this.extractDurationHours(duration);

          // Determine category from title
          const category = this.inferCategory(title);
          const tags = this.inferTags(title, description);

          results.push({
            title,
            provider: this.provider,
            level,
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'Google Cloud Skill Badge',
            description,
            category,
            tags,
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://www.gstatic.com/images/branding/product/2x/googleg_48dp.png',
            trending: false,
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.catalogUrl,
          });

          await this.delay(200);
        } catch (cardErr) {
          this.log('warn', 'Failed to parse card', { error: String(cardErr) });
        }
      }

      // Handle pagination if needed
      let hasNextPage = true;
      let pageNum = 2;
      while (hasNextPage && pageNum <= 5) {
        try {
          const nextBtn = await page.$('[aria-label="Next page"], .next-page, button[data-page]');
          if (!nextBtn) {
            hasNextPage = false;
            break;
          }
          await nextBtn.click();
          await page.waitForLoadState('networkidle');
          await this.delay(2000);
          pageNum++;
        } catch {
          hasNextPage = false;
        }
      }

      this.log('info', `Scraped ${results.length} courses from Google Cloud`);
    } catch (error) {
      this.log('error', 'Scraping failed', { error: String(error) });
    } finally {
      await browser.close();
    }

    return results;
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('generat') || lower.includes('llm') || lower.includes('gemini')) return 'Generative AI';
    if (lower.includes('mlops') || lower.includes('vertex') || lower.includes('deploy')) return 'MLOps';
    if (lower.includes('vision') || lower.includes('image')) return 'Computer Vision';
    if (lower.includes('language') || lower.includes('nlp') || lower.includes('text')) return 'NLP';
    if (lower.includes('responsible') || lower.includes('ethics') || lower.includes('bias')) return 'AI Ethics';
    if (lower.includes('transformer') || lower.includes('bert') || lower.includes('attention')) return 'Deep Learning';
    if (lower.includes('tensorflow') || lower.includes('keras')) return 'Core ML';
    return 'Cloud AI';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tagMap: Record<string, string> = {
      'tensorflow': 'TensorFlow',
      'keras': 'Keras',
      'vertex ai': 'Vertex AI',
      'gemini': 'Gemini',
      'palm': 'PaLM',
      'bert': 'BERT',
      'transformer': 'Transformers',
      'nlp': 'NLP',
      'llm': 'LLM',
      'diffusion': 'Diffusion',
      'reinforcement': 'RL',
      'python': 'Python',
      'bigquery': 'BigQuery',
      'mlops': 'MLOps',
      'automl': 'AutoML',
    };
    const tags: string[] = ['GCP', 'Cloud'];
    for (const [key, value] of Object.entries(tagMap)) {
      if (text.includes(key)) tags.push(value);
    }
    return tags.slice(0, 8);
  }
}
