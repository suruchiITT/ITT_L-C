import { createServer, type Server } from 'node:http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { logger } from './config/logger';
import { scheduleReminderJobs } from './jobs/reminderJobs';
import { eventTemplateService } from './modules/event/eventTemplate.service';
import { startRealtimeServer, stopRealtimeServer } from './shared/realtime/realtimeGateway';

const stopGracefully = (httpServer: Server) => async () => {
  logger.info('Shutting down');
  await stopRealtimeServer();
  httpServer.close();
  await disconnectDatabase();
  process.exit(0);
};

const startServer = async (): Promise<void> => {
  await connectDatabase();
  await eventTemplateService.ensureDefaultTemplates();
  const httpServer = createServer(createApp());
  startRealtimeServer(httpServer);
  httpServer.listen(env.PORT, () => logger.info(`EventCraft API is running on http://localhost:${env.PORT}`));
  scheduleReminderJobs();
  process.once('SIGINT', stopGracefully(httpServer));
  process.once('SIGTERM', stopGracefully(httpServer));
};

startServer().catch((error: unknown) => {
  logger.fatal({ error }, 'The server could not start');
  process.exit(1);
});
