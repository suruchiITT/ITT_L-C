import type { EventType } from '../../constants';
import { conflict, notFound } from '../../shared/errors/appError';
import { addDays, laterOf, startOfDay } from '../../shared/utils/dateUtils';
import { roundMoney } from '../../shared/utils/moneyUtils';
import { budgetItemRepository } from '../budget/budget.repository';
import { taskRepository } from '../task/task.repository';
import { defaultEventTemplates } from './defaultTemplates';
import type { EventDocument } from './event.model';
import { eventTemplateRepository, subEventRepository } from './event.repository';
import type { EventTemplateInput } from './event.validation';
import type { EventTemplateDocument } from './eventTemplate.model';

const listTemplates = () => eventTemplateRepository.findMany({}, { sort: { type: 1, name: 1 } });

/** Prefers an exact match, then any template of the same type, then the general social one. */
const findBestTemplate = async (type: EventType, subType?: string): Promise<EventTemplateDocument | undefined> => {
  const templates = await listTemplates();
  const sameType = templates.filter((template) => template.type === type);
  return (
    sameType.find((template) => template.subType === subType) ??
    sameType[0] ??
    templates.find((template) => template.type === 'SOCIAL')
  );
};

const createChecklistTasks = async (event: EventDocument, template: EventTemplateDocument): Promise<void> => {
  const today = startOfDay(new Date());
  const tasks = template.checklist.map(({ title, priority, daysBefore }) => ({
    eventId: event._id,
    title,
    priority,
    // An event planned at short notice must not start with overdue tasks.
    dueDate: laterOf(addDays(event.startDate, -daysBefore), today),
  }));
  await taskRepository.createMany(tasks);
};

const createBudgetItems = async (event: EventDocument, template: EventTemplateDocument): Promise<void> => {
  if (event.totalBudget <= 0) return;
  const items = template.budgetSplits.map(({ category, percentage }) => ({
    eventId: event._id,
    category,
    allocated: roundMoney((event.totalBudget * percentage) / 100),
  }));
  await budgetItemRepository.createMany(items);
};

const createSubEvents = async (event: EventDocument, template: EventTemplateDocument): Promise<void> => {
  const subEvents = template.subEvents.map(({ title, dayOffset, startTime, endTime }) => {
    const plannedDate = addDays(event.startDate, dayOffset);
    const date = plannedDate > event.endDate ? event.endDate : plannedDate;
    return { eventId: event._id, title, date, startTime, endTime, venue: event.venue };
  });
  await subEventRepository.createMany(subEvents);
};

/** Gives a new event its checklist, budget split and, if wanted, its usual ceremonies. */
const applyTemplate = async (event: EventDocument, includeSubEvents: boolean): Promise<void> => {
  const template = await findBestTemplate(event.type, event.subType);
  if (!template) return;
  await Promise.all([
    createChecklistTasks(event, template),
    createBudgetItems(event, template),
    includeSubEvents ? createSubEvents(event, template) : undefined,
  ]);
};

const createTemplate = async (input: EventTemplateInput) => {
  if (await eventTemplateRepository.exists({ name: input.name })) {
    throw conflict('A template with this name already exists.');
  }
  return eventTemplateRepository.create(input);
};

const updateTemplate = async (templateId: string, input: EventTemplateInput) => {
  const template = await eventTemplateRepository.updateById(templateId, input);
  if (!template) throw notFound('Event template');
  return template;
};

const deleteTemplate = (templateId: string) => eventTemplateRepository.deleteById(templateId);

/** Runs at startup, so checklists work on a brand-new database. */
const ensureDefaultTemplates = async (): Promise<void> => {
  if ((await eventTemplateRepository.count()) > 0) return;
  await eventTemplateRepository.createMany(defaultEventTemplates);
};

export const eventTemplateService = {
  listTemplates,
  findBestTemplate,
  applyTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  ensureDefaultTemplates,
};
