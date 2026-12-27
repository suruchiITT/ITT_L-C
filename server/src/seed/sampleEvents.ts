import { bookingService } from '../modules/booking/booking.service';
import { payMilestone } from '../modules/booking/milestonePayment.service';
import { budgetService } from '../modules/budget/budget.service';
import { expenseService } from '../modules/budget/expense.service';
import { communicationService } from '../modules/communication/communication.service';
import { collaboratorService } from '../modules/event/collaborator.service';
import type { EventDocument } from '../modules/event/event.model';
import { eventRepository } from '../modules/event/event.repository';
import { eventService } from '../modules/event/event.service';
import { createEventSchema } from '../modules/event/event.validation';
import { subEventService } from '../modules/event/subEvent.service';
import { guestService } from '../modules/guest/guest.service';
import { guestSchema, rsvpSchema } from '../modules/guest/guest.validation';
import { rsvpService } from '../modules/guest/rsvp.service';
import { seatingService } from '../modules/guest/seating.service';
import { reviewService } from '../modules/review/review.service';
import { taskRepository } from '../modules/task/task.repository';
import type { AuthPrincipal } from '../shared/types/authPrincipal';
import { addDays, startOfDay } from '../shared/utils/dateUtils';
import type { SeededVendor } from './sampleAccounts';
import { sampleContractUrl } from './sampleContract';
import { sampleGuests, sampleReviews, sampleTables } from './sampleData';

type Vendors = Map<string, SeededVendor>;

const today = startOfDay(new Date());

const createSampleEvent = async (planner: AuthPrincipal, details: object): Promise<EventDocument> => {
  const { id } = await eventService.createEvent(planner, createEventSchema.parse(details)) as unknown as { id: string };
  return (await eventRepository.findById(id)) as EventDocument;
};

const findVendor = (vendors: Vendors, key: string): SeededVendor => {
  const vendor = vendors.get(key);
  if (!vendor) throw new Error(`Unknown sample vendor "${key}"`);
  return vendor;
};

const requestVendor = async (event: EventDocument, planner: AuthPrincipal, vendorId: string, message: string) => {
  const booking = await bookingService.requestBooking(event, planner, { vendorId, requestedDate: event.startDate, message });
  return booking.id as string;
};

/** Request, quote and confirmation in one go. */
const bookVendor = async (event: EventDocument, planner: AuthPrincipal, { vendorId, owner }: SeededVendor, price: number) => {
  const bookingId = await requestVendor(event, planner, vendorId, 'We would love to work with you.');
  await bookingService.sendQuote(bookingId, owner, { amount: price, note: 'Includes travel and setup.' });
  return bookingService.confirmBooking(bookingId, planner, {});
};

const addBookings = async (event: EventDocument, planner: AuthPrincipal, vendors: Vendors): Promise<void> => {
  const venue = await bookVendor(event, planner, findVendor(vendors, 'venue'), 500_000);
  await bookingService.attachContract(venue.id, planner, sampleContractUrl);
  await payMilestone(venue.id, String(venue.milestones[0]._id), planner, { paymentMethod: 'BANK_TRANSFER', reference: 'NEFT-20451' });
  await bookVendor(event, planner, findVendor(vendors, 'caterer'), 560_000);

  const photographer = findVendor(vendors, 'photographer');
  const photographyId = await requestVendor(event, planner, photographer.vendorId, 'Do you cover all five ceremonies?');
  await bookingService.sendQuote(photographyId, photographer.owner, { amount: 190_000, note: 'Two photographers, all ceremonies.' });

  const decorator = findVendor(vendors, 'decorator');
  const decorationId = await requestVendor(event, planner, decorator.vendorId, 'We want marigold and white flowers.');
  await bookingService.sendQuote(decorationId, decorator.owner, { amount: 340_000 });
  await bookingService.sendCounterOffer(decorationId, planner, { amount: 300_000, note: 'Can we skip the entrance arch?' });
  await requestVendor(event, planner, findVendor(vendors, 'mehendi').vendorId, 'Bride and about 50 guests.');
};

const addExpenses = async (event: EventDocument, planner: AuthPrincipal): Promise<void> => {
  const spent = [
    { title: 'Bridal lehenga advance', amount: 85_000, category: 'ATTIRE', paymentMethod: 'CARD', daysAgo: 12 },
    { title: 'Invitation cards', amount: 32_000, category: 'INVITATION_DESIGN', paymentMethod: 'UPI', daysAgo: 8 },
    { title: 'Welcome hampers', amount: 24_500, category: 'MISCELLANEOUS', paymentMethod: 'UPI', daysAgo: 3 },
  ] as const;
  for (const { daysAgo, ...expense } of spent) {
    await expenseService.logExpense(event, planner, { ...expense, date: addDays(today, -daysAgo), allowDuplicate: false });
  }
};

const addGuests = async (event: EventDocument, planner: AuthPrincipal): Promise<void> => {
  const tables = await Promise.all(sampleTables.map((table) => seatingService.addTable(event, table)));
  const tableByGroup = new Map([['BRIDE Family', tables[0]], ['GROOM Family', tables[1]], ['BRIDE College friends', tables[2]]]);
  for (const [name, side, group, plusOnes, status, mealPreference, dietaryNotes] of sampleGuests) {
    const email = `${name.toLowerCase().replace(' ', '.')}@guests.eventcraft.local`;
    const guest = await guestService.addGuest(event, planner, guestSchema.parse({ name, email, side, group, plusOnes, priority: group === 'Family' ? 'HIGH' : 'MEDIUM' }));
    if (status === 'PENDING') continue;
    const answer = rsvpSchema.parse({ status, mealPreference, dietaryNotes, plusOnes: Math.min(plusOnes, 1) });
    await rsvpService.submitRsvp(event.id, guest.id, planner, answer);
    const table = tableByGroup.get(`${side} ${group}`);
    if (table && status === 'ATTENDING') await seatingService.assignSeat(event, guest.id, table.id);
  }
};

/** The checklist starts empty, so mark early tasks as done to show some progress. */
const progressTasks = async (event: EventDocument, coPlanner: AuthPrincipal): Promise<void> => {
  const tasks = await taskRepository.findMany({ eventId: event._id }, { sort: { dueDate: 1, createdAt: 1 } });
  await Promise.all(tasks.slice(0, 5).map((task, index) => task.set({ status: 'DONE', completedAt: addDays(today, -7 * (5 - index)) }).save()));
  await Promise.all(tasks.slice(5, 7).map((task) => task.set({ status: 'IN_PROGRESS', assigneeId: coPlanner.id, dueDate: addDays(today, 6) }).save()));
  await tasks[7]?.set({ status: 'BLOCKED', assigneeId: coPlanner.id, dueDate: addDays(today, 9), dependencies: [tasks[5]._id] }).save();
};

const addDayPlan = async (event: EventDocument): Promise<void> => {
  const subEvents = await subEventService.listSubEvents(event);
  const ceremony = subEvents.find(({ title }) => title === 'Wedding ceremony');
  const timeline = [
    ['16:30', 'Decor and lighting check', 'Marigold & Moss'],
    ['18:00', 'Baraat arrives', 'Rohan'],
    ['18:45', 'Varmala', 'Ananya'],
    ['19:30', 'Dinner opens', 'Saffron Table'],
    ['20:15', 'Pheras begin', 'Pandit ji'],
  ];
  for (const [startTime, title, responsiblePerson] of ceremony ? timeline : []) {
    await subEventService.addScheduleItem(event, ceremony!.id, { startTime, title, responsiblePerson, status: 'PENDING' });
  }
};

const addChat = async (event: EventDocument, planner: AuthPrincipal, caterer: SeededVendor): Promise<void> => {
  const chat = await communicationService.createConversation(event, planner, { type: 'DIRECT', participantIds: [caterer.owner.id] });
  const chatId = String((chat as unknown as { id: string }).id);
  await communicationService.sendMessage(chatId, planner, { content: 'Hi! Could we taste the menu next week?', attachments: [] });
  await communicationService.sendMessage(chatId, caterer.owner, { content: 'Of course. Would Saturday at 4 pm suit you?', attachments: [] });
};

export const createWedding = async ([planner, coPlanner]: AuthPrincipal[], vendors: Vendors): Promise<void> => {
  const event = await createSampleEvent(planner, {
    title: 'Priya & Karan Wedding', type: 'WEDDING', subType: 'HINDU', venue: 'Amber Courtyard, Jaipur',
    description: 'Four days of celebration with family and friends in Jaipur.',
    startDate: addDays(today, 48), endDate: addDays(today, 51), rsvpDeadline: addDays(today, 25),
    totalBudget: 2_500_000, guestCountEstimate: 320, includeTemplateSubEvents: true,
  });
  await collaboratorService.saveCollaborator(event, planner, { email: coPlanner.email as string, permission: 'EDIT' });
  await event.set({ emergencyContacts: [{ name: 'Dr. Sen', role: 'Doctor on call', phone: '+919800000108' }] }).save();
  await addBookings(event, planner, vendors);
  await addExpenses(event, planner);
  await addGuests(event, planner);
  await progressTasks(event, coPlanner);
  await addDayPlan(event);
  await addChat(event, planner, findVendor(vendors, 'caterer'));
};

/** A finished event, so vendors have real reviews and earnings. */
export const createPastCelebration = async ([planner]: AuthPrincipal[], vendors: Vendors): Promise<void> => {
  const event = await createSampleEvent(planner, {
    title: 'Mehra Silver Anniversary', type: 'SOCIAL', venue: 'Lakeview Hall, Jaipur',
    startDate: addDays(today, -40), endDate: addDays(today, -40), totalBudget: 1_200_000, guestCountEstimate: 150,
  });
  const allocations = [{ category: 'CATERING', amount: 400_000 }, { category: 'PHOTOGRAPHY', amount: 200_000 }, { category: 'DJ_MUSIC', amount: 100_000 }] as const;
  await budgetService.setBudget(event, planner, { totalBudget: 1_200_000, allocations: [...allocations] });
  for (const { vendorKey, price, rating, comment } of sampleReviews) {
    const booking = await bookVendor(event, planner, findVendor(vendors, vendorKey), price);
    await bookingService.attachContract(booking.id, planner, sampleContractUrl);
    for (const { _id } of booking.milestones) await payMilestone(booking.id, String(_id), planner, { paymentMethod: 'UPI' });
    await bookingService.completeBooking(booking.id, planner);
    await reviewService.addReview(booking.id, planner, { rating, comment });
  }
  await taskRepository.deleteMany({ eventId: event._id } as never);
  await eventRepository.updateById(event._id, { status: 'COMPLETED' });
};

export const createConference = async ([planner]: AuthPrincipal[]): Promise<void> => {
  await createSampleEvent(planner, {
    title: 'Northwind Annual Meet', type: 'CORPORATE', venue: 'Clarks Convention Centre, Jaipur',
    startDate: addDays(today, 95), endDate: addDays(today, 96), totalBudget: 1_800_000, guestCountEstimate: 220,
    includeTemplateSubEvents: true,
  });
};
