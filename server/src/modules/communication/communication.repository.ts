import { BaseRepository } from '../../shared/repositories/baseRepository';
import { ConversationModel, type ConversationRecord } from './conversation.model';
import { MessageModel, type MessageRecord } from './message.model';

export const conversationRepository = new BaseRepository<ConversationRecord>(ConversationModel);
export const messageRepository = new BaseRepository<MessageRecord>(MessageModel);
