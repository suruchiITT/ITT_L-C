/** Makes user text safe to use inside a regular expression search. */
export const escapeRegex = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const escapeHtml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Turns an email we built with escapeHtml back into readable text. */
export const htmlToPlainText = (html: string): string =>
  html
    .replace(/<br>|<\/(p|h1)>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&amp;', '&')
    .replace(/\s*\n\s*/g, '\n')
    .trim();

export const humanizeCode = (code: string): string => {
  const words = code.toLowerCase().replaceAll('_', ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Replaces {{tokenName}} placeholders; unknown tokens are left visible to the author. */
export const fillTokens = (template: string, values: Record<string, string>): string =>
  template.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, tokenName: string) => values[tokenName] ?? placeholder);

const toCsvCell = (value: unknown): string => {
  const text = String(value ?? '');
  // A leading =, +, - or @ would run as a formula when the file is opened in Excel.
  const safeText = typeof value === 'string' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safeText) ? `"${safeText.replaceAll('"', '""')}"` : safeText;
};

export const toCsv = (rows: unknown[][]): string =>
  rows.map((row) => row.map(toCsvCell).join(',')).join('\r\n');
