// Each Jest worker gets its own database, so test files can run at the same time.
const workerDatabase = `eventcraft_test_${process.env.JEST_WORKER_ID ?? '1'}`;

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: `mongodb://127.0.0.1:27017/${workerDatabase}`,
  JWT_ACCESS_SECRET: 'test-secret-that-is-long-enough-for-the-tests',
  CLIENT_URL: 'http://localhost:5173',
  // Blank on purpose: tests must never use real email, storage or Google accounts from .env.
  SMTP_HOST: '',
  CLOUDINARY_CLOUD_NAME: '',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
});
