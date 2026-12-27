import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { TASK_PRIORITIES, TASK_STATUSES, type TaskPriority, type TaskStatus } from '../../constants';

export interface TaskRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  subEventId: Types.ObjectId | null;
  title: string;
  description?: string;
  assigneeId: Types.ObjectId | null;
  status: TaskStatus;
  priority: TaskPriority;
  startDate?: Date | null;
  dueDate: Date;
  isMilestone: boolean;
  dependencies: Types.ObjectId[];
  completedAt: Date | null;
  createdAt: Date;
}

const taskSchema = new Schema<TaskRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    subEventId: { type: Schema.Types.ObjectId, ref: 'SubEvent', default: null },
    title: { type: String, required: true, trim: true },
    description: String,
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: TASK_STATUSES, default: 'TODO' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'MEDIUM' },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, required: true },
    isMilestone: { type: Boolean, default: false },
    dependencies: [{ type: Schema.Types.ObjectId, ref: 'Task' }],
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

taskSchema.virtual('assignee', { ref: 'User', localField: 'assigneeId', foreignField: '_id', justOne: true });
taskSchema.virtual('event', { ref: 'Event', localField: 'eventId', foreignField: '_id', justOne: true });
taskSchema.index({ eventId: 1, status: 1 });
taskSchema.index({ assigneeId: 1, status: 1 });
taskSchema.index({ status: 1, dueDate: 1 });

export type TaskDocument = HydratedDocument<TaskRecord>;
export const TaskModel = model<TaskRecord>('Task', taskSchema);
