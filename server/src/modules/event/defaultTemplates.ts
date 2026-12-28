import type { BudgetCategory, TaskPriority } from '../../constants';
import type { EventTemplateRecord, TemplateBudgetSplit, TemplateChecklistItem, TemplateSubEvent } from './eventTemplate.model';

const subEvent = (title: string, dayOffset: number, startTime: string, endTime: string): TemplateSubEvent => ({
  title,
  dayOffset,
  startTime,
  endTime,
});

const task = (title: string, daysBefore: number, priority: TaskPriority = 'MEDIUM'): TemplateChecklistItem => ({
  title,
  daysBefore,
  priority,
});

const splits = (percentages: Partial<Record<BudgetCategory, number>>): TemplateBudgetSplit[] =>
  Object.entries(percentages).map(([category, percentage]) => ({ category: category as BudgetCategory, percentage }));

const commonWeddingTasks = [
  task('Finalise the guest list', 180, 'HIGH'),
  task('Book the venue', 180, 'URGENT'),
  task('Book the photographer and videographer', 150, 'HIGH'),
  task('Shortlist and book the caterer', 120, 'HIGH'),
  task('Choose the decoration theme', 90),
  task('Order wedding outfits', 90, 'HIGH'),
  task('Send invitations', 60, 'HIGH'),
  task('Arrange guest transport and stay', 45),
  task('Do the makeup trial', 30),
  task('Confirm the final menu', 21, 'HIGH'),
  task('Collect pending RSVPs', 14, 'HIGH'),
  task('Prepare the seating plan', 7, 'HIGH'),
  task('Share the day-of plan with all vendors', 3, 'URGENT'),
];

const commonWeddingSplits = {
  VENUE: 22,
  CATERING: 28,
  DECORATION: 14,
  PHOTOGRAPHY: 8,
  VIDEOGRAPHY: 4,
  ATTIRE: 10,
  MAKEUP: 3,
  DJ_MUSIC: 3,
  TRANSPORT: 3,
  INVITATION_DESIGN: 2,
  MISCELLANEOUS: 3,
};

type DefaultTemplate = Omit<EventTemplateRecord, '_id'>;

export const defaultEventTemplates: DefaultTemplate[] = [
  {
    name: 'Hindu wedding',
    type: 'WEDDING',
    subType: 'HINDU',
    subEvents: [
      subEvent('Mehendi', 0, '16:00', '21:00'),
      subEvent('Haldi', 1, '09:00', '12:00'),
      subEvent('Sangeet', 1, '19:00', '23:30'),
      subEvent('Wedding ceremony', 2, '18:00', '23:00'),
      subEvent('Reception', 3, '19:30', '23:30'),
    ],
    checklist: [
      ...commonWeddingTasks,
      task('Fix the muhurat with the pandit', 170, 'URGENT'),
      task('Book the mehendi artist', 75),
      task('Plan the sangeet performances', 45),
      task('Buy the pooja samagri', 10),
    ],
    budgetSplits: splits({ ...commonWeddingSplits, CATERING: 26, MEHENDI: 1, PANDIT_OFFICIANT: 1 }),
  },
  {
    name: 'Muslim wedding',
    type: 'WEDDING',
    subType: 'MUSLIM',
    subEvents: [
      subEvent('Mehendi', 0, '17:00', '21:00'),
      subEvent('Nikah', 1, '16:00', '19:00'),
      subEvent('Walima', 2, '19:00', '23:00'),
    ],
    checklist: [
      ...commonWeddingTasks,
      task('Confirm the qazi and nikah papers', 90, 'URGENT'),
      task('Plan the walima menu', 40),
    ],
    budgetSplits: splits({ ...commonWeddingSplits, CATERING: 26, MEHENDI: 1, PANDIT_OFFICIANT: 1 }),
  },
  {
    name: 'Christian wedding',
    type: 'WEDDING',
    subType: 'CHRISTIAN',
    subEvents: [
      subEvent('Rehearsal dinner', 0, '19:00', '22:00'),
      subEvent('Church ceremony', 1, '11:00', '13:00'),
      subEvent('Reception', 1, '18:30', '23:30'),
    ],
    checklist: [
      ...commonWeddingTasks,
      task('Book the church and meet the priest', 175, 'URGENT'),
      task('Order the wedding cake', 45),
      task('Choose readings and hymns', 30),
    ],
    budgetSplits: splits({ ...commonWeddingSplits, CATERING: 27, PANDIT_OFFICIANT: 1 }),
  },
  {
    name: 'Civil wedding',
    type: 'WEDDING',
    subType: 'CIVIL',
    subEvents: [subEvent('Registration', 0, '11:00', '12:30'), subEvent('Celebration dinner', 0, '19:00', '23:00')],
    checklist: [
      task('Give notice at the marriage registrar', 45, 'URGENT'),
      task('Confirm three witnesses', 30, 'HIGH'),
      task('Book the dinner venue', 60, 'HIGH'),
      task('Send invitations', 40),
      task('Book the photographer', 40),
      task('Collect identity documents', 14, 'URGENT'),
      task('Confirm the menu', 10),
    ],
    budgetSplits: splits({ VENUE: 30, CATERING: 35, PHOTOGRAPHY: 12, ATTIRE: 13, MISCELLANEOUS: 10 }),
  },
  {
    name: 'Corporate event',
    type: 'CORPORATE',
    subEvents: [
      subEvent('Registration and welcome', 0, '09:00', '10:00'),
      subEvent('Main session', 0, '10:00', '17:00'),
      subEvent('Networking dinner', 0, '19:00', '22:00'),
    ],
    checklist: [
      task('Agree the goal and budget with stakeholders', 90, 'URGENT'),
      task('Book the venue', 75, 'HIGH'),
      task('Confirm speakers', 60, 'HIGH'),
      task('Open registration', 45, 'HIGH'),
      task('Arrange audio-visual equipment', 30),
      task('Confirm catering numbers', 10, 'HIGH'),
      task('Print badges and signage', 5),
      task('Brief the event team', 1, 'URGENT'),
    ],
    budgetSplits: splits({ VENUE: 35, CATERING: 30, DECORATION: 10, PHOTOGRAPHY: 6, TRANSPORT: 7, MISCELLANEOUS: 12 }),
  },
  {
    name: 'Social gathering',
    type: 'SOCIAL',
    subEvents: [subEvent('Main celebration', 0, '18:00', '23:00')],
    checklist: [
      task('Make the guest list', 45, 'HIGH'),
      task('Book the venue', 40, 'HIGH'),
      task('Send invitations', 30, 'HIGH'),
      task('Choose the menu', 20),
      task('Plan decoration and music', 20),
      task('Order the cake', 7),
      task('Confirm all vendors', 3, 'URGENT'),
    ],
    budgetSplits: splits({ VENUE: 30, CATERING: 35, DECORATION: 15, DJ_MUSIC: 8, PHOTOGRAPHY: 7, MISCELLANEOUS: 5 }),
  },
];
