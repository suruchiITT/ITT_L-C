import type { InvitationDesign } from '../event/event.model';

export const invitationTemplateKeys = ['ROYAL', 'FESTIVE', 'SIMPLE'] as const;
export type InvitationTemplateKey = (typeof invitationTemplateKeys)[number];

export interface InvitationTemplate extends InvitationDesign {
  templateKey: InvitationTemplateKey;
  name: string;
  accentColor: string;
}

/** Placeholders such as {{guestName}} are filled in for each guest. */
export const invitationTemplates: InvitationTemplate[] = [
  {
    templateKey: 'ROYAL',
    name: 'Royal',
    accentColor: '#a8124f',
    subject: 'You are invited to {{eventTitle}}',
    heading: 'With joy in our hearts, we invite you',
    message:
      'Dear {{guestName}},\n\nTogether with our families, we request the pleasure of your company at {{eventTitle}}.\n\n{{eventDate}}\n{{venue}}\n\nYour presence and blessings will make this day complete.',
  },
  {
    templateKey: 'FESTIVE',
    name: 'Festive',
    accentColor: '#b45309',
    subject: 'Come celebrate {{eventTitle}} with us',
    heading: 'Music, food and all our favourite people',
    message:
      'Hi {{guestName}},\n\nWe are celebrating {{eventTitle}} and it would not be the same without you.\n\nWhen: {{eventDate}}\nWhere: {{venue}}\n\nBring your dancing shoes.',
  },
  {
    templateKey: 'SIMPLE',
    name: 'Simple',
    accentColor: '#0f5c52',
    subject: 'Invitation: {{eventTitle}}',
    heading: 'You are invited',
    message:
      'Hello {{guestName}},\n\nYou are invited to {{eventTitle}} on {{eventDate}} at {{venue}}.\n\nPlease let us know if you can come.',
  },
];

export const findInvitationTemplate = (templateKey?: string): InvitationTemplate =>
  invitationTemplates.find((template) => template.templateKey === templateKey) ?? invitationTemplates[0];
