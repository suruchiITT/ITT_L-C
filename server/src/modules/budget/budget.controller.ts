import type { Request, Response } from 'express';
import { getActor, getEvent, getParam, getQuery } from '../../shared/http/requestContext';
import { budgetService } from './budget.service';
import { budgetReportService } from './budgetReport.service';
import { expenseService } from './expense.service';

export const setBudget = async (request: Request, response: Response) => {
  response.json(await budgetService.setBudget(getEvent(request), getActor(request), request.body));
};

export const getBudgetSummary = async (request: Request, response: Response) => {
  response.json(await budgetService.getSummary(getEvent(request)));
};

export const suggestBudget = async (request: Request, response: Response) => {
  const { totalBudget } = getQuery<{ totalBudget: number }>(request);
  response.json(await budgetService.suggestAllocations(getEvent(request), totalBudget));
};

export const exportBudget = async (request: Request, response: Response) => {
  const { format } = getQuery<{ format: 'pdf' | 'csv' }>(request);
  response.attachment(`budget-report.${format}`);
  if (format === 'pdf') {
    (await budgetReportService.exportPdf(getEvent(request))).pipe(response);
    return;
  }
  // The leading byte order mark makes Excel read the file as UTF-8.
  response.type('text/csv').send(`\uFEFF${await budgetReportService.exportCsv(getEvent(request))}`);
};

export const logExpense = async (request: Request, response: Response) => {
  response.status(201).json(await expenseService.logExpense(getEvent(request), getActor(request), request.body));
};

export const listExpenses = async (request: Request, response: Response) => {
  response.json(await expenseService.listExpenses(getEvent(request)));
};

export const deleteExpense = async (request: Request, response: Response) => {
  await expenseService.deleteExpense(getEvent(request), getActor(request), getParam(request, 'expenseId'));
  response.json({ message: 'The expense has been deleted.' });
};
