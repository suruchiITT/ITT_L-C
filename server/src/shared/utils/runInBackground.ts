import { logger } from '../../config/logger';

/** Runs slow work, such as sending email, without making the API caller wait for it. */
export const runInBackground = (description: string, work: () => Promise<unknown>): void => {
  work().catch((error: unknown) => logger.error({ error, description }, 'Background work failed'));
};

/** Processes items in small groups so a large guest list does not flood the mail server. */
export const processInBatches = async <TItem>(
  items: TItem[],
  batchSize: number,
  processItem: (item: TItem) => Promise<void>,
): Promise<void> => {
  for (let index = 0; index < items.length; index += batchSize) {
    await Promise.allSettled(items.slice(index, index + batchSize).map(processItem));
  }
};
