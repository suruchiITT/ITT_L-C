import { model, Schema, type Types } from 'mongoose';
import { BUDGET_CATEGORIES, type BudgetCategory } from '../../constants';

export interface BudgetItemRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  category: BudgetCategory;
  allocated: number;
  spent: number;
}

const budgetItemSchema = new Schema<BudgetItemRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    category: { type: String, enum: BUDGET_CATEGORIES, required: true },
    allocated: { type: Number, default: 0, min: 0 },
    spent: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

budgetItemSchema.index({ eventId: 1, category: 1 }, { unique: true });

export const BudgetItemModel = model<BudgetItemRecord>('BudgetItem', budgetItemSchema);
