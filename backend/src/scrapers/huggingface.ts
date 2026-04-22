import axios from 'axios';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class HuggingFaceScraper extends BaseScraper {
  provider = 'Hugging Face';
  private sourceUrl = 'https://huggingface.co/learn';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    this.log('info', 'Starting Hugging Face Learn scrape');

    try {
      const response = await axios.get(this.sourceUrl, {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });

      const $ = cheerio.load(response.data);

      // Hugging Face learn page course cards
      $('[class*="course"], [class*="Course"], article, .rounded-xl, [class*="card"]').each((_, el) => {
        try {
          const $el = $(el);
          const title = this.cleanText($el.find('h2, h3, h4, [class*="title"]').first().text());
          if (!title || title.length < 5) return;

          const description = this.cleanText(
            $el.find('p, [class*="description"]').first().text() ||
            `A free Hugging Face course on ${title}`
          );

          const href = $el.find('a').attr('href') || '';
          const link = href.startsWith('http')
            ? href
            : href
            ? `https://huggingface.co${href}`
            : this.sourceUrl;

          const durationEl = $el.find('[class*="duration"], [class*="time"]');
          const durationText = durationEl.text() || '';
          const durationHours = durationText ? this.extractDurationHours(durationText) : 10;
          const duration = durationText || `${durationHours} hours`;

          results.push({
            title,
            provider: this.provider,
            level: this.inferLevel(title, durationHours),
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'Hugging Face Course Completion',
            description,
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://huggingface.co/front/assets/huggingface_logo.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });
        } catch {
          // Skip
        }
      });

      // Always include known courses
      const known = this.getKnownCourses();
      for (const k of known) {
        if (!results.some((r) => r.link === k.link)) {
          results.push(k);
        }
      }
    } catch (error) {
      this.log('error', 'Hugging Face scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    }

    this.log('info', `Total Hugging Face courses: ${results.length}`);
    return results;
  }

  private inferLevel(title: string, hours: number): 'Foundational' | 'Intermediate' | 'Advanced' {
    const lower = title.toLowerCase();
    if (lower.includes('advanced') || hours > 15) return 'Advanced';
    if (lower.includes('intro') || lower.includes('beginner') || hours <= 5) return 'Foundational';
    return 'Intermediate';
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('nlp') || lower.includes('natural language') || lower.includes('transformer')) return 'NLP';
    if (lower.includes('diffusion') || lower.includes('stable diffusion') || lower.includes('image')) return 'Computer Vision';
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('rl') || lower.includes('reinforcement')) return 'Core ML';
    if (lower.includes('llm') || lower.includes('generative') || lower.includes('gpt')) return 'Generative AI';
    if (lower.includes('audio') || lower.includes('speech')) return 'NLP';
    return 'NLP';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['Hugging Face', 'Free', 'Open Source'];
    const kw: Record<string, string> = {
      'transformer': 'Transformers', 'bert': 'BERT', 'gpt': 'GPT',
      'diffusion': 'Diffusion', 'pytorch': 'PyTorch', 'nlp': 'NLP',
      'reinforcement': 'RL', 'computer vision': 'Computer Vision',
      'fine-tun': 'Fine-tuning', 'llm': 'LLM', 'agent': 'AI Agents',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (text.includes(k)) tags.push(v);
    }
    return tags.slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://huggingface.co/front/assets/huggingface_logo.svg';
    const scrapedAt = new Date();
    return [
      {
        title: 'Hugging Face NLP Course',
        provider: this.provider, level: 'Intermediate',
        duration: '35 hours', durationHours: 35, language: ['English'],
        link: 'https://huggingface.co/learn/nlp-course',
        accreditation: 'Hugging Face Course Completion',
        description: 'Learn to use the Hugging Face ecosystem — Transformers, Tokenizers, Datasets, and more — to tackle real NLP tasks. Build text classifiers, question answering systems, translation models, and more using pretrained models.',
        category: 'NLP', tags: ['Hugging Face', 'NLP', 'Transformers', 'BERT', 'PyTorch', 'Free'],
        isFree: true, isPaidCertificate: false, logo, isActive: true, trending: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Deep Reinforcement Learning Course',
        provider: this.provider, level: 'Intermediate',
        duration: '30 hours', durationHours: 30, language: ['English'],
        link: 'https://huggingface.co/learn/deep-rl-course',
        accreditation: 'Hugging Face Course Completion',
        description: 'Learn deep reinforcement learning from basics to advanced techniques. Implement classic RL algorithms, train agents with PPO and SAC, and share trained models on the Hugging Face Hub.',
        category: 'Core ML', tags: ['Reinforcement Learning', 'Deep RL', 'PyTorch', 'Hugging Face', 'Free'],
        isFree: true, isPaidCertificate: false, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Diffusion Models Course',
        provider: this.provider, level: 'Intermediate',
        duration: '10 hours', durationHours: 10, language: ['English'],
        link: 'https://huggingface.co/learn/diffusion-course',
        accreditation: 'Hugging Face Course Completion',
        description: 'Explore generative AI with diffusion models. Learn how diffusion models work from first principles, train them from scratch, and use pretrained models with the diffusers library for image generation.',
        category: 'Computer Vision', tags: ['Diffusion', 'Stable Diffusion', 'GenAI', 'PyTorch', 'Hugging Face', 'Free'],
        isFree: true, isPaidCertificate: false, logo, isActive: true, trending: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'ML for Games Course',
        provider: this.provider, level: 'Intermediate',
        duration: '15 hours', durationHours: 15, language: ['English'],
        link: 'https://huggingface.co/learn/ml-games-course',
        accreditation: 'Hugging Face Course Completion',
        description: 'Learn how to integrate AI models and techniques into game development. Explore Unity ML-Agents, reinforcement learning for game AI, and the intersection of machine learning with game design.',
        category: 'Core ML', tags: ['ML', 'Games', 'Unity', 'RL', 'Hugging Face', 'Free'],
        isFree: true, isPaidCertificate: false, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
    ];
  }
}
