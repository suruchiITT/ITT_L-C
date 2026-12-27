import { type HydratedDocument, model, Schema, type Types } from 'mongoose';
import { SCHEDULE_ITEM_STATUSES, type ScheduleItemStatus } from '../../constants';

/** One line of the day-of plan, for example "18:30 - Baraat arrives". */
export interface ScheduleItemRecord {
  _id: Types.ObjectId;
  title: string;
  startTime: string;
  responsiblePerson?: string;
  status: ScheduleItemStatus;
}

export interface SubEventRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  title: string;
  date: Date;
  startTime: string;
  endTime: string;
  venue?: string;
  description?: string;
  scheduleItems: Types.DocumentArray<ScheduleItemRecord>;
}

const scheduleItemSchema = new Schema<ScheduleItemRecord>({
  title: { type: String, required: true },
  startTime: { type: String, required: true },
  responsiblePerson: String,
  status: { type: String, enum: SCHEDULE_ITEM_STATUSES, default: 'PENDING' },
});

const subEventSchema = new Schema<SubEventRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    title: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    venue: String,
    description: String,
    scheduleItems: { type: [scheduleItemSchema], default: [] },
  },
  { timestamps: true },
);

subEventSchema.index({ eventId: 1, date: 1 });

export type SubEventDocument = HydratedDocument<SubEventRecord>;
export const SubEventModel = model<SubEventRecord>('SubEvent', subEventSchema);
