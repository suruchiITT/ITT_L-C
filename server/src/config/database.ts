import mongoose from 'mongoose';
import { env } from './env';
import { logger } from './logger';

// Every API response exposes "id" instead of Mongo's internal "_id" and "__v".
mongoose.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_document: unknown, output: Record<string, unknown>) => {
    if (output._id !== undefined) output.id = String(output._id);
    delete output._id;
    return output;
  },
});

export const connectDatabase = async (uri: string = env.MONGODB_URI): Promise<void> => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  // Unique indexes enforce business rules, so wait until they exist.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  logger.info({ database: mongoose.connection.name }, 'MongoDB connected');
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
};
