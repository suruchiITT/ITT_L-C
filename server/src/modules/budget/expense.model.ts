import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { BUDGET_CATEGORIES, type BudgetCategory, PAYMENT_METHODS, type PaymentMethod } from '../../constants';

export interface ExpenseRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  title: string;
  amount: number;
  category: BudgetCategory;
  vendorId: Types.ObjectId | null;
  /** Set when the expense was created by paying a booking milestone. */
  bookingId: Types.ObjectId | null;
  paymentMethod: PaymentMethod;
  receipt?: string;
  date: Date;
  createdBy: Types.ObjectId;
  createdAt: Date;
}

const expenseSchema = new Schema<ExpenseRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, enum: BUDGET_CATEGORIES, required: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor', default: null },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    receipt: String,
    date: { type: Date, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

expenseSchema.virtual('vendor', { ref: 'Vendor', localField: 'vendorId', foreignField: '_id', justOne: true });
expenseSchema.index({ eventId: 1, date: -1 });
expenseSchema.index({ eventId: 1, category: 1 });

export type ExpenseDocument = HydratedDocument<ExpenseRecord>;
export const ExpenseModel = model<ExpenseRecord>('Expense', expenseSchema);
