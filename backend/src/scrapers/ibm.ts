import axios from 'axios';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

export class IBMScraper extends BaseScraper {
  provider = 'IBM';
  private sourceUrl = 'https://skillsbuild.org/learn/digital-credentials';
  private courseraUrl = 'https://www.coursera.org/search?query=IBM+AI&productDifficultyLevel=Beginner&productDifficultyLevel=Intermediate&partners=IBM&sortBy=BEST_MATCH';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    this.log('info', 'Starting IBM SkillsBuild scrape');

    try {
      // Scrape IBM SkillsBuild via Axios + Cheerio
      const response = await axios.get(this.sourceUrl, {
        timeout: 15000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        },
      });

      const $ = cheerio.load(response.data);

      // Try multiple selectors for IBM SkillsBuild cards
      const cardSelectors = [
        '.course-card',
        '.credential-card',
        '[class*="card"]',
        'article',
        '.tile',
      ];

      let cards = $('body').find(cardSelectors.join(', '));
      this.log('info', `Found ${cards.length} potential cards`);

      cards.each((_, el) => {
        try {
          const $el = $(el);
          const title = this.cleanText($el.find('h2, h3, h4, .title, [class*="title"]').first().text());
          if (!title || title.length < 5) return;

          const description = this.cleanText(
            $el.find('p, .description, [class*="description"]').first().text() ||
            `Learn ${title} with IBM SkillsBuild`
          );

          const link =
            $el.find('a').attr('href') ||
            $el.attr('href') ||
            'https://skillsbuild.org/learn';
          const fullLink = link.startsWith('http') ? link : `https://skillsbuild.org${link}`;

          const levelText = $el.find('[class*="level"], [class*="difficulty"]').text() || 'Foundational';
          const level = this.normalizeLevel(levelText);

          const durationText = $el.find('[class*="duration"], [class*="time"]').text() || '5 hours';
          const duration = this.cleanText(durationText) || '5 hours';
          const durationHours = this.extractDurationHours(duration);

          const category = this.inferCategory(title);

          results.push({
            title,
            provider: this.provider,
            level,
            duration,
            durationHours,
            language: ['English'],
            link: fullLink,
            accreditation: 'IBM Digital Badge',
            description,
            category,
            tags: this.inferTags(title, description),
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });
        } catch {
          // Skip malformed cards
        }
      });

      // Fallback: use known IBM courses from edX/Coursera if scrape yields too few
      if (results.length < 5) {
        this.log('warn', 'Few results from SkillsBuild, using known IBM courses');
        results.push(...this.getKnownCourses());
      }
    } catch (error) {
      this.log('error', 'IBM scrape failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    }

    this.log('info', `Total IBM courses: ${results.length}`);
    return results;
  }

  private getKnownCourses(): Partial<ICertification>[] {
    return [
      {
        title: 'AI for Everyone: Master the Basics',
        provider: this.provider,
        level: 'Foundational',
        duration: '5 hours',
        durationHours: 5,
        language: ['English'],
        link: 'https://www.edx.org/learn/artificial-intelligence/ibm-ai-for-everyone-master-the-basics',
        accreditation: 'IBM Certificate',
        description: 'Learn what AI is, understand how AI works, and explore the wide range of applications AI has in business and society. Discover IBM\'s approach to building ethical AI and how it ensures fairness, robustness, explainability, and transparency.',
        category: 'Foundational Topics',
        tags: ['Beginner', 'IBM', 'AI Basics', 'Business AI'],
        isFree: true,
        isPaidCertificate: true,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Machine Learning with Python',
        provider: this.provider,
        level: 'Intermediate',
        duration: '20 hours',
        durationHours: 20,
        language: ['English'],
        link: 'https://www.coursera.org/learn/machine-learning-with-python',
        accreditation: 'IBM Digital Badge',
        description: 'This course dives into the basics of machine learning using an approachable, and well-known programming language, Python. In this course, we will be reviewing two main components: first, you will be learning about the purpose of Machine Learning and where it applies to the real world.',
        category: 'Core ML',
        tags: ['Python', 'ML', 'IBM', 'Scikit-learn'],
        isFree: true,
        isPaidCertificate: true,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Deep Learning with Keras and TensorFlow',
        provider: this.provider,
        level: 'Intermediate',
        duration: '18 hours',
        durationHours: 18,
        language: ['English'],
        link: 'https://www.coursera.org/learn/deep-learning-with-keras-and-tensorflow',
        accreditation: 'IBM Digital Badge',
        description: 'In this course, you will learn the foundations of deep learning and neural networks, understand gradient descent, back propagation, and activation functions. You\'ll build neural networks using Keras and TensorFlow.',
        category: 'Deep Learning',
        tags: ['TensorFlow', 'Keras', 'Deep Learning', 'Neural Networks'],
        isFree: true,
        isPaidCertificate: true,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'AI Engineering Professional Certificate',
        provider: this.provider,
        level: 'Advanced',
        duration: '6 months',
        durationHours: 120,
        language: ['English'],
        link: 'https://www.coursera.org/professional-certificates/ai-engineer',
        accreditation: 'IBM Professional Certificate',
        description: 'Master AI engineering concepts, deep learning, neural networks, computer vision, NLP, and deploy AI models in production. This professional certificate prepares you for a career as an AI engineer.',
        category: 'AI Engineering',
        tags: ['Professional', 'Deep Learning', 'NLP', 'Computer Vision', 'MLOps'],
        isFree: false,
        isPaidCertificate: true,
        price: '$49/month',
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Introduction to Computer Vision with Watson',
        provider: this.provider,
        level: 'Intermediate',
        duration: '10 hours',
        durationHours: 10,
        language: ['English'],
        link: 'https://www.coursera.org/learn/introduction-computer-vision-watson-opencv',
        accreditation: 'IBM Digital Badge',
        description: 'Learn about computer vision concepts and how to use IBM Watson Visual Recognition and OpenCV to build practical computer vision applications.',
        category: 'Computer Vision',
        tags: ['Computer Vision', 'Watson', 'OpenCV', 'IBM'],
        isFree: true,
        isPaidCertificate: true,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
    ];
  }

  private inferCategory(title: string): string {
    const lower = title.toLowerCase();
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('computer vision') || lower.includes('image')) return 'Computer Vision';
    if (lower.includes('natural language') || lower.includes('nlp') || lower.includes('text')) return 'NLP';
    if (lower.includes('machine learning') || lower.includes('python')) return 'Core ML';
    if (lower.includes('watson') || lower.includes('cloud')) return 'Cloud AI';
    if (lower.includes('data science') || lower.includes('data analysis')) return 'Data Science';
    if (lower.includes('ai for') || lower.includes('everyone') || lower.includes('intro')) return 'Foundational Topics';
    return 'AI Engineering';
  }

  private inferTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = ['IBM'];
    const keywords: Record<string, string> = {
      'python': 'Python', 'tensorflow': 'TensorFlow', 'keras': 'Keras',
      'watson': 'Watson', 'pytorch': 'PyTorch', 'nlp': 'NLP',
      'deep learning': 'Deep Learning', 'reinforcement': 'RL',
      'computer vision': 'Computer Vision', 'transformer': 'Transformers',
    };
    for (const [k, v] of Object.entries(keywords)) {
      if (text.includes(k)) tags.push(v);
    }
    return tags.slice(0, 8);
  }
}
