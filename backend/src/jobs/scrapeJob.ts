import cron from 'node-cron';
import { runAllScrapers } from '../scrapers';
import logger from '../config/logger';

let isRunning = false;

/**
 * Run the scraping job with guards against concurrent runs
 */
async function executeScrapingJob(): Promise<void> {
  if (isRunning) {
    logger.warn('Scraping job is already running, skipping this trigger');
    return;
  }

  isRunning = true;
  logger.info('Scheduled scraping job started');

  try {
    const result = await runAllScrapers();

    logger.info('Scheduled scraping job completed', {
      totalScraped: result.totalScraped,
      totalInserted: result.totalInserted,
      totalUpdated: result.totalUpdated,
      totalErrors: result.totalErrors,
      durationMs: result.completedAt.getTime() - result.startedAt.getTime(),
      summaries: result.summaries.map((s) => ({
        provider: s.provider,
        scraped: s.scraped,
        inserted: s.inserted,
        updated: s.updated,
      })),
    });
  } catch (error) {
    const err = error as Error;
    logger.error('Scheduled scraping job failed', {
      message: err.message,
      stack: err.stack,
    });
  } finally {
    isRunning = false;
  }
}

/**
 * Start the cron-scheduled scraping job.
 * Runs daily at 2:00 AM UTC.
 */
export function startScrapeJob(): cron.ScheduledTask {
  // "0 2 * * *" = At 02:00 every day
  const task = cron.schedule('0 2 * * *', () => {
    logger.info('Cron trigger: starting daily scrape job (02:00 UTC)');
    executeScrapingJob().catch((err) => {
      logger.error('Unhandled error in scraping job', { error: String(err) });
    });
  }, {
    scheduled: true,
    timezone: 'UTC',
  });

  logger.info('Scraping cron job scheduled (daily at 02:00 UTC)');

  return task;
}

export { executeScrapingJob };
