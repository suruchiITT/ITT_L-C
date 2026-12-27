import type { Types } from 'mongoose';
import { auditService } from '../audit/audit.service';
import { bookingRepository } from '../booking/booking.repository';
import { budgetItemRepository, expenseRepository } from '../budget/budget.repository';
import { conversationRepository, messageRepository } from '../communication/communication.repository';
import { broadcastRepository, guestRepository, seatingTableRepository } from '../guest/guest.repository';
import { taskRepository } from '../task/task.repository';
import { eventRepository, subEventRepository } from './event.repository';

const deleteConversations = async (eventId: Types.ObjectId): Promise<void> => {
  const conversations = await conversationRepository.findMany({ eventId });
  await messageRepository.deleteMany({ conversationId: { $in: conversations.map(({ _id }) => _id) } });
  await conversationRepository.deleteMany({ eventId });
};

/** Removes everything that belongs to an event. Reviews stay, because they describe the vendor. */
export const deleteEventRecords = async (eventId: Types.ObjectId): Promise<void> => {
  await Promise.all([
    subEventRepository.deleteMany({ eventId }),
    taskRepository.deleteMany({ eventId }),
    guestRepository.deleteMany({ eventId }),
    seatingTableRepository.deleteMany({ eventId }),
    broadcastRepository.deleteMany({ eventId }),
    budgetItemRepository.deleteMany({ eventId }),
    expenseRepository.deleteMany({ eventId }),
    bookingRepository.deleteMany({ eventId }),
    deleteConversations(eventId),
    auditService.deleteEventActivity(eventId),
  ]);
  // The event goes last: if a step above fails, it is still there to delete again.
  await eventRepository.deleteById(eventId);
};
