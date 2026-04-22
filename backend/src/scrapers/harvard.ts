import axios from 'axios';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class HarvardScraper extends BaseScraper {
  provider = 'Harvard University';
  private sourceUrl = 'https://pll.harvard.edu/catalog/free';
  private cs50Url = 'https://cs50.harvard.edu/';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    this.log('info', 'Starting Harvard PLL scrape');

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

      // Harvard PLL course cards
      const aiKeywords = ['artificial intelligence', 'machine learning', 'data science', 'computer science', 'programming', 'python', 'statistics', 'neural'];

      $('[class*="course"], [class*="program"], article, .views-row').each((_, el) => {
        try {
          const $el = $(el);
          const title = this.cleanText($el.find('h2, h3, h4, .field--name-title, [class*="title"]').first().text());
          if (!title || title.length < 5) return;

          // Filter for AI/CS/Data Science courses
          const titleLower = title.toLowerCase();
          const isRelevant = aiKeywords.some((kw) => titleLower.includes(kw));
          if (!isRelevant) return;

          const description = this.cleanText(
            $el.find('.field--name-body, .field--name-field-summary, p, [class*="description"]').first().text() ||
            `A Harvard University course on ${title}`
          );

          const href = $el.find('a').attr('href') || '';
          const link = href.startsWith('http') ? href : `https://pll.harvard.edu${href}`;

          const durationEl = $el.find('[class*="duration"], [class*="time"], [class*="effort"]');
          const durationText = durationEl.text() || '20 hours';
          const durationHours = this.extractDurationHours(durationText) || 20;
          const duration = this.cleanText(durationText) || `${durationHours} hours`;

          const levelEl = $el.find('[class*="level"], [class*="difficulty"]');
          const levelText = levelEl.text() || 'Intermediate';

          results.push({
            title,
            provider: this.provider,
            level: this.normalizeLevel(levelText),
            duration,
            durationHours,
            language: ['English'],
            link,
            accreditation: 'Harvard Certificate',
            description,
            category: this.inferCategory(title),
            tags: this.inferTags(title, description),
            isFree: true,
            isPaidCertificate: true,
            logo: 'https://upload.wikimedia.org/wikipedia/commons/7/70/Harvard_University_logo.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });
        } catch {
          // Skip bad cards
        }
      });

      if (results.length < 3) {
        results.push(...this.getKnownCourses());
      } else {
        // Always add CS50 courses
        const known = this.getKnownCourses();
        for (const k of known) {
          if (!results.some((r) => r.link === k.link)) {
            results.push(k);
          }
        }
      }
    } catch (error) {
      this.log('error', 'Harvard scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    }

    this.log('info', `Total Harvard courses: ${results.length}`);
    return results;
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('machine learning') || lower.includes('artificial intelligence') || lower.includes('ai')) return 'Core ML';
    if (lower.includes('data science') || lower.includes('statistics') || lower.includes('analytics')) return 'Data Science';
    if (lower.includes('python') || lower.includes('programming') || lower.includes('computer science')) return 'Data Science';
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    return 'Foundational Topics';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['Harvard', 'CS50'];
    if (text.includes('python')) tags.push('Python');
    if (text.includes('r ') || text.includes('r,') || text.includes(' r.')) tags.push('R');
    if (text.includes('machine learning')) tags.push('Machine Learning');
    if (text.includes('deep learning')) tags.push('Deep Learning');
    if (text.includes('data science')) tags.push('Data Science');
    if (text.includes('tensorflow')) tags.push('TensorFlow');
    if (text.includes('statistics')) tags.push('Statistics');
    return tags.slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://upload.wikimedia.org/wikipedia/commons/7/70/Harvard_University_logo.svg';
    const scrapedAt = new Date();
    return [
      {
        title: 'CS50\'s Introduction to Artificial Intelligence with Python',
        provider: this.provider, level: 'Intermediate',
        duration: '7 weeks', durationHours: 70, language: ['English'],
        link: 'https://cs50.harvard.edu/ai/',
        accreditation: 'Harvard Certificate (via edX)',
        description: 'Explore the concepts and algorithms at the foundation of modern artificial intelligence, diving into the ideas that give rise to technologies like game-playing engines, handwriting recognition, and machine translation. Through hands-on projects, you\'ll use graph search algorithms, adversarial search, and machine learning to solve real problems.',
        category: 'Core ML', tags: ['Python', 'AI', 'Algorithms', 'Harvard', 'CS50'],
        isFree: true, isPaidCertificate: true, logo, isActive: true, trending: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'CS50\'s Introduction to Programming with Python',
        provider: this.provider, level: 'Foundational',
        duration: '9 weeks', durationHours: 50, language: ['English'],
        link: 'https://cs50.harvard.edu/python/',
        accreditation: 'Harvard Certificate (via edX)',
        description: 'An introduction to programming using Python, a language particularly well-suited to machine learning and AI work. Learn functions, arguments, variables, data types, conditionals, loops, and object-oriented programming.',
        category: 'Data Science', tags: ['Python', 'Programming', 'Beginner', 'Harvard'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Data Science: Machine Learning',
        provider: this.provider, level: 'Intermediate',
        duration: '8 weeks', durationHours: 40, language: ['English'],
        link: 'https://pll.harvard.edu/course/data-science-machine-learning',
        accreditation: 'Harvard Certificate (via edX)',
        description: 'Build a movie recommendation system and learn the science behind one of the most popular and successful data science techniques. Learn how to train ML models, perform cross-validation, and use regularization. Part of the HarvardX Data Science Professional Certificate.',
        category: 'Core ML', tags: ['Machine Learning', 'R', 'Data Science', 'Recommendation Systems'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'CS50\'s Introduction to Computer Science',
        provider: this.provider, level: 'Foundational',
        duration: '12 weeks', durationHours: 100, language: ['English'],
        link: 'https://cs50.harvard.edu/x/',
        accreditation: 'Harvard Certificate (via edX)',
        description: 'Harvard University\'s introduction to the intellectual enterprises of computer science and the art of programming for majors and non-majors alike, with or without prior programming experience. A starting point for future AI/ML learners.',
        category: 'Foundational Topics', tags: ['Programming', 'CS Fundamentals', 'C', 'Python', 'Harvard'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'High-Dimensional Data Analysis',
        provider: this.provider, level: 'Advanced',
        duration: '8 weeks', durationHours: 40, language: ['English'],
        link: 'https://pll.harvard.edu/course/data-analysis-life-sciences-4-high-dimensional-data-analysis',
        accreditation: 'Harvard Certificate (via edX)',
        description: 'Learn about techniques commonly used in the analysis of high-dimensional data found in genomics and related fields. Covers PCA, distance methods, cluster analysis, and machine learning methods applied to high-dimensional biology data.',
        category: 'Data Science', tags: ['Statistics', 'R', 'Data Analysis', 'Advanced', 'Bioinformatics'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
    ];
  }
}
