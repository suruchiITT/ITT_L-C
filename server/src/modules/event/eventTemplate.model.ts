import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import {
  BUDGET_CATEGORIES,
  type BudgetCategory,
  EVENT_TYPES,
  type EventType,
  TASK_PRIORITIES,
  type TaskPriority,
} from '../../constants';

export interface TemplateSubEvent {
  title: string;
  /** Days after the event's first day. */
  dayOffset: number;
  startTime: string;
  endTime: string;
}

export interface TemplateChecklistItem {
  title: string;
  daysBefore: number;
  priority: TaskPriority;
}

export interface TemplateBudgetSplit {
  category: BudgetCategory;
  percentage: number;
}

export interface EventTemplateRecord {
  _id: Types.ObjectId;
  name: string;
  type: EventType;
  subType?: string;
  subEvents: TemplateSubEvent[];
  checklist: TemplateChecklistItem[];
  budgetSplits: TemplateBudgetSplit[];
}

const eventTemplateSchema = new Schema<EventTemplateRecord>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: EVENT_TYPES, required: true },
    subType: String,
    subEvents: [
      { _id: false, title: { type: String, required: true }, dayOffset: Number, startTime: String, endTime: String },
    ],
    checklist: [
      {
        _id: false,
        title: { type: String, required: true },
        daysBefore: { type: Number, required: true },
        priority: { type: String, enum: TASK_PRIORITIES, default: 'MEDIUM' },
      },
    ],
    budgetSplits: [
      { _id: false, category: { type: String, enum: BUDGET_CATEGORIES }, percentage: { type: Number, min: 0, max: 100 } },
    ],
  },
  { timestamps: true },
);

eventTemplateSchema.index({ type: 1, subType: 1 });

export type EventTemplateDocument = HydratedDocument<EventTemplateRecord>;
export const EventTemplateModel = model<EventTemplateRecord>('EventTemplate', eventTemplateSchema);
