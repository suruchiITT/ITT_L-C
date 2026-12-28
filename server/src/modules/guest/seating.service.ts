import { conflict, notFound, ruleViolation } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { EventDocument } from '../event/event.model';
import type { GuestDocument, GuestRecord } from './guest.model';
import { guestRepository, seatingTableRepository } from './guest.repository';
import type { SeatingTableInput } from './guest.validation';
import type { SeatingTableDocument } from './seatingTable.model';

type SeatInformation = Pick<GuestRecord, 'rsvpStatus' | 'plusOnes' | 'attendingPlusOnes'>;

/** Until a guest answers, seats are held for everyone they are allowed to bring. */
export const countSeats = ({ rsvpStatus, plusOnes, attendingPlusOnes }: SeatInformation): number => {
  if (rsvpStatus === 'DECLINED') return 0;
  return 1 + (rsvpStatus === 'ATTENDING' ? attendingPlusOnes : plusOnes);
};

const findTable = async (event: EventDocument, tableId: string): Promise<SeatingTableDocument> => {
  const table = await seatingTableRepository.findOne({ _id: tableId, eventId: event._id } as never);
  if (!table) throw notFound('Table');
  return table;
};

const countUsedSeats = async (tableId: unknown, exceptGuestId?: unknown): Promise<number> => {
  const guests = await guestRepository.findMany({ tableId, _id: { $ne: exceptGuestId } } as never);
  return guests.reduce((total, guest) => total + countSeats(guest), 0);
};

const listTables = async (event: EventDocument) => {
  const [tables, guests] = await Promise.all([
    seatingTableRepository.findMany({ eventId: event._id }, { sort: { createdAt: 1 } }),
    guestRepository.findMany({ eventId: event._id, tableId: { $ne: null } }),
  ]);
  return tables.map((table) => {
    const seatedGuests = guests.filter(({ tableId }) => table._id.equals(tableId as never));
    return { ...table.toJSON(), usedSeats: seatedGuests.reduce((total, guest) => total + countSeats(guest), 0) };
  });
};

const addTable = async (event: EventDocument, input: SeatingTableInput) => {
  const table = await seatingTableRepository.create({ ...input, eventId: event._id });
  realtimeGateway.announceEventChange(event._id, 'SEATING');
  return table;
};

const updateTable = async (event: EventDocument, tableId: string, input: SeatingTableInput) => {
  const table = await findTable(event, tableId);
  const usedSeats = await countUsedSeats(table._id);
  if (input.capacity < usedSeats) throw ruleViolation(`${usedSeats} seats at this table are taken. Move guests first.`);
  await table.set(input).save();
  realtimeGateway.announceEventChange(event._id, 'SEATING');
  return table;
};

const deleteTable = async (event: EventDocument, tableId: string): Promise<void> => {
  const table = await findTable(event, tableId);
  await guestRepository.updateMany({ tableId: table._id }, { tableId: null });
  await seatingTableRepository.deleteById(table._id);
  realtimeGateway.announceEventChange(event._id, 'SEATING');
};

const assertTableHasRoom = async (table: SeatingTableDocument, guest: GuestDocument): Promise<void> => {
  const freeSeats = table.capacity - (await countUsedSeats(table._id, guest._id));
  const neededSeats = countSeats(guest);
  if (neededSeats > freeSeats) {
    throw ruleViolation(`${guest.name} needs ${neededSeats} seats, but ${table.name} has ${Math.max(0, freeSeats)} left.`);
  }
};

/** A null tableId takes the guest off their table. */
const assignSeat = async (event: EventDocument, guestId: string, tableId: string | null) => {
  const guest = await guestRepository.findOne({ _id: guestId, eventId: event._id } as never);
  if (!guest) throw notFound('Guest');
  if (tableId) {
    if (guest.rsvpStatus === 'DECLINED') throw conflict(`${guest.name} is not coming, so they do not need a seat.`);
    await assertTableHasRoom(await findTable(event, tableId), guest);
  }
  await guest.set({ tableId }).save();
  realtimeGateway.announceEventChange(event._id, 'SEATING');
  return guest;
};

/** After an RSVP or edit changes the party size, the guest may no longer fit at their table. */
const releaseSeatIfOverfull = async (guest: GuestDocument): Promise<void> => {
  if (!guest.tableId) return;
  const table = await seatingTableRepository.findById(guest.tableId);
  const usedByOthers = await countUsedSeats(guest.tableId, guest._id);
  const stillFits = table && guest.rsvpStatus !== 'DECLINED' && usedByOthers + countSeats(guest) <= table.capacity;
  if (!stillFits) await guest.set({ tableId: null }).save();
};

export const seatingService = { listTables, addTable, updateTable, deleteTable, assignSeat, releaseSeatIfOverfull };
