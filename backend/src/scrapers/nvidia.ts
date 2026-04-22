import { chromium } from 'playwright';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class NVIDIAScraper extends BaseScraper {
  provider = 'NVIDIA';
  private sourceUrl = 'https://www.nvidia.com/en-us/training/';
  private dliUrl = 'https://learn.nvidia.com/en-us/training/self-paced-courses';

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

      this.log('info', 'Starting NVIDIA DLI scrape');

      await page.goto(this.dliUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await this.delay(3000);

      for (let i = 0; i < 4; i++) {
        await page.evaluate(() => window.scrollBy(0, 800));
        await this.delay(1200);
      }

      // NVIDIA DLI course cards
      const cards = await page.$$('[class*="course-card"], [class*="CourseCard"], .course-item, article, [data-testid*="course"]');
      this.log('info', `Found ${cards.length} NVIDIA course cards`);

      for (const card of cards) {
        try {
          const titleEl = await card.$('h2, h3, h4, [class*="title"], [class*="name"]');
          const title = titleEl ? this.cleanText(await titleEl.innerText()) : '';
          if (!title || title.length < 5) continue;

          const descEl = await card.$('p, [class*="description"]');
          const description = descEl
            ? this.cleanText(await descEl.innerText())
            : `Learn ${title} with NVIDIA Deep Learning Institute`;

          const linkEl = await card.$('a');
          const href = linkEl ? await linkEl.getAttribute('href') : null;
          const link = href
            ? href.startsWith('http')
              ? href
              : `https://learn.nvidia.com${href}`
            : this.dliUrl;

          const durationEl = await card.$('[class*="duration"], [class*="time"], [class*="hours"]');
          const durationText = durationEl ? await durationEl.innerText() : '8 hours';
          const duration = this.cleanText(durationText) || '8 hours';
          const durationHours = this.extractDurationHours(duration) || 8;

          const levelEl = await card.$('[class*="level"], [class*="difficulty"]');
          const levelText = levelEl ? await levelEl.innerText() : 'Intermediate';

          const isFreeEl = await card.$('[class*="free"], [class*="price"]');
          const priceText = isFreeEl ? await isFreeEl.innerText() : '';
          const isFree = !priceText || priceText.toLowerCase().includes('free');

          results.push({
            title,
            provider: this.provider,
            level: this.normalizeLevel(levelText),
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'NVIDIA DLI Certificate',
            description,
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree,
            isPaidCertificate: !isFree,
            logo: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });

          await this.delay(200);
        } catch {
          // Skip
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
      this.log('error', 'NVIDIA scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    } finally {
      await browser.close();
    }

    this.log('info', `Total NVIDIA courses: ${results.length}`);
    return results;
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('computer vision') || lower.includes('image') || lower.includes('video')) return 'Computer Vision';
    if (lower.includes('nlp') || lower.includes('language') || lower.includes('transformer')) return 'NLP';
    if (lower.includes('generative') || lower.includes('diffusion') || lower.includes('llm')) return 'Generative AI';
    if (lower.includes('deploy') || lower.includes('production') || lower.includes('triton')) return 'MLOps';
    if (lower.includes('cuda') || lower.includes('gpu') || lower.includes('parallel')) return 'Core ML';
    return 'Deep Learning';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['NVIDIA', 'GPU'];
    const kw: Record<string, string> = {
      'pytorch': 'PyTorch', 'tensorflow': 'TensorFlow', 'cuda': 'CUDA',
      'triton': 'Triton', 'tensorrt': 'TensorRT', 'deep learning': 'Deep Learning',
      'computer vision': 'Computer Vision', 'transformer': 'Transformers',
      'diffusion': 'Diffusion', 'generative': 'GenAI', 'nlp': 'NLP',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (text.includes(k)) tags.push(v);
    }
    return tags.slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://upload.wikimedia.org/wikipedia/commons/2/21/Nvidia_logo.svg';
    const scrapedAt = new Date();
    return [
      {
        title: 'Fundamentals of Deep Learning',
        provider: this.provider, level: 'Foundational',
        duration: '8 hours', durationHours: 8, language: ['English'],
        link: 'https://learn.nvidia.com/en-us/training/self-paced-courses',
        accreditation: 'NVIDIA DLI Certificate',
        description: 'Learn the fundamentals of deep learning by training neural networks and using results to improve performance and capabilities. Build practical deep learning skills that can be immediately applied.',
        category: 'Deep Learning', tags: ['NVIDIA', 'Deep Learning', 'PyTorch', 'GPU', 'Neural Networks'],
        isFree: false, isPaidCertificate: true, price: '$30',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Fundamentals of Accelerated Computing with CUDA Python',
        provider: this.provider, level: 'Intermediate',
        duration: '8 hours', durationHours: 8, language: ['English'],
        link: 'https://learn.nvidia.com/en-us/training/self-paced-courses',
        accreditation: 'NVIDIA DLI Certificate',
        description: 'Learn to accelerate Python applications with CUDA. Use Numba—the high-performance Python compiler—and the CUDA parallel programming model to write GPU-accelerated code for AI and scientific computing workloads.',
        category: 'Core ML', tags: ['NVIDIA', 'CUDA', 'Python', 'GPU', 'Parallel Computing'],
        isFree: false, isPaidCertificate: true, price: '$30',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Building Transformer-Based Natural Language Processing Applications',
        provider: this.provider, level: 'Advanced',
        duration: '8 hours', durationHours: 8, language: ['English'],
        link: 'https://learn.nvidia.com/en-us/training/self-paced-courses',
        accreditation: 'NVIDIA DLI Certificate',
        description: 'Learn to build, customize, and deploy BERT-based NLP applications for tasks such as text classification and named entity recognition. Use transfer learning and fine-tuning with pre-trained transformer models.',
        category: 'NLP', tags: ['NVIDIA', 'BERT', 'Transformers', 'NLP', 'Fine-tuning'],
        isFree: false, isPaidCertificate: true, price: '$30',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Getting Started with AI on Jetson Nano',
        provider: this.provider, level: 'Foundational',
        duration: '8 hours', durationHours: 8, language: ['English'],
        link: 'https://learn.nvidia.com/en-us/training/self-paced-courses',
        accreditation: 'NVIDIA DLI Certificate',
        description: 'Learn how to get up and running with deep learning on edge devices using the NVIDIA Jetson Nano. Build and deploy computer vision projects for object detection and image classification at the edge.',
        category: 'Computer Vision', tags: ['NVIDIA', 'Edge AI', 'Jetson', 'Computer Vision', 'IoT'],
        isFree: false, isPaidCertificate: true, price: '$30',
        logo, isActive: true, scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
    ];
  }
}
