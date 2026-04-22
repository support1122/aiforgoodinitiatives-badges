import { chromium } from 'playwright';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class DeepLearningAIScraper extends BaseScraper {
  provider = 'DeepLearning.AI';
  private coursesUrl = 'https://www.deeplearning.ai/courses/';
  private shortCoursesUrl = 'https://www.deeplearning.ai/short-courses/';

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

      this.log('info', 'Scraping DeepLearning.AI short courses');

      // Scrape short courses
      await page.goto(this.shortCoursesUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await this.delay(2000);

      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => window.scrollBy(0, 800));
        await this.delay(1000);
      }

      // Short courses cards
      const shortCourseCards = await page.$$('article, .course-card, [class*="CourseCard"], [class*="course-item"]');
      this.log('info', `Found ${shortCourseCards.length} short course cards`);

      for (const card of shortCourseCards) {
        try {
          const titleEl = await card.$('h2, h3, h4, [class*="title"], [class*="heading"]');
          const title = titleEl ? this.cleanText(await titleEl.innerText()) : '';
          if (!title || title.length < 5) continue;

          const descEl = await card.$('p, [class*="description"], [class*="excerpt"]');
          const description = descEl
            ? this.cleanText(await descEl.innerText())
            : `A DeepLearning.AI short course on ${title}`;

          const linkEl = await card.$('a');
          const href = linkEl ? await linkEl.getAttribute('href') : null;
          const link = href
            ? href.startsWith('http')
              ? href
              : `https://www.deeplearning.ai${href}`
            : this.shortCoursesUrl;

          const durationEl = await card.$('[class*="duration"], [class*="time"], [class*="length"]');
          const durationText = durationEl ? await durationEl.innerText() : '1 hour';
          const duration = this.cleanText(durationText) || '1 hour';
          const durationHours = this.extractDurationHours(duration) || 1;

          const instructorEl = await card.$('[class*="instructor"], [class*="author"]');
          const instructor = instructorEl ? await instructorEl.innerText() : '';

          results.push({
            title,
            provider: this.provider,
            level: this.inferLevel(title, durationHours),
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'DeepLearning.AI Certificate',
            description: description + (instructor ? ` Instructor: ${instructor}.` : ''),
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://www.deeplearning.ai/favicon.ico',
            isActive: true,
            trending: true, // DeepLearning.AI courses are generally trending
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.shortCoursesUrl,
          });

          await this.delay(200);
        } catch {
          // Skip bad cards
        }
      }

      // Also scrape full courses/specializations page
      await page.goto(this.coursesUrl, { waitUntil: 'networkidle', timeout: 30000 });
      await this.delay(2000);

      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => window.scrollBy(0, 800));
        await this.delay(1000);
      }

      const courseCards = await page.$$('article, .course-card, [class*="CourseCard"]');
      for (const card of courseCards) {
        try {
          const titleEl = await card.$('h2, h3, h4, [class*="title"]');
          const title = titleEl ? this.cleanText(await titleEl.innerText()) : '';
          if (!title || title.length < 5) continue;

          // Avoid duplicates
          if (results.some((r) => r.title === title)) continue;

          const descEl = await card.$('p, [class*="description"]');
          const description = descEl
            ? this.cleanText(await descEl.innerText())
            : `A DeepLearning.AI course on ${title}`;

          const linkEl = await card.$('a');
          const href = linkEl ? await linkEl.getAttribute('href') : null;
          const link = href
            ? href.startsWith('http')
              ? href
              : `https://www.deeplearning.ai${href}`
            : this.coursesUrl;

          const durationEl = await card.$('[class*="duration"], [class*="time"]');
          const durationText = durationEl ? await durationEl.innerText() : '20 hours';
          const duration = this.cleanText(durationText) || '20 hours';
          const durationHours = this.extractDurationHours(duration) || 20;

          results.push({
            title,
            provider: this.provider,
            level: this.inferLevel(title, durationHours),
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'DeepLearning.AI Certificate',
            description,
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree: true,
            isPaidCertificate: true,
            logo: 'https://www.deeplearning.ai/favicon.ico',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.coursesUrl,
          });
        } catch {
          // Skip
        }
      }

      if (results.length < 5) {
        results.push(...this.getKnownCourses());
      }
    } catch (error) {
      this.log('error', 'DeepLearning.AI scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    } finally {
      await browser.close();
    }

    this.log('info', `Total DeepLearning.AI courses: ${results.length}`);
    return results;
  }

  private inferLevel(title: string, hours: number): 'Foundational' | 'Intermediate' | 'Advanced' {
    const lower = title.toLowerCase();
    if (lower.includes('advanced') || lower.includes('expert') || hours > 20) return 'Advanced';
    if (hours <= 3 || lower.includes('intro') || lower.includes('basics')) return 'Foundational';
    return 'Intermediate';
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('llm') || lower.includes('generative') || lower.includes('gpt') || lower.includes('chatgpt')) return 'Generative AI';
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('mlops') || lower.includes('deploy') || lower.includes('production')) return 'MLOps';
    if (lower.includes('computer vision') || lower.includes('image') || lower.includes('diffusion')) return 'Computer Vision';
    if (lower.includes('nlp') || lower.includes('language') || lower.includes('text')) return 'NLP';
    if (lower.includes('rag') || lower.includes('agent') || lower.includes('langchain')) return 'Generative AI';
    if (lower.includes('data') || lower.includes('analytics')) return 'Data Science';
    return 'Deep Learning';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['DeepLearning.AI'];
    const kw: Record<string, string> = {
      'tensorflow': 'TensorFlow', 'pytorch': 'PyTorch', 'llm': 'LLM',
      'rag': 'RAG', 'langchain': 'LangChain', 'agent': 'AI Agents',
      'diffusion': 'Diffusion', 'transformer': 'Transformers',
      'nlp': 'NLP', 'computer vision': 'Computer Vision',
      'python': 'Python', 'mlops': 'MLOps', 'gpt': 'GPT',
      'embedding': 'Embeddings', 'fine-tun': 'Fine-tuning',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (text.includes(k)) tags.push(v);
    }
    return tags.slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://www.deeplearning.ai/favicon.ico';
    const scrapedAt = new Date();
    return [
      {
        title: 'ChatGPT Prompt Engineering for Developers',
        provider: this.provider, level: 'Foundational', duration: '1 hour', durationHours: 1,
        language: ['English'], link: 'https://www.deeplearning.ai/short-courses/chatgpt-prompt-engineering-for-developers/',
        accreditation: 'DeepLearning.AI Certificate', description: 'Learn prompt engineering best practices for application development. Discover new ways to use LLMs, including how to build your own custom chatbot.',
        category: 'Generative AI', tags: ['Prompt Engineering', 'ChatGPT', 'LLM', 'OpenAI'],
        isFree: true, isPaidCertificate: false, logo, isActive: true, trending: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.shortCoursesUrl,
      },
      {
        title: 'Deep Learning Specialization', provider: this.provider, level: 'Intermediate',
        duration: '3 months', durationHours: 80, language: ['English'],
        link: 'https://www.deeplearning.ai/courses/deep-learning-specialization/',
        accreditation: 'DeepLearning.AI Certificate',
        description: 'Master the foundations of deep learning. Become a Deep Learning expert through five courses covering neural networks, improving deep neural networks, structuring ML projects, CNNs, and sequence models.',
        category: 'Deep Learning', tags: ['Deep Learning', 'CNN', 'RNN', 'TensorFlow', 'Neural Networks'],
        isFree: true, isPaidCertificate: true, logo, isActive: true, trending: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.coursesUrl,
      },
      {
        title: 'LangChain for LLM Application Development', provider: this.provider, level: 'Intermediate',
        duration: '1 hour', durationHours: 1, language: ['English'],
        link: 'https://www.deeplearning.ai/short-courses/langchain-for-llm-application-development/',
        accreditation: 'DeepLearning.AI Certificate',
        description: 'Learn to use LangChain framework to build powerful LLM-powered applications. Covers chains, memory, agents, and how to build production-ready LLM apps.',
        category: 'Generative AI', tags: ['LangChain', 'LLM', 'AI Agents', 'Python', 'GenAI'],
        isFree: true, isPaidCertificate: false, logo, isActive: true, trending: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.shortCoursesUrl,
      },
      {
        title: 'Building Systems with the ChatGPT API', provider: this.provider, level: 'Intermediate',
        duration: '1 hour', durationHours: 1, language: ['English'],
        link: 'https://www.deeplearning.ai/short-courses/building-systems-with-chatgpt/',
        accreditation: 'DeepLearning.AI Certificate',
        description: 'Learn to automate complex workflows using chain calls to a large language model. Evaluate inputs and outputs, build multi-step reasoning systems using the OpenAI API.',
        category: 'Generative AI', tags: ['ChatGPT', 'OpenAI', 'API', 'LLM', 'Automation'],
        isFree: true, isPaidCertificate: false, logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.shortCoursesUrl,
      },
      {
        title: 'MLOps Specialization', provider: this.provider, level: 'Advanced',
        duration: '4 months', durationHours: 100, language: ['English'],
        link: 'https://www.deeplearning.ai/courses/machine-learning-engineering-for-production-mlops/',
        accreditation: 'DeepLearning.AI Certificate',
        description: 'Become a Machine Learning Engineer. Learn to design end-to-end ML production systems, establish a model baseline, address concept drift, and prototype the process for continuous integration and deployment of the ML system.',
        category: 'MLOps', tags: ['MLOps', 'Production', 'CI/CD', 'Monitoring', 'TFX'],
        isFree: true, isPaidCertificate: true, logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.coursesUrl,
      },
    ];
  }
}
