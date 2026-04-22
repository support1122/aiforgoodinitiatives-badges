import { chromium } from 'playwright';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class AWSScraper extends BaseScraper {
  provider = 'AWS';
  private sourceUrl = 'https://skillbuilder.aws/search?searchText=artificial+intelligence&domain=Artificial+Intelligence+%26+Machine+Learning&format=Digital+Course&access=Free';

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

      this.log('info', 'Starting AWS Skill Builder scrape');

      await page.goto(this.sourceUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await this.delay(3000);

      // Scroll to load more content
      for (let i = 0; i < 5; i++) {
        await page.evaluate(() => window.scrollBy(0, 1000));
        await this.delay(1500);
      }

      // AWS SkillBuilder course cards
      const cards = await page.$$('[data-testid="search-result-card"], .search-result-card, [class*="SearchResultCard"], [class*="course-card"]');
      this.log('info', `Found ${cards.length} AWS course cards`);

      for (const card of cards) {
        try {
          const titleEl = await card.$('h2, h3, [class*="title"], [class*="heading"]');
          const title = titleEl ? this.cleanText(await titleEl.innerText()) : '';
          if (!title) continue;

          const descEl = await card.$('p, [class*="description"]');
          const description = descEl
            ? this.cleanText(await descEl.innerText())
            : `Learn ${title} with AWS`;

          const linkEl = await card.$('a');
          const href = linkEl ? await linkEl.getAttribute('href') : null;
          const link = href
            ? href.startsWith('http')
              ? href
              : `https://skillbuilder.aws${href}`
            : 'https://skillbuilder.aws';

          const levelEl = await card.$('[class*="level"], [class*="difficulty"]');
          const levelText = levelEl ? await levelEl.innerText() : 'Foundational';
          const level = this.normalizeLevel(levelText);

          const durationEl = await card.$('[class*="duration"], [class*="time"]');
          const durationText = durationEl ? await durationEl.innerText() : '2 hours';
          const duration = this.cleanText(durationText) || '2 hours';
          const durationHours = this.extractDurationHours(duration);

          results.push({
            title,
            provider: this.provider,
            level,
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'AWS Digital Badge',
            description,
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });

          await this.delay(300);
        } catch {
          // Skip bad cards
        }
      }

      // Fallback to known courses
      if (results.length < 5) {
        this.log('warn', 'Few results from Skill Builder, using known AWS courses');
        results.push(...this.getKnownCourses());
      }
    } catch (error) {
      this.log('error', 'AWS scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    } finally {
      await browser.close();
    }

    this.log('info', `Total AWS courses: ${results.length}`);
    return results;
  }

  private getKnownCourses(): Partial<ICertification>[] {
    return [
      {
        title: 'Introduction to Artificial Intelligence',
        provider: this.provider,
        level: 'Foundational',
        duration: '1 hour',
        durationHours: 1,
        language: ['English'],
        link: 'https://skillbuilder.aws/search?searchText=introduction+to+artificial+intelligence&domain=Artificial+Intelligence+%26+Machine+Learning',
        accreditation: 'AWS Digital Badge',
        description: 'An introduction to artificial intelligence, exploring core AI concepts, types of AI, and how AWS services enable AI capabilities. Ideal for non-technical learners wanting to understand AI fundamentals.',
        category: 'Foundational Topics',
        tags: ['AI Basics', 'AWS', 'Cloud', 'Beginner'],
        isFree: true,
        isPaidCertificate: false,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'ML Pipeline on AWS',
        provider: this.provider,
        level: 'Intermediate',
        duration: '8 hours',
        durationHours: 8,
        language: ['English'],
        link: 'https://skillbuilder.aws/learn/course/external/view/elearning/1608/ml-pipeline-on-aws',
        accreditation: 'AWS Digital Badge',
        description: 'Learn to use Amazon SageMaker to build, train, and deploy machine learning models at scale. Cover data preparation, model training, deployment, and monitoring in production environments.',
        category: 'MLOps',
        tags: ['SageMaker', 'MLOps', 'AWS', 'Pipeline', 'Production'],
        isFree: true,
        isPaidCertificate: false,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Amazon SageMaker Getting Started',
        provider: this.provider,
        level: 'Foundational',
        duration: '3 hours',
        durationHours: 3,
        language: ['English'],
        link: 'https://skillbuilder.aws/learn/course/external/view/elearning/1351/amazon-sagemaker-getting-started',
        accreditation: 'AWS Digital Badge',
        description: 'Learn the fundamentals of Amazon SageMaker, AWS\'s fully managed machine learning service. Explore how to prepare data, train and evaluate ML models, and deploy them to production.',
        category: 'MLOps',
        tags: ['SageMaker', 'AWS', 'Cloud ML', 'Getting Started'],
        isFree: true,
        isPaidCertificate: false,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Generative AI with Large Language Models',
        provider: this.provider,
        level: 'Intermediate',
        duration: '16 hours',
        durationHours: 16,
        language: ['English'],
        link: 'https://www.coursera.org/learn/generative-ai-with-llms',
        accreditation: 'AWS & DeepLearning.AI Certificate',
        description: 'Learn the fundamentals of how generative AI works and how to deploy it in real-world applications. Understand the transformer architecture, fine-tune LLMs, and explore RLHF techniques.',
        category: 'Generative AI',
        tags: ['LLM', 'GenAI', 'AWS', 'Fine-tuning', 'RLHF', 'Transformers'],
        isFree: true,
        isPaidCertificate: true,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Building Language Models on AWS',
        provider: this.provider,
        level: 'Advanced',
        duration: '12 hours',
        durationHours: 12,
        language: ['English'],
        link: 'https://skillbuilder.aws/search?searchText=language+model',
        accreditation: 'AWS Digital Badge',
        description: 'Explore how to build, deploy, and optimize large language models on AWS infrastructure. Covers Amazon Bedrock, fine-tuning techniques, cost optimization, and responsible AI practices.',
        category: 'Generative AI',
        tags: ['LLM', 'Bedrock', 'AWS', 'Advanced', 'Fine-tuning'],
        isFree: true,
        isPaidCertificate: false,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/9/93/Amazon_Web_Services_Logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
    ];
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('generat') || lower.includes('llm') || lower.includes('bedrock')) return 'Generative AI';
    if (lower.includes('sagemaker') || lower.includes('pipeline') || lower.includes('deploy')) return 'MLOps';
    if (lower.includes('vision') || lower.includes('rekognition')) return 'Computer Vision';
    if (lower.includes('comprehend') || lower.includes('language') || lower.includes('nlp')) return 'NLP';
    if (lower.includes('data') || lower.includes('analytics')) return 'Data Science';
    return 'Cloud AI';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['AWS'];
    const kw: Record<string, string> = {
      'sagemaker': 'SageMaker', 'bedrock': 'Bedrock', 'rekognition': 'Rekognition',
      'comprehend': 'Comprehend', 'python': 'Python', 'tensorflow': 'TensorFlow',
      'pytorch': 'PyTorch', 'mlops': 'MLOps', 'llm': 'LLM', 'generat': 'GenAI',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (text.includes(k)) tags.push(v);
    }
    return tags.slice(0, 8);
  }
}
