import { chromium } from 'playwright';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class LinkedInScraper extends BaseScraper {
  provider = 'LinkedIn Learning';
  private sourceUrl = 'https://www.linkedin.com/learning/topics/artificial-intelligence';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });

    try {
      const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      });
      const page = await context.newPage();

      this.log('info', 'Starting LinkedIn Learning scrape');

      await page.goto(this.sourceUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await this.delay(3000);

      // Scroll and load more
      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => window.scrollBy(0, 1000));
        await this.delay(1500);
      }

      // LinkedIn Learning course cards
      const cards = await page.$$('[class*="course-card"], [class*="entity-result"], [data-tracking-id], .learning-card');
      this.log('info', `Found ${cards.length} LinkedIn course cards`);

      for (const card of cards) {
        try {
          const titleEl = await card.$('h3, h4, [class*="title"], [aria-label]');
          const title = titleEl
            ? this.cleanText(await titleEl.innerText() || await titleEl.getAttribute('aria-label') || '')
            : '';
          if (!title || title.length < 5) continue;

          const descEl = await card.$('p, [class*="description"], [class*="subtitle"]');
          const description = descEl
            ? this.cleanText(await descEl.innerText())
            : `A LinkedIn Learning course on ${title}`;

          const linkEl = await card.$('a');
          const href = linkEl ? await linkEl.getAttribute('href') : null;
          const link = href
            ? href.startsWith('http')
              ? href
              : `https://www.linkedin.com${href}`
            : this.sourceUrl;

          const durationEl = await card.$('[class*="duration"], [class*="time"], time');
          const durationText = durationEl ? await durationEl.innerText() : '2 hours';
          const duration = this.cleanText(durationText) || '2 hours';
          const durationHours = this.extractDurationHours(duration) || 2;

          const levelEl = await card.$('[class*="level"], [class*="difficulty"]');
          const levelText = levelEl ? await levelEl.innerText() : 'Intermediate';

          results.push({
            title,
            provider: this.provider,
            level: this.normalizeLevel(levelText),
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'LinkedIn Learning Certificate',
            description,
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree: false,
            isPaidCertificate: true,
            price: 'LinkedIn Premium or monthly subscription',
            logo: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });

          await this.delay(200);
        } catch {
          // Skip bad cards
        }
      }

      if (results.length < 3) {
        results.push(...this.getKnownCourses());
      } else {
        const known = this.getKnownCourses();
        for (const k of known) {
          if (!results.some((r) => r.link === k.link)) {
            results.push(k);
          }
        }
      }
    } catch (error) {
      this.log('error', 'LinkedIn Learning scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    } finally {
      await browser.close();
    }

    this.log('info', `Total LinkedIn Learning courses: ${results.length}`);
    return results;
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('computer vision') || lower.includes('image recognition')) return 'Computer Vision';
    if (lower.includes('nlp') || lower.includes('natural language')) return 'NLP';
    if (lower.includes('generative') || lower.includes('chatgpt') || lower.includes('llm')) return 'Generative AI';
    if (lower.includes('machine learning') || lower.includes('ml ')) return 'Core ML';
    if (lower.includes('data science') || lower.includes('python')) return 'Data Science';
    if (lower.includes('ethics') || lower.includes('responsible')) return 'AI Ethics';
    return 'Foundational Topics';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['LinkedIn Learning'];
    const kw: Record<string, string> = {
      'python': 'Python', 'tensorflow': 'TensorFlow', 'pytorch': 'PyTorch',
      'chatgpt': 'ChatGPT', 'openai': 'OpenAI', 'deep learning': 'Deep Learning',
      'machine learning': 'Machine Learning', 'nlp': 'NLP',
      'computer vision': 'Computer Vision', 'generative': 'GenAI',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (text.includes(k)) tags.push(v);
    }
    return tags.slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png';
    const scrapedAt = new Date();
    return [
      {
        title: 'Artificial Intelligence Foundations: Machine Learning',
        provider: this.provider, level: 'Foundational',
        duration: '1.5 hours', durationHours: 1.5, language: ['English'],
        link: 'https://www.linkedin.com/learning/artificial-intelligence-foundations-machine-learning',
        accreditation: 'LinkedIn Learning Certificate',
        description: 'Get introduced to the field of machine learning and understand how it relates to artificial intelligence. Explore supervised and unsupervised learning, neural networks, and practical applications in business.',
        category: 'Core ML', tags: ['LinkedIn Learning', 'AI', 'Machine Learning', 'Beginner'],
        isFree: false, isPaidCertificate: true, price: 'LinkedIn Premium',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Generative AI: The Evolution of Thoughtful Online Search',
        provider: this.provider, level: 'Foundational',
        duration: '45 minutes', durationHours: 0.75, language: ['English'],
        link: 'https://www.linkedin.com/learning/generative-ai-the-evolution-of-thoughtful-online-search',
        accreditation: 'LinkedIn Learning Certificate',
        description: 'Explore how generative AI and large language models are changing the way we search for and interact with information online. Understand the implications for business and society.',
        category: 'Generative AI', tags: ['LinkedIn Learning', 'GenAI', 'LLM', 'Search'],
        isFree: false, isPaidCertificate: true, price: 'LinkedIn Premium',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'ChatGPT: AI, Machine Learning, and Business with ChatGPT',
        provider: this.provider, level: 'Foundational',
        duration: '2 hours', durationHours: 2, language: ['English'],
        link: 'https://www.linkedin.com/learning/chatgpt-for-business',
        accreditation: 'LinkedIn Learning Certificate',
        description: 'Learn practical ways to use ChatGPT and generative AI tools to improve productivity, solve business problems, and enhance decision-making processes across your organization.',
        category: 'Generative AI', tags: ['ChatGPT', 'GenAI', 'Business AI', 'LinkedIn Learning'],
        isFree: false, isPaidCertificate: true, price: 'LinkedIn Premium',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Python for Data Science and Machine Learning Bootcamp',
        provider: this.provider, level: 'Intermediate',
        duration: '25 hours', durationHours: 25, language: ['English'],
        link: 'https://www.linkedin.com/learning/python-for-data-science-and-machine-learning-bootcamp',
        accreditation: 'LinkedIn Learning Certificate',
        description: 'Learn how to use NumPy, Pandas, Seaborn, Matplotlib, Plotly, Scikit-Learn, Machine Learning, Tensorflow, and more! Hands-on learning with real-world datasets.',
        category: 'Data Science', tags: ['Python', 'Machine Learning', 'Data Science', 'LinkedIn Learning', 'TensorFlow'],
        isFree: false, isPaidCertificate: true, price: 'LinkedIn Premium',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
    ];
  }
}
