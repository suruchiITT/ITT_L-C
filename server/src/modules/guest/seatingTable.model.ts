import { type HydratedDocument, model, Schema, type Types } from 'mongoose';

export interface SeatingTableRecord {
  _id: Types.ObjectId;
  eventId: Types.ObjectId;
  name: string;
  capacity: number;
}

const seatingTableSchema = new Schema<SeatingTableRecord>(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true },
    capacity: { type: Number, required: true, min: 1, max: 100 },
  },
  { timestamps: true },
);

seatingTableSchema.index({ eventId: 1, name: 1 }, { unique: true });

export type SeatingTableDocument = HydratedDocument<SeatingTableRecord>;
export const SeatingTableModel = model<SeatingTableRecord>('SeatingTable', seatingTableSchema);
