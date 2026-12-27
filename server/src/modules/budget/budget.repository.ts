import type { Types } from 'mongoose';
import type { BudgetCategory } from '../../constants';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import { BudgetItemModel, type BudgetItemRecord } from './budgetItem.model';
import { ExpenseModel, type ExpenseRecord } from './expense.model';

class BudgetItemRepository extends BaseRepository<BudgetItemRecord> {
  async saveItem(eventId: Types.ObjectId, category: BudgetCategory, changes: Partial<BudgetItemRecord>): Promise<void> {
    await this.model.updateOne({ eventId, category }, { $set: changes }, { upsert: true, runValidators: true });
  }
}

class ExpenseRepository extends BaseRepository<ExpenseRecord> {
  async sumForCategory(eventId: Types.ObjectId, category: BudgetCategory): Promise<number> {
    const [row] = await this.aggregate<{ total: number }>([
      { $match: { eventId, category } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    return row?.total ?? 0;
  }
}

export const budgetItemRepository = new BudgetItemRepository(BudgetItemModel);
export const expenseRepository = new ExpenseRepository(ExpenseModel);
