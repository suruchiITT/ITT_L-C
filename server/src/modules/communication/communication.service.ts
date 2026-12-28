import { notFound } from '../../shared/errors/appError';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { loadBooking } from '../booking/bookingAccess';
import { collaboratorService } from '../event/collaborator.service';
import type { EventDocument } from '../event/event.model';
import { conversationRepository, messageRepository } from './communication.repository';
import type { CreateConversationInput, SendMessageInput } from './communication.validation';
import type { ConversationDocument } from './conversation.model';

const messagesPerPage = 40;
const conversationRelations = [
  { path: 'participants', select: 'name avatarUrl role' },
  { path: 'event', select: 'title' },
];

const toView = (conversation: ConversationDocument, userId: string) => {
  const { unreadCounts: _unreadCounts, ...details } = conversation.toJSON();
  return { ...details, unreadCount: conversation.unreadCounts.get(userId) ?? 0 };
};

const loadView = async (conversationId: unknown, userId: string) => {
  const conversation = await conversationRepository.findById(conversationId, conversationRelations);
  if (!conversation) throw notFound('Conversation');
  return toView(conversation, userId);
};

/** Two people have one direct chat per event, so opening it again continues the old one. */
const openDirectConversation = async (eventId: EventDocument['_id'], actor: AuthPrincipal, otherUserId: string) => {
  const participantIds = [actor.id, otherUserId];
  const existing = await conversationRepository.findOne({
    eventId, type: 'DIRECT', participantIds: { $all: participantIds },
  } as never);
  const conversation = existing ?? (await conversationRepository.create({ eventId, type: 'DIRECT', participantIds } as never));
  return loadView(conversation._id, actor.id);
};

const createConversation = async (event: EventDocument, actor: AuthPrincipal, input: CreateConversationInput) => {
  const otherIds = [...new Set(input.participantIds)].filter((userId) => userId !== actor.id);
  await collaboratorService.assertMembers(event, otherIds);
  if (input.type === 'DIRECT') return openDirectConversation(event._id, actor, otherIds[0]);

  const participantIds = [actor.id, ...otherIds];
  const conversation = await conversationRepository.create({
    eventId: event._id, type: 'GROUP', title: input.title, participantIds,
  } as never);
  realtimeGateway.sendToUsers(otherIds, 'conversation:changed', { conversationId: conversation.id });
  return loadView(conversation._id, actor.id);
};

/** Opens the chat between the vendor and the planner who asked for the booking. */
const openBookingConversation = async (bookingId: string, actor: AuthPrincipal) => {
  const { booking, event, vendor, side } = await loadBooking(bookingId, actor);
  const otherUserId = side === 'VENDOR' ? booking.requestedBy : vendor.userId;
  return openDirectConversation(event._id, actor, String(otherUserId));
};

const listConversations = async (actor: AuthPrincipal, eventId?: unknown) => {
  const filter = { participantIds: actor.id, ...(eventId ? { eventId } : {}) };
  const options = { sort: { lastMessageAt: -1 as const }, populate: conversationRelations };
  const conversations = await conversationRepository.findMany(filter as never, options);
  return conversations.map((conversation) => toView(conversation, actor.id));
};

const findOwnConversation = async (conversationId: string, actor: AuthPrincipal): Promise<ConversationDocument> => {
  const conversation = await conversationRepository.findOne({ _id: conversationId, participantIds: actor.id } as never);
  if (!conversation) throw notFound('Conversation');
  return conversation;
};

const listMessages = async (conversationId: string, actor: AuthPrincipal, before?: Date) => {
  const conversation = await findOwnConversation(conversationId, actor);
  const filter = { conversationId: conversation._id, ...(before && { createdAt: { $lt: before } }) };
  const messages = await messageRepository.findMany(filter, {
    limit: messagesPerPage, populate: { path: 'sender', select: 'name avatarUrl' },
  });
  await conversationRepository.updateById(conversation._id, { [`unreadCounts.${actor.id}`]: 0 });
  return messages.reverse();
};

const updateConversationPreview = (conversation: ConversationDocument, actor: AuthPrincipal, preview: string) => {
  const otherIds = conversation.participantIds.map(String).filter((userId) => userId !== actor.id);
  const unreadIncrements = Object.fromEntries(otherIds.map((userId) => [`unreadCounts.${userId}`, 1]));
  return conversationRepository.updateById(conversation._id, {
    lastMessageText: preview.slice(0, 120), lastMessageAt: new Date(), $inc: unreadIncrements,
  });
};

const sendMessage = async (conversationId: string, actor: AuthPrincipal, input: SendMessageInput) => {
  const conversation = await findOwnConversation(conversationId, actor);
  const message = await messageRepository.create({ ...input, conversationId: conversation._id, senderId: actor.id as never });
  await updateConversationPreview(conversation, actor, input.content || `Sent ${input.attachments.length} file(s)`);
  await message.populate({ path: 'sender', select: 'name avatarUrl' });
  realtimeGateway.sendToUsers(conversation.participantIds, 'message:new', message.toJSON());
  return message;
};

export const communicationService = {
  createConversation, openBookingConversation, listConversations, listMessages, sendMessage,
};
