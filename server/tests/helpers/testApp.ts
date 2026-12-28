import type { Express } from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase } from '../../src/config/database';
import { hashPassword } from '../../src/modules/auth/password';
import { eventTemplateService } from '../../src/modules/event/eventTemplate.service';
import { userRepository } from '../../src/modules/user/user.repository';
import { vendorRepository } from '../../src/modules/vendor/vendor.repository';
import { addDays, startOfDay } from '../../src/shared/utils/dateUtils';

export const testPassword = 'SecurePass123!';

export interface TestUser {
  id: string;
  email: string;
  accessToken: string;
  refreshToken: string;
}

let app: Express;

const dropTestDatabase = async (): Promise<void> => {
  const { name } = mongoose.connection;
  if (!name.startsWith('eventcraft_test_')) throw new Error(`Refusing to clear "${name}"`);
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
};

export const useTestApp = (): void => {
  beforeAll(async () => {
    await connectDatabase();
    await dropTestDatabase();
    await eventTemplateService.ensureDefaultTemplates();
    app = createApp();
  });
  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });
};

type Method = 'get' | 'post' | 'put' | 'delete';

/** Sends a request, with the user's token when a user is given. */
export const call = (method: Method, path: string, user?: { accessToken: string } | null, body?: object) => {
  const testRequest = request(app)[method](`/api${path}`);
  if (user) testRequest.set('Authorization', `Bearer ${user.accessToken}`);
  return body ? testRequest.send(body) : testRequest;
};

let userCounter = 0;

export const createUser = async (role: 'PLANNER' | 'VENDOR' = 'PLANNER', name = 'Test User'): Promise<TestUser> => {
  userCounter += 1;
  const email = `${role.toLowerCase()}${userCounter}@example.com`;
  await call('post', '/auth/register', null, { name, email, password: testPassword, role }).expect(201);
  const { body } = await call('post', '/auth/login', null, { email, password: testPassword }).expect(200);
  return { id: body.user.id, email, accessToken: body.accessToken, refreshToken: body.refreshToken };
};

export const createAdmin = async (): Promise<TestUser> => {
  userCounter += 1;
  const email = `admin${userCounter}@example.com`;
  await userRepository.create({ name: 'Admin', email, role: 'SUPER_ADMIN', passwordHash: await hashPassword(testPassword) });
  const { body } = await call('post', '/auth/login', null, { email, password: testPassword });
  return { id: body.user.id, email, accessToken: body.accessToken, refreshToken: body.refreshToken };
};

export const daysFromNow = (dayCount: number): string =>
  addDays(startOfDay(new Date()), dayCount).toISOString().slice(0, 10);

export const eventInput = (overrides: object = {}) => ({
  title: 'Sharma-Patel Wedding',
  type: 'WEDDING',
  subType: 'HINDU',
  startDate: daysFromNow(60),
  endDate: daysFromNow(63),
  venue: 'Grand Hyatt, Mumbai',
  totalBudget: 1_000_000,
  guestCountEstimate: 300,
  ...overrides,
});

export const createEvent = async (planner: TestUser, overrides: object = {}): Promise<{ id: string; shareCode: string }> => {
  const { body } = await call('post', '/events', planner, eventInput(overrides)).expect(201);
  return body;
};

export const createVendor = async (overrides: object = {}, isApproved = true) => {
  const user = await createUser('VENDOR', 'Vendor Person');
  const { body } = await call('post', '/vendors/register', user, {
    businessName: 'Royal Caterers',
    category: 'CATERING',
    services: ['Vegetarian', 'Vegan'],
    priceRange: { min: 500, max: 1500, unit: 'per plate' },
    serviceArea: ['Mumbai', 'Pune'],
    ...overrides,
  }).expect(201);
  if (isApproved) await vendorRepository.updateById(body.id, { status: 'APPROVED' });
  return { user, vendorId: body.id as string };
};

export const getApp = (): Express => app;
