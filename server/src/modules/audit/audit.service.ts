import type { QueryFilter, Types } from 'mongoose';
import { logger } from '../../config/logger';
import { realtimeGateway } from '../../shared/realtime/realtimeGateway';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { type PageRequest, toFindOptions, toPageResult } from '../../shared/utils/pagination';
import { AuditLogModel, type AuditLogRecord } from './auditLog.model';

const auditLogRepository = new BaseRepository<AuditLogRecord>(AuditLogModel);

interface AuditEntry {
  action: string;
  resource: string;
  resourceId?: Types.ObjectId | null;
  eventId?: Types.ObjectId | null;
  details: string;
}

/** Saves who did what. A logging problem must never undo the user's action, so it is only reported. */
const record = async (actor: AuthPrincipal, entry: AuditEntry): Promise<void> => {
  try {
    await auditLogRepository.create({ ...entry, userId: actor.id as never, userName: actor.name });
    if (entry.eventId) realtimeGateway.announceEventChange(entry.eventId, 'ACTIVITY');
  } catch (error) {
    logger.error({ error, action: entry.action }, 'Could not save audit log');
  }
};

const listEventActivity = (eventIds: unknown[], limit = 30) =>
  auditLogRepository.findMany({ eventId: { $in: eventIds } } as QueryFilter<AuditLogRecord>, { limit });

const listAuditLogs = async ({ resource, ...page }: PageRequest & { resource?: string }) => {
  const filter = resource ? { resource } : {};
  const [items, totalItems] = await Promise.all([
    auditLogRepository.findMany(filter, toFindOptions(page)),
    auditLogRepository.count(filter),
  ]);
  return toPageResult(items, totalItems, page);
};

const deleteEventActivity = (eventId: unknown) => auditLogRepository.deleteMany({ eventId } as never);

export const auditService = { record, listEventActivity, listAuditLogs, deleteEventActivity };
