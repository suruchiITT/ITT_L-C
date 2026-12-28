import { connectDatabase, disconnectDatabase } from '../config/database';
import { env, isProduction } from '../config/env';
import { logger } from '../config/logger';
import { hashPassword } from '../modules/auth/password';
import { eventTemplateService } from '../modules/event/eventTemplate.service';
import { userRepository } from '../modules/user/user.repository';
import { createPlanners, createVendors } from './sampleAccounts';
import { samplePlanners } from './sampleData';
import { saveSampleContract } from './sampleContract';
import { createConference, createPastCelebration, createWedding } from './sampleEvents';

const createAdministrator = async (): Promise<void> => {
  const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = env;
  if (!email || !password) return logger.warn('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env to create the administrator');
  if (await userRepository.exists({ email })) return logger.info('The administrator already exists');
  await userRepository.create({ name: 'Platform Admin', email, role: 'SUPER_ADMIN', passwordHash: await hashPassword(password) });
  logger.info({ email }, 'Administrator created');
};

const createSampleData = async (): Promise<void> => {
  if (await userRepository.exists({ email: samplePlanners[0].email })) return logger.info('Sample data already exists');
  const [planners, vendors] = await Promise.all([createPlanners(), createVendors()]);
  await saveSampleContract();
  await createPastCelebration(planners, vendors);
  await createWedding(planners, vendors);
  await createConference(planners);
  logger.info('Sample data created. The accounts are listed in src/seed/sampleData.ts');
};

/** Safe to run again: it only adds what is missing and never deletes anything. */
const seedDatabase = async (): Promise<void> => {
  await connectDatabase();
  await eventTemplateService.ensureDefaultTemplates();
  await createAdministrator();
  if (!isProduction) await createSampleData();
};

seedDatabase()
  .catch((error: unknown) => {
    logger.error({ error }, 'Seeding failed');
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
