import { createModuleRouter } from '../../shared/http/routeRegistry';
import * as controller from './budget.controller';
import * as schemas from './budget.validation';

const planners = ['PLANNER', 'SUPER_ADMIN'] as const;

export const budgetRouter = createModuleRouter('Budget', [
  { method: 'post', path: '/events/:eventId/budget', summary: 'Set the total budget and categories', access: planners, eventPermission: 'EDIT', body: schemas.setBudgetSchema, handler: controller.setBudget },
  { method: 'get', path: '/events/:eventId/budget/summary', summary: 'Get spent and allocated amounts', access: planners, eventPermission: 'VIEW', handler: controller.getBudgetSummary },
  { method: 'get', path: '/events/:eventId/budget/suggestions', summary: 'Suggest a split by category', access: planners, eventPermission: 'VIEW', query: schemas.suggestBudgetSchema, handler: controller.suggestBudget },
  { method: 'get', path: '/events/:eventId/budget/export', summary: 'Download the report as PDF or CSV', access: planners, eventPermission: 'VIEW', query: schemas.exportBudgetSchema, handler: controller.exportBudget },
  { method: 'get', path: '/events/:eventId/expenses', summary: 'List expenses', access: planners, eventPermission: 'VIEW', handler: controller.listExpenses },
  { method: 'post', path: '/events/:eventId/expenses', summary: 'Log an expense', access: planners, eventPermission: 'EDIT', body: schemas.logExpenseSchema, handler: controller.logExpense },
  { method: 'delete', path: '/events/:eventId/expenses/:expenseId', summary: 'Delete an expense', access: planners, eventPermission: 'EDIT', handler: controller.deleteExpense },
]);
