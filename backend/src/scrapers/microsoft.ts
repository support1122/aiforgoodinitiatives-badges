import axios from 'axios';
import { BaseScraper } from './base';
import { ICertification } from '../models/Certification';

interface MSLearnModule {
  uid: string;
  title: string;
  summary: string;
  url: string;
  duration_in_minutes: number;
  levels: string[];
  roles: string[];
  products: string[];
  subjects: string[];
  icon_url?: string;
}

export class MicrosoftScraper extends BaseScraper {
  provider = 'Microsoft';
  // Microsoft Learn has a public catalog API
  private apiUrl = 'https://learn.microsoft.com/api/catalog/?locale=en-us&type=modules&subject=artificial-intelligence&$top=100';
  private sourceUrl = 'https://learn.microsoft.com/en-us/training/browse/?terms=AI&resource_type=module';

  async scrapeAll(): Promise<Partial<ICertification>[]> {
    const results: Partial<ICertification>[] = [];
    this.log('info', 'Starting Microsoft Learn scrape (via catalog API)');

    try {
      // Fetch from Microsoft Learn catalog API
      const response = await axios.get<{ modules: MSLearnModule[] }>(this.apiUrl, {
        timeout: 20000,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 (compatible; BadgeDirectoryBot/1.0)',
        },
      });

      const modules: MSLearnModule[] = response.data.modules || [];
      this.log('info', `Retrieved ${modules.length} modules from Microsoft Learn API`);

      for (const module of modules) {
        if (!module.title || !module.url) continue;

        const durationHours = Math.round((module.duration_in_minutes || 60) / 60 * 10) / 10;
        const duration =
          durationHours < 1
            ? `${module.duration_in_minutes || 60} minutes`
            : `${durationHours} hour${durationHours !== 1 ? 's' : ''}`;

        const levelText = module.levels?.[0] || 'beginner';
        const level = this.normalizeLevel(levelText);

        const category = this.inferCategoryFromProducts(module.products, module.subjects, module.title);
        const tags = this.buildTags(module.products, module.roles, module.title);

        const link = module.url.startsWith('http')
          ? module.url
          : `https://learn.microsoft.com${module.url}`;

        results.push({
          title: this.cleanText(module.title),
          provider: this.provider,
          level,
          duration,
          durationHours,
          language: ['English'],
          link,
          accreditation: 'Microsoft Learn Achievement',
          description: this.cleanText(module.summary || `Learn ${module.title} with Microsoft Learn`),
          category,
          tags,
          isFree: true,
          isPaidCertificate: false,
          logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
          isActive: true,
          scrapedAt: new Date(),
          lastVerified: new Date(),
          sourceUrl: this.sourceUrl,
        });
      }

      // Also try the learning paths endpoint
      try {
        const pathsResponse = await axios.get<{ learningPaths: MSLearnModule[] }>(
          'https://learn.microsoft.com/api/catalog/?locale=en-us&type=learningPaths&subject=artificial-intelligence',
          {
            timeout: 15000,
            headers: { 'Accept': 'application/json' },
          }
        );
        const paths = pathsResponse.data.learningPaths || [];
        for (const path of paths.slice(0, 20)) {
          if (!path.title || !path.url) continue;
          const durationHours = Math.round((path.duration_in_minutes || 120) / 60 * 10) / 10;
          results.push({
            title: this.cleanText(path.title),
            provider: this.provider,
            level: this.normalizeLevel(path.levels?.[0] || 'beginner'),
            duration: `${durationHours} hours`,
            durationHours,
            language: ['English'],
            link: path.url.startsWith('http') ? path.url : `https://learn.microsoft.com${path.url}`,
            accreditation: 'Microsoft Learn Achievement',
            description: this.cleanText(path.summary || `A structured learning path for ${path.title}`),
            category: this.inferCategoryFromProducts(path.products, path.subjects, path.title),
            tags: this.buildTags(path.products, path.roles, path.title),
            isFree: true,
            isPaidCertificate: false,
            logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
            isActive: true,
            scrapedAt: new Date(),
            lastVerified: new Date(),
            sourceUrl: this.sourceUrl,
          });
        }
      } catch {
        // Learning paths fetch failed, continue with modules
      }

      if (results.length < 5) {
        results.push(...this.getKnownCourses());
      }
    } catch (error) {
      this.log('error', 'Microsoft Learn API failed, using known courses', { error: String(error) });
      results.push(...this.getKnownCourses());
    }

    this.log('info', `Total Microsoft courses: ${results.length}`);
    return results;
  }

  private inferCategoryFromProducts(products: string[], subjects: string[], title: string): string {
    const combined = [...(products || []), ...(subjects || []), title].join(' ').toLowerCase();
    if (combined.includes('azure openai') || combined.includes('copilot') || combined.includes('generative')) return 'Generative AI';
    if (combined.includes('vision') || combined.includes('custom vision')) return 'Computer Vision';
    if (combined.includes('language') || combined.includes('text') || combined.includes('speech')) return 'NLP';
    if (combined.includes('ml') || combined.includes('machine learning')) return 'Core ML';
    if (combined.includes('responsible') || combined.includes('ethics')) return 'AI Ethics';
    if (combined.includes('mlops') || combined.includes('deploy') || combined.includes('devops')) return 'MLOps';
    if (combined.includes('data') || combined.includes('analytics')) return 'Data Science';
    return 'Cloud AI';
  }

  private buildTags(products: string[], roles: string[], title: string): string[] {
    const tags = ['Microsoft', 'Azure'];
    const lower = title.toLowerCase();
    const kw: Record<string, string> = {
      'azure': 'Azure', 'openai': 'OpenAI', 'copilot': 'Copilot',
      'cognitive': 'Cognitive Services', 'vision': 'Computer Vision',
      'language': 'Language', 'speech': 'Speech', 'bot': 'Bot Framework',
      'mlops': 'MLOps', 'pytorch': 'PyTorch', 'llm': 'LLM',
    };
    for (const [k, v] of Object.entries(kw)) {
      if (lower.includes(k)) tags.push(v);
    }
    if (products?.includes('azure-machine-learning')) tags.push('Azure ML');
    return [...new Set(tags)].slice(0, 8);
  }

  private getKnownCourses(): Partial<ICertification>[] {
    return [
      {
        title: 'Introduction to AI Technology for Business Leaders',
        provider: this.provider,
        level: 'Foundational',
        duration: '45 minutes',
        durationHours: 0.75,
        language: ['English'],
        link: 'https://learn.microsoft.com/en-us/training/paths/transform-your-business-with-microsoft-ai/',
        accreditation: 'Microsoft Learn Achievement',
        description: 'Understand how artificial intelligence can transform business processes and competitive positioning. Explore Microsoft\'s AI principles and tools to identify opportunities for AI implementation.',
        category: 'Foundational Topics',
        tags: ['Business AI', 'Azure', 'Microsoft', 'Leadership'],
        isFree: true,
        isPaidCertificate: false,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'AI-900: Microsoft Azure AI Fundamentals',
        provider: this.provider,
        level: 'Foundational',
        duration: '8 hours',
        durationHours: 8,
        language: ['English'],
        link: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/',
        accreditation: 'Microsoft Certified: Azure AI Fundamentals',
        description: 'Demonstrate knowledge of machine learning and AI concepts, as well as related Microsoft Azure services. This certification is ideal for people who want to demonstrate foundational knowledge of AI and ML in cloud environments.',
        category: 'Foundational Topics',
        tags: ['Azure', 'Certification', 'AI-900', 'Microsoft', 'Cloud'],
        isFree: true,
        isPaidCertificate: true,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
      {
        title: 'Develop Generative AI Solutions with Azure OpenAI Service',
        provider: this.provider,
        level: 'Intermediate',
        duration: '6 hours',
        durationHours: 6,
        language: ['English'],
        link: 'https://learn.microsoft.com/en-us/training/paths/develop-ai-solutions-azure-openai/',
        accreditation: 'Microsoft Learn Achievement',
        description: 'Learn how to use Azure OpenAI Service to build generative AI applications. Covers prompt engineering, embeddings, RAG patterns, and deploying GPT models responsibly in enterprise contexts.',
        category: 'Generative AI',
        tags: ['Azure OpenAI', 'GPT', 'GenAI', 'Prompt Engineering', 'RAG'],
        isFree: true,
        isPaidCertificate: false,
        logo: 'https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg',
        isActive: true,
        scrapedAt: new Date(),
        lastVerified: new Date(),
        sourceUrl: this.sourceUrl,
      },
    ];
  }
}
