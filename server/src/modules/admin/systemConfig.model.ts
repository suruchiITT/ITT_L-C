import { model, Schema, type Types } from 'mongoose';
import { DEFAULT_BUDGET_THRESHOLDS } from '../../constants';

/** Platform settings the administrator can change. Only one record exists. */
export interface SystemConfigRecord {
  _id: Types.ObjectId;
  key: 'GLOBAL';
  duplicateExpenseWindowHours: number;
  budgetAlertThresholds: number[];
  paymentReminderDays: number;
  taskReminderDays: number;
  rsvpReminderDays: number;
}

const systemConfigSchema = new Schema<SystemConfigRecord>(
  {
    key: { type: String, default: 'GLOBAL', unique: true },
    duplicateExpenseWindowHours: { type: Number, default: 24 },
    budgetAlertThresholds: { type: [Number], default: DEFAULT_BUDGET_THRESHOLDS },
    paymentReminderDays: { type: Number, default: 3 },
    taskReminderDays: { type: Number, default: 1 },
    rsvpReminderDays: { type: Number, default: 3 },
  },
  { timestamps: true },
);

export const SystemConfigModel = model<SystemConfigRecord>('SystemConfig', systemConfigSchema);
