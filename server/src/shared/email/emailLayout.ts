import { escapeHtml } from '../utils/textUtils';

export interface EmailContent {
  heading: string;
  paragraphs: string[];
  action?: { label: string; url: string };
  accentColor?: string;
}

const renderAction = ({ action, accentColor = '#a8124f' }: EmailContent): string =>
  action
    ? `<p style="margin:28px 0"><a href="${escapeHtml(action.url)}" style="background:${accentColor};color:#fff;padding:12px 22px;text-decoration:none;border-radius:6px">${escapeHtml(action.label)}</a></p>`
    : '';

/** One plain layout for every email. All text is escaped here, in one place. */
export const renderEmail = (content: EmailContent): string => {
  const paragraphs = content.paragraphs
    .map((paragraph) => `<p style="line-height:1.6">${escapeHtml(paragraph).replaceAll('\n', '<br>')}</p>`)
    .join('');
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#2a1526">
    <h1 style="font-size:24px;color:${content.accentColor ?? '#a8124f'}">${escapeHtml(content.heading)}</h1>
    ${paragraphs}${renderAction(content)}
  </div>`;
};
