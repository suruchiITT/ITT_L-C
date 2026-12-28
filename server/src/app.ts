import './shared/types/authPrincipal';
import { existsSync } from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import passport from 'passport';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { configurePassport } from './config/passport';
import { adminRouter } from './modules/admin/admin.routes';
import { analyticsRouter } from './modules/analytics/analytics.routes';
import { authRouter } from './modules/auth/auth.routes';
import { bookingRouter } from './modules/booking/booking.routes';
import { budgetRouter } from './modules/budget/budget.routes';
import { communicationRouter } from './modules/communication/communication.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { dayOfRouter } from './modules/dayOf/dayOf.routes';
import { eventRouter } from './modules/event/event.routes';
import { guestRouter } from './modules/guest/guest.routes';
import { notificationRouter } from './modules/notification/notification.routes';
import { reviewRouter } from './modules/review/review.routes';
import { taskRouter } from './modules/task/task.routes';
import { uploadRouter } from './modules/upload/upload.routes';
import { vendorRouter } from './modules/vendor/vendor.routes';
import { buildOpenApiDocument } from './shared/http/openApi';
import { errorHandler, routeNotFound } from './shared/middlewares/errorHandler';
import { apiLimiter } from './shared/middlewares/rateLimiters';
import { requestLogger } from './shared/middlewares/requestLogger';
import { sanitizeInput } from './shared/middlewares/sanitizeInput';
import { uploadDirectory } from './shared/storage/storageService';

const moduleRouters = [
  authRouter, eventRouter, vendorRouter, bookingRouter, guestRouter, budgetRouter, taskRouter, communicationRouter,
  notificationRouter, reviewRouter, dashboardRouter, analyticsRouter, dayOfRouter, uploadRouter, adminRouter,
];

const clientBuildPath = path.resolve(process.cwd(), '../client/dist');

// Photos may come from Cloudinary or Google, so images are allowed from any https address.
const contentSecurityPolicy = { directives: { 'img-src': ["'self'", 'data:', 'https:'], 'upgrade-insecure-requests': null } };

const addSecurity = (app: Express): void => {
  app.use(requestLogger);
  app.use(helmet({ contentSecurityPolicy }));
  app.use(cors({ origin: env.CLIENT_URL, exposedHeaders: ['x-correlation-id', 'content-disposition'] }));
};

const addApi = (app: Express): void => {
  configurePassport();
  app.use('/uploads', express.static(uploadDirectory, { maxAge: '7d', index: false }));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(buildOpenApiDocument()));
  app.use('/api', apiLimiter, express.json({ limit: '1mb' }), sanitizeInput, passport.initialize());
  app.get('/api/health', (_request, response) => void response.json({ status: 'ok' }));
  app.use('/api', ...moduleRouters);
  app.use('/api', routeNotFound);
};

/** After "npm run build", one server delivers both the API and the web app. */
const addWebApp = (app: Express): void => {
  if (!existsSync(clientBuildPath)) return;
  app.use(express.static(clientBuildPath));
  app.get('/{*anyPath}', (_request, response) => response.sendFile(path.join(clientBuildPath, 'index.html')));
};

export const createApp = (): Express => {
  const app = express();
  app.disable('x-powered-by');
  addSecurity(app);
  addApi(app);
  addWebApp(app);
  app.use(errorHandler);
  return app;
};
