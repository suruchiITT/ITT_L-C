import type { QueryFilter } from 'mongoose';
import { BaseRepository } from '../../shared/repositories/baseRepository';
import { type EventDocument, EventModel, type EventRecord } from './event.model';
import { EventTemplateModel, type EventTemplateRecord } from './eventTemplate.model';
import { SubEventModel, type SubEventRecord } from './subEvent.model';

class EventRepository extends BaseRepository<EventRecord> {
  /** Events the user owns or was invited to. */
  memberFilter(userId: string): QueryFilter<EventRecord> {
    return { $or: [{ ownerId: userId }, { 'collaborators.userId': userId }] } as QueryFilter<EventRecord>;
  }

  async findForMember(userId: string, filter: QueryFilter<EventRecord> = {}): Promise<EventDocument[]> {
    return this.findMany({ $and: [this.memberFilter(userId), filter] }, { sort: { startDate: 1 } });
  }
}

export const eventRepository = new EventRepository(EventModel);
export const subEventRepository = new BaseRepository<SubEventRecord>(SubEventModel);
export const eventTemplateRepository = new BaseRepository<EventTemplateRecord>(EventTemplateModel);
