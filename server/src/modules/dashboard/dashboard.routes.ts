import type { Request, Response } from 'express';
import { getActor, getEvent } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { dashboardService } from './dashboard.service';

const getDashboard = async (request: Request, response: Response) => {
  const actor = getActor(request);
  const loadDashboard = actor.role === 'VENDOR' ? dashboardService.getVendorDashboard : dashboardService.getPlannerDashboard;
  response.json(await loadDashboard(actor));
};

const getEventDashboard = async (request: Request, response: Response) => {
  response.json(await dashboardService.getEventDashboard(getEvent(request)));
};

export const dashboardRouter = createModuleRouter('Dashboards', [
  { method: 'get', path: '/dashboard', summary: 'Get my dashboard as planner or vendor', access: ['PLANNER', 'VENDOR'], handler: getDashboard },
  { method: 'get', path: '/events/:eventId/dashboard', summary: 'Get the dashboard of one event', access: ['PLANNER', 'SUPER_ADMIN'], eventPermission: 'VIEW', handler: getEventDashboard },
]);
