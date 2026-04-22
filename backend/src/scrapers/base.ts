import { ICertification, CertLevel } from '../models/Certification';
import logger from '../config/logger';

export abstract class BaseScraper {
  abstract provider: string;
  abstract scrapeAll(): Promise<Partial<ICertification>[]>;

  protected normalizeLevel(raw: string): CertLevel {
    const lower = raw.toLowerCase().trim();

    if (
      lower.includes('beginner') ||
      lower.includes('introductory') ||
      lower.includes('intro') ||
      lower.includes('foundation') ||
      lower.includes('fundamental') ||
      lower.includes('basic') ||
      lower.includes('overview') ||
      lower.includes('101') ||
      lower === '100' ||
      lower === '200'
    ) {
      return 'Foundational';
    }

    if (
      lower.includes('advanced') ||
      lower.includes('expert') ||
      lower.includes('professional') ||
      lower.includes('master') ||
      lower === '400' ||
      lower === '300'
    ) {
      return 'Advanced';
    }

    if (
      lower.includes('intermediate') ||
      lower.includes('associate') ||
      lower.includes('practitioner')
    ) {
      return 'Intermediate';
    }

    return 'Foundational'; // Default fallback
  }

  protected cleanText(text: string): string {
    return text
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ')
      .replace(/\t+/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim()
      .slice(0, 2000);
  }

  protected extractDurationHours(durationStr: string): number {
    if (!durationStr) return 1;

    const lower = durationStr.toLowerCase().trim();

    // Patterns: "2h 30m", "2 hours", "150 minutes", "3 weeks", "2 months", "1 day"
    const hourMatch = lower.match(/(\d+(?:\.\d+)?)\s*h(?:our)?s?/);
    const minuteMatch = lower.match(/(\d+(?:\.\d+)?)\s*m(?:in(?:ute)?s?)?(?!\w)/);
    const dayMatch = lower.match(/(\d+(?:\.\d+)?)\s*day/);
    const weekMatch = lower.match(/(\d+(?:\.\d+)?)\s*week/);
    const monthMatch = lower.match(/(\d+(?:\.\d+)?)\s*month/);

    let hours = 0;

    if (hourMatch) hours += parseFloat(hourMatch[1]);
    if (minuteMatch) hours += parseFloat(minuteMatch[1]) / 60;
    if (dayMatch) hours += parseFloat(dayMatch[1]) * 6; // ~6 study hours/day
    if (weekMatch) hours += parseFloat(weekMatch[1]) * 10; // ~10 study hours/week
    if (monthMatch) hours += parseFloat(monthMatch[1]) * 40; // ~40 study hours/month

    return hours > 0 ? Math.round(hours * 10) / 10 : 1;
  }

  protected delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  protected log(level: 'info' | 'warn' | 'error' | 'debug', message: string, meta?: object): void {
    logger[level](`[${this.provider}] ${message}`, meta);
  }
}
