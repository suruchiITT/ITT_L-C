import type { Request, Response } from 'express';
import { getEvent } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { analyticsService } from './analytics.service';

const getEventAnalytics = async (request: Request, response: Response) => {
  response.json(await analyticsService.getEventAnalytics(getEvent(request)));
};

export const analyticsRouter = createModuleRouter('Analytics', [
  { method: 'get', path: '/events/:eventId/analytics', summary: 'Get cost, guest, task and vendor reports', access: ['PLANNER', 'SUPER_ADMIN'], eventPermission: 'VIEW', handler: getEventAnalytics },
]);
