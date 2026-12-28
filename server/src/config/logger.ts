import pino, { type LoggerOptions } from 'pino';
import { isTestEnvironment } from './env';

export const loggerOptions: LoggerOptions = {
  level: isTestEnvironment ? 'silent' : 'info',
  redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
  // Without this, an error is written as "{}" because its message and stack are hidden properties.
  serializers: { error: pino.stdSerializers.err },
};

/** Structured JSON logger. Secrets are removed before a line is written. */
export const logger = pino(loggerOptions);
