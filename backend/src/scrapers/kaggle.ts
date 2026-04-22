import axios from 'axios';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class KaggleScraper extends BaseScraper {
  provider = 'Kaggle';
  private sourceUrl = 'https://www.kaggle.com/learn';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    this.log('info', 'Starting Kaggle Learn scrape');

    try {
      const response = await axios.get(this.sourceUrl, {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });

      const $ = cheerio.load(response.data);

      // Kaggle uses React SSR; try to find course data in JSON or HTML
      // Look for script tags with JSON data
      let courseData: Array<{ title?: string; description?: string; url?: string; numLessons?: number }> = [];

      $('script').each((_, script) => {
        const content = $(script).html() || '';
        if (content.includes('courseTitle') || content.includes('trackTitle')) {
          const jsonMatch = content.match(/\{"courses":\s*\[[\s\S]*?\]\}/);
          if (jsonMatch) {
            try {
              const parsed = JSON.parse(jsonMatch[0]);
              courseData = parsed.courses || [];
            } catch {
              // Ignore parse errors
            }
          }
        }
      });

      if (courseData.length > 0) {
        for (const course of courseData) {
          if (!course.title) continue;
          const durationHours = (course.numLessons || 5) * 0.5;
          results.push({
            title: this.cleanText(course.title),
            provider: this.provider,
            level: this.inferLevel(course.title),
            duration: `${durationHours} hours`,
            durationHours,
            language: ['English'],
            link: course.url
              ? course.url.startsWith('http')
                ? course.url
                : `https://www.kaggle.com${course.url}`
              : `https://www.kaggle.com/learn/${course.title.toLowerCase().replace(/\s+/g, '-')}`,
            accreditation: 'Kaggle Certificate of Completion',
            description: this.cleanText(course.description || `Learn ${course.title} with Kaggle's free, hands-on micro-courses.`),
            category: this.inferCategory(course.title),
            tags: this.inferTags(course.title),
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://www.vectorlogo.zone/logos/kaggle/kaggle-icon.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });
        }
      }

      // Fallback: scrape HTML directly
      if (results.length < 5) {
        $('[class*="track"], [class*="course"], [class*="learn-card"]').each((_, el) => {
          try {
            const $el = $(el);
            const title = this.cleanText($el.find('h2, h3, h4, [class*="title"]').first().text());
            if (!title || title.length < 3) return;
            if (results.some((r) => r.title === title)) return;

            const description = this.cleanText(
              $el.find('p, [class*="description"]').first().text() ||
              `Learn ${title} with Kaggle's free micro-courses`
            );
            const href = $el.find('a').attr('href') || `/learn/${title.toLowerCase().replace(/\s+/g, '-')}`;
            const link = href.startsWith('http') ? href : `https://www.kaggle.com${href}`;

            results.push({
              title,
              provider: this.provider,
              level: this.inferLevel(title),
              duration: '5 hours',
              durationHours: 5,
              language: ['English'],
              link,
              accreditation: 'Kaggle Certificate of Completion',
              description,
              category: this.inferCategory(title),
              tags: this.inferTags(title),
              isFree: true,
              isPaidCertificate: false,
              logo: 'https://www.vectorlogo.zone/logos/kaggle/kaggle-icon.svg',
              isActive: true,
              scrapedAt: new Date(),
              lastVerified: new Date(),
              sourceUrl: this.sourceUrl,
            });
          } catch {
            // Skip
          }
        });
      }

      // Always include known courses
      const known = this.getKnownCourses();
      for (const k of known) {
        if (!results.some((r) => r.link === k.link)) {
          results.push(k);
        }
      }
    } catch (error) {
      this.log('error', 'Kaggle scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    }

    this.log('info', `Total Kaggle courses: ${results.length}`);
    return results;
  }

  private inferLevel(title: string): 'Foundational' | 'Intermediate' | 'Advanced' {
    const lower = title.toLowerCase();
    if (lower.includes('advanced') || lower.includes('deep learning') || lower.includes('feature engineering')) return 'Advanced';
    if (lower.includes('intro') || lower.includes('python basics') || lower.includes('ai ethics')) return 'Foundational';
    return 'Intermediate';
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('computer vision') || lower.includes('image')) return 'Computer Vision';
    if (lower.includes('nlp') || lower.includes('natural language') || lower.includes('text')) return 'NLP';
    if (lower.includes('python') || lower.includes('sql') || lower.includes('pandas')) return 'Data Science';
    if (lower.includes('machine learning') || lower.includes('ml')) return 'Core ML';
    if (lower.includes('ai ethics') || lower.includes('responsible')) return 'AI Ethics';
    if (lower.includes('feature') || lower.includes('data cleaning')) return 'Data Science';
    return 'Core ML';
  }

  private inferTags(title: string): string[] {
    const lower = title.toLowerCase();
    const tags: string[] = ['Kaggle', 'Free'];
    if (lower.includes('python')) tags.push('Python');
    if (lower.includes('pandas')) tags.push('Pandas');
    if (lower.includes('sql')) tags.push('SQL');
    if (lower.includes('tensorflow') || lower.includes('deep learning')) tags.push('TensorFlow');
    if (lower.includes('nlp') || lower.includes('natural language')) tags.push('NLP');
    if (lower.includes('computer vision')) tags.push('Computer Vision');
    if (lower.includes('machine learning')) tags.push('Machine Learning');
    return tags.slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://www.vectorlogo.zone/logos/kaggle/kaggle-icon.svg';
    const scrapedAt = new Date();
    const courses = [
      { title: 'Intro to Machine Learning', slug: 'intro-to-machine-learning', level: 'Foundational' as const, hours: 3, cat: 'Core ML', tags: ['Machine Learning', 'Python', 'Scikit-learn'], desc: 'Learn the core ideas in machine learning, and build your first models. Covers decision trees, model validation, underfitting/overfitting, and random forests.' },
      { title: 'Intermediate Machine Learning', slug: 'intermediate-machine-learning', level: 'Intermediate' as const, hours: 4, cat: 'Core ML', tags: ['Machine Learning', 'XGBoost', 'Cross-Validation'], desc: 'Handle missing values, non-numeric features, data leakage, and more. Learn XGBoost, cross-validation, and hyperparameter tuning.' },
      { title: 'Python', slug: 'python', level: 'Foundational' as const, hours: 5, cat: 'Data Science', tags: ['Python', 'Programming', 'Basics'], desc: 'Learn the most important language for data science. Covers syntax, functions, lists, loops, strings, and working with external libraries.' },
      { title: 'Pandas', slug: 'pandas', level: 'Foundational' as const, hours: 4, cat: 'Data Science', tags: ['Pandas', 'Python', 'Data Analysis'], desc: 'Solve short hands-on challenges to perfect your data manipulation skills. Learn to read, sort, summarize, and map data with Pandas.' },
      { title: 'Deep Learning', slug: 'deep-learning', level: 'Intermediate' as const, hours: 6, cat: 'Deep Learning', tags: ['Deep Learning', 'TensorFlow', 'CNN'], desc: 'Use TensorFlow and Keras to build and train deep learning models for computer vision. Covers convolutional networks, transfer learning, and data augmentation.' },
      { title: 'Computer Vision', slug: 'computer-vision', level: 'Intermediate' as const, hours: 5, cat: 'Computer Vision', tags: ['Computer Vision', 'CNN', 'TensorFlow'], desc: 'Build convolutional neural networks with TensorFlow and Keras. Learn feature detection, custom convnets, transfer learning, and data augmentation.' },
      { title: 'Natural Language Processing', slug: 'natural-language-processing', level: 'Intermediate' as const, hours: 3, cat: 'NLP', tags: ['NLP', 'Text Classification', 'spaCy'], desc: 'Learn to represent text as data using machine learning. Covers tokenization, word embeddings, linear classifiers, and processing text with spaCy.' },
      { title: 'Intro to AI Ethics', slug: 'intro-to-ai-ethics', level: 'Foundational' as const, hours: 4, cat: 'AI Ethics', tags: ['AI Ethics', 'Fairness', 'Responsible AI'], desc: 'Explore practical tools to guide the responsible design and deployment of AI systems. Covers human-centered design, fairness, model cards, and more.' },
      { title: 'Feature Engineering', slug: 'feature-engineering', level: 'Advanced' as const, hours: 5, cat: 'Data Science', tags: ['Feature Engineering', 'Machine Learning', 'Python'], desc: 'Better features make better models. Learn how to create and transform features to maximize model performance using mutual information, PCA, and clustering.' },
      { title: 'Time Series', slug: 'time-series', level: 'Intermediate' as const, hours: 5, cat: 'Core ML', tags: ['Time Series', 'Forecasting', 'Python'], desc: 'Apply machine learning to real-world forecasting tasks. Learn linear regression for trends, seasonality, hybrid models, and forecasting with ML.' },
    ];
    return courses.map((c) => ({
      title: c.title, provider: this.provider, level: c.level,
      duration: `${c.hours} hours`, durationHours: c.hours, language: ['English'],
      link: `https://www.kaggle.com/learn/${c.slug}`,
      accreditation: 'Kaggle Certificate of Completion',
      description: c.desc, category: c.cat, tags: ['Kaggle', 'Free', ...c.tags],
      isFree: true, isPaidCertificate: false, logo, isActive: true,
      scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
    }));
  }
}
