import { z } from 'zod';
import { CONVERSATION_TYPES } from '../../constants';
import { fileUrl, objectIdText, optionalText, requiredText } from '../../shared/utils/validationShapes';

export const createConversationSchema = z
  .object({
    type: z.enum(CONVERSATION_TYPES).default('DIRECT'),
    title: optionalText(100),
    participantIds: z.array(objectIdText).min(1, 'Choose at least one person').max(50),
  })
  .refine(({ type, participantIds }) => type === 'GROUP' || participantIds.length === 1, {
    message: 'A direct chat is with one person',
    path: ['participantIds'],
  })
  .refine(({ type, title }) => type === 'DIRECT' || Boolean(title), { message: 'Give the group a name', path: ['title'] });

export const sendMessageSchema = z
  .object({
    content: z.string().trim().max(5000).default(''),
    attachments: z.array(z.object({ name: requiredText(200), url: fileUrl })).max(5).default([]),
  })
  .refine(({ content, attachments }) => content.length > 0 || attachments.length > 0, {
    message: 'Write a message or attach a file',
    path: ['content'],
  });

/** Older messages are loaded by passing the date of the oldest one already shown. */
export const listMessagesSchema = z.object({ before: z.coerce.date().optional() });

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
