import axios from 'axios';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

interface CourseraHit {
  name?: string;
  description?: string;
  slug?: string;
  objectUrl?: string;
  difficulty?: string;
  avgLearningHours?: number;
  partners?: Array<{ name: string }>;
  domains?: Array<{ name: string }>;
  skills?: string[];
  productType?: string;
  isCourseFree?: boolean;
}

export class CourseraScraper extends BaseScraper {
  provider = 'Coursera';
  private sourceUrl = 'https://www.coursera.org/search?query=artificial+intelligence&productDifficultyLevel=Beginner&productDifficultyLevel=Intermediate&topic=Machine+Learning&topic=Deep+Learning&free=true';
  // Coursera catalog API (public, no auth needed for basic search)
  private searchApiUrl = 'https://api.coursera.org/api/courses.v1';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    this.log('info', 'Starting Coursera scrape via catalog API');

    try {
      // Coursera public API for courses
      const response = await axios.get<{ elements: CourseraHit[] }>(this.searchApiUrl, {
        timeout: 15000,
        params: {
          q: 'search',
          query: 'machine learning artificial intelligence',
          fields: 'name,description,slug,difficulty,avgLearningHours,partnerIds,domainTypes,skills',
          limit: 50,
          includes: 'partnerIds',
        },
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'BadgeDirectoryBot/1.0',
        },
      });

      const courses: CourseraHit[] = response.data.elements || [];
      this.log('info', `Coursera API returned ${courses.length} courses`);

      for (const course of courses) {
        if (!course.name) continue;

        const title = this.cleanText(course.name);
        if (!title) continue;

        const slug = course.slug || title.toLowerCase().replace(/\s+/g, '-');
        const link = `https://www.coursera.org/learn/${slug}`;
        const durationHours = course.avgLearningHours || 20;
        const duration = durationHours < 24
          ? `${durationHours} hours`
          : `${Math.round(durationHours / 40)} months`;

        const level = this.normalizeLevel(course.difficulty || 'beginner');
        const description = this.cleanText(
          course.description || `A Coursera course covering ${title}`
        );

        const category = this.inferCategoryFromDomains(course.domains, title);
        const tags = this.buildTags(course.skills, title, course.partners);

        const provider = course.partners?.[0]?.name || 'Coursera';
        const partnerProvider = this.mapPartnerToProvider(provider);

        results.push({
          title,
          provider: partnerProvider,
          level,
          duration,
          durationHours,
          language: ['English'],
          link,
          accreditation: 'Coursera Certificate',
          description,
          category,
          tags,
          isFree: true, // Free to audit
          isPaidCertificate: true, // Certificate costs money
          logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Coursera-Logo_600x600.svg/200px-Coursera-Logo_600x600.svg.png',
          isActive: true,
          scrapedAt: new Date(),
          lastVerified: new Date(),
          sourceUrl: this.sourceUrl,
        });
      }

      if (results.length < 5) {
        results.push(...this.getKnownCourses());
      }
    } catch (error) {
      this.log('error', 'Coursera API failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    }

    this.log('info', `Total Coursera courses: ${results.length}`);
    return results;
  }

  private mapPartnerToProvider(partner: string): string {
    const map: Record<string, string> = {
      'Google': 'Google Cloud',
      'Google Cloud': 'Google Cloud',
      'IBM': 'IBM',
      'DeepLearning.AI': 'DeepLearning.AI',
      'Meta': 'Meta',
      'Amazon Web Services': 'AWS',
      'Microsoft': 'Microsoft',
      'Databricks': 'Databricks',
      'Stanford University': 'Coursera',
      'Duke University': 'Coursera',
      'University of Michigan': 'Coursera',
    };
    return map[partner] || 'Coursera';
  }

  private inferCategoryFromDomains(domains?: Array<{ name: string }>, title?: string): string {
    const domainNames = (domains || []).map((d) => d.name.toLowerCase()).join(' ');
    const lower = `${domainNames} ${(title || '').toLowerCase()}`;
    if (lower.includes('machine learning') || lower.includes('data science')) return 'Core ML';
    if (lower.includes('deep learning') || lower.includes('neural')) return 'Deep Learning';
    if (lower.includes('computer vision') || lower.includes('image')) return 'Computer Vision';
    if (lower.includes('nlp') || lower.includes('natural language')) return 'NLP';
    if (lower.includes('generative') || lower.includes('llm')) return 'Generative AI';
    if (lower.includes('cloud') || lower.includes('mlops')) return 'MLOps';
    return 'Core ML';
  }

  private buildTags(skills?: string[], title?: string, partners?: Array<{ name: string }>): string[] {
    const tags: string[] = ['Coursera', 'Audit'];
    if (partners?.[0]) tags.push(partners[0].name);
    const text = `${(skills || []).join(' ')} ${title || ''}`.toLowerCase();
    const kw: Record<string, string> = {
      'python': 'Python', 'tensorflow': 'TensorFlow', 'pytorch': 'PyTorch',
      'nlp': 'NLP', 'deep learning': 'Deep Learning', 'ml': 'Machine Learning',
      'llm': 'LLM', 'generative': 'GenAI', 'transformer': 'Transformers',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (text.includes(k)) tags.push(v);
    }
    return [...new Set(tags)].slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    const logo = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/97/Coursera-Logo_600x600.svg/200px-Coursera-Logo_600x600.svg.png';
    const scrapedAt = new Date();
    return [
      {
        title: 'Machine Learning Specialization',
        provider: 'Coursera', level: 'Intermediate',
        duration: '3 months', durationHours: 110, language: ['English'],
        link: 'https://www.coursera.org/specializations/machine-learning-introduction',
        accreditation: 'Coursera Certificate',
        description: 'The updated Machine Learning Specialization from Andrew Ng teaches fundamental AI concepts and modern machine learning techniques. Covers supervised learning, unsupervised learning, and best practices for building ML applications.',
        category: 'Core ML', tags: ['Coursera', 'Machine Learning', 'Python', 'TensorFlow', 'Andrew Ng'],
        isFree: true, isPaidCertificate: true, logo, isActive: true, trending: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Deep Learning Specialization',
        provider: 'DeepLearning.AI', level: 'Intermediate',
        duration: '4 months', durationHours: 80, language: ['English'],
        link: 'https://www.coursera.org/specializations/deep-learning',
        accreditation: 'Coursera Certificate',
        description: 'Become a Deep Learning expert. Master the foundations of deep learning, improve your deep neural networks, structure ML projects, build CNNs, and train sequence models.',
        category: 'Deep Learning', tags: ['Coursera', 'Deep Learning', 'TensorFlow', 'CNN', 'RNN'],
        isFree: true, isPaidCertificate: true, logo, isActive: true, trending: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Natural Language Processing Specialization',
        provider: 'DeepLearning.AI', level: 'Advanced',
        duration: '4 months', durationHours: 90, language: ['English'],
        link: 'https://www.coursera.org/specializations/natural-language-processing',
        accreditation: 'Coursera Certificate',
        description: 'Break into NLP. Use logistic regression, naïve Bayes, word vectors, sentiment analysis, machine translation, summarization, and chatbot features using transformers and attention models.',
        category: 'NLP', tags: ['NLP', 'Transformers', 'Attention', 'Python', 'Deep Learning'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'Google AI Essentials',
        provider: 'Google Cloud', level: 'Foundational',
        duration: '5 hours', durationHours: 5, language: ['English'],
        link: 'https://www.coursera.org/learn/google-ai-essentials',
        accreditation: 'Coursera Certificate',
        description: 'Develop the AI skills you need to boost your productivity and enhance your work. Learn how to use AI tools responsibly and create effective prompts for real-world use cases.',
        category: 'Foundational Topics', tags: ['Google', 'AI Essentials', 'Prompt Engineering', 'Productivity'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
      {
        title: 'IBM Data Science Professional Certificate',
        provider: 'IBM', level: 'Intermediate',
        duration: '6 months', durationHours: 120, language: ['English'],
        link: 'https://www.coursera.org/professional-certificates/ibm-data-science',
        accreditation: 'IBM Professional Certificate',
        description: 'Kickstart your career in data science. Learn data science tools and methodologies, work with Python and SQL, build machine learning models, and create data visualizations using real-world datasets.',
        category: 'Data Science', tags: ['IBM', 'Data Science', 'Python', 'SQL', 'Machine Learning'],
        isFree: true, isPaidCertificate: true, logo, isActive: true,
        scrapedAt, lastVerified: scrapedAt, sourceUrl: this.sourceUrl,
      },
    ];
  }
}
