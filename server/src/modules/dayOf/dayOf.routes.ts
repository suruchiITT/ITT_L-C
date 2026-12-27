import type { Request, Response } from 'express';
import { z } from 'zod';
import { getEvent, getQuery } from '../../shared/http/requestContext';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { getDayPlan } from './dayOf.service';

const dayPlanSchema = z.object({ day: z.coerce.date().optional() });

const showDayPlan = async (request: Request, response: Response) => {
  const { day } = getQuery<{ day?: Date }>(request);
  response.json(await getDayPlan(getEvent(request), day));
};

export const dayOfRouter = createModuleRouter('Day-of coordination', [
  { method: 'get', path: '/events/:eventId/day-plan', summary: 'Get the live plan for one day', access: ['PLANNER', 'SUPER_ADMIN'], eventPermission: 'VIEW', query: dayPlanSchema, handler: showDayPlan },
]);
