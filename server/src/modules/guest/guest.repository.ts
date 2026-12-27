import { BaseRepository } from '../../shared/repositories/baseRepository';
import { BroadcastModel, type BroadcastRecord } from './broadcast.model';
import { type GuestDocument, GuestModel, type GuestRecord } from './guest.model';
import { SeatingTableModel, type SeatingTableRecord } from './seatingTable.model';

class GuestRepository extends BaseRepository<GuestRecord> {
  /** The invitation token is hidden by default because it can log a guest in. */
  async findWithInvitationTokens(eventId: unknown, guestIds?: string[]): Promise<GuestDocument[]> {
    const filter = { eventId, ...(guestIds && { _id: { $in: guestIds } }) };
    return this.model.find(filter as never).select('+invitationToken') as unknown as GuestDocument[];
  }
}

export const guestRepository = new GuestRepository(GuestModel);
export const seatingTableRepository = new BaseRepository<SeatingTableRecord>(SeatingTableModel);
export const broadcastRepository = new BaseRepository<BroadcastRecord>(BroadcastModel);
