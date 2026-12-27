import type { Types } from 'mongoose';
import type { BudgetCategory } from '../../constants';
import { conflict, notFound } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { formatRupees } from '../../shared/utils/moneyUtils';
import { escapeRegex } from '../../shared/utils/textUtils';
import { systemConfigService } from '../admin/systemConfig.service';
import { auditService } from '../audit/audit.service';
import type { EventDocument } from '../event/event.model';
import { vendorRepository } from '../vendor/vendor.repository';
import { budgetItemRepository, expenseRepository } from './budget.repository';
import type { LogExpenseInput } from './budget.validation';
import { checkBudgetAlerts } from './budgetAlert.service';
import type { ExpenseDocument, ExpenseRecord } from './expense.model';

type NewExpense = Pick<ExpenseRecord, 'title' | 'amount' | 'category' | 'paymentMethod' | 'date'> &
  Partial<Pick<ExpenseRecord, 'vendorId' | 'bookingId' | 'receipt'>>;

/** "Spent" is always added up again from the expenses, so it can never drift from them. */
const refreshSpending = async (eventId: Types.ObjectId, category: BudgetCategory): Promise<void> => {
  const spent = await expenseRepository.sumForCategory(eventId, category);
  await budgetItemRepository.saveItem(eventId, category, { spent });
  await checkBudgetAlerts(eventId);
  realtimeGateway.announceEventChange(eventId, 'BUDGET');
};

const saveExpense = async (event: EventDocument, actor: AuthPrincipal, input: NewExpense): Promise<ExpenseDocument> => {
  const expense = await expenseRepository.create({ ...input, eventId: event._id, createdBy: actor.id as never });
  await refreshSpending(event._id, expense.category);
  await auditService.record(actor, {
    action: 'EXPENSE_LOGGED', resource: 'EXPENSE', resourceId: expense._id, eventId: event._id,
    details: `${actor.name} logged ${formatRupees(expense.amount)} for ${expense.title}`,
  });
  return expense;
};

const assertNotDuplicate = async (event: EventDocument, { title, amount, category }: LogExpenseInput): Promise<void> => {
  const { duplicateExpenseWindowHours } = await systemConfigService.getConfig();
  const windowStart = new Date(Date.now() - duplicateExpenseWindowHours * 60 * 60 * 1000);
  const isDuplicate = await expenseRepository.exists({
    eventId: event._id,
    title: new RegExp(`^${escapeRegex(title)}$`, 'i'),
    amount,
    category,
    createdAt: { $gte: windowStart },
  });
  if (isDuplicate) {
    throw conflict('An expense with the same title, amount and category was logged recently.', 'DUPLICATE_EXPENSE');
  }
};

const logExpense = async (event: EventDocument, actor: AuthPrincipal, input: LogExpenseInput) => {
  if (input.vendorId && !(await vendorRepository.exists({ _id: input.vendorId } as never))) throw notFound('Vendor');
  if (!input.allowDuplicate) await assertNotDuplicate(event, input);
  const { allowDuplicate: _allowDuplicate, vendorId, ...details } = input;
  return saveExpense(event, actor, { ...details, vendorId: (vendorId ?? null) as never });
};

const listExpenses = (event: EventDocument) =>
  expenseRepository.findMany(
    { eventId: event._id },
    { sort: { date: -1, createdAt: -1 }, populate: { path: 'vendor', select: 'businessName' } },
  );

const deleteExpense = async (event: EventDocument, actor: AuthPrincipal, expenseId: string): Promise<void> => {
  const expense = await expenseRepository.findOne({ _id: expenseId, eventId: event._id } as never);
  if (!expense) throw notFound('Expense');
  if (expense.bookingId) throw conflict('This expense is a vendor payment and belongs to a booking, so it cannot be deleted.');
  await expenseRepository.deleteById(expense._id);
  await refreshSpending(event._id, expense.category);
  await auditService.record(actor, {
    action: 'EXPENSE_DELETED', resource: 'EXPENSE', resourceId: expense._id, eventId: event._id,
    details: `${actor.name} deleted the expense ${expense.title}`,
  });
};

export const expenseService = { saveExpense, logExpense, listExpenses, deleteExpense };
