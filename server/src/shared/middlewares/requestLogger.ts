import { randomUUID } from 'node:crypto';
import { pinoHttp } from 'pino-http';
import { logger } from '../../config/logger';

const correlationHeader = 'x-correlation-id';
const safeCorrelationId = /^[\w-]{8,64}$/;

/** Leaves out everything that could open an account or an invitation: the query and the secret of private links. */
export const toLoggedPath = (url: string): string => url.split('?')[0].replace(/^(\/invitation\/).+/, '$1[hidden]');

/** Logs each request with a correlation id that is also returned to the caller. */
export const requestLogger = pinoHttp({
  logger,
  genReqId: (request, response) => {
    const incomingId = String(request.headers[correlationHeader] ?? '');
    const correlationId = safeCorrelationId.test(incomingId) ? incomingId : randomUUID();
    response.setHeader(correlationHeader, correlationId);
    return correlationId;
  },
  serializers: {
    req: ({ id, method, url }) => ({ id, method, url: toLoggedPath(String(url)) }),
    res: ({ statusCode }) => ({ statusCode }),
  },
});
