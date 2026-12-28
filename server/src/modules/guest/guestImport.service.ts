import { Readable } from 'node:stream';
import ExcelJS from 'exceljs';
import { badRequest } from '../../shared/errors/appError';
import { sanitizeValue } from '../../shared/middlewares/sanitizeInput';
import type { AuthPrincipal } from '../../shared/types/authPrincipal';
import { createRandomToken } from '../../shared/utils/tokenUtils';
import type { EventDocument } from '../event/event.model';
import { guestRepository } from './guest.repository';
import { guestService } from './guest.service';
import { type GuestInput, guestSchema } from './guest.validation';

const maximumRows = 2000;
const isExcelFile = (buffer: Buffer): boolean => buffer.subarray(0, 2).toString() === 'PK';

/** Column headings are matched without caring about spaces or capitals, so "Plus Ones" works. */
const toFieldName = (heading: string): string => {
  const compactHeading = heading.toLowerCase().replace(/[^a-z]/g, '');
  return compactHeading === 'plusones' ? 'plusOnes' : compactHeading;
};

const openWorksheet = async (file: Express.Multer.File): Promise<ExcelJS.Worksheet> => {
  const workbook = new ExcelJS.Workbook();
  try {
    if (isExcelFile(file.buffer)) await workbook.xlsx.load(file.buffer as never);
    // Keep every CSV cell as text; otherwise "+91..." phone numbers would lose the plus sign.
    else await workbook.csv.read(Readable.from(file.buffer), { map: (value: string) => value });
  } catch {
    throw badRequest('This file could not be read. Upload a CSV or Excel (.xlsx) file.');
  }
  const worksheet = workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 2) throw badRequest('The file has no guest rows.');
  if (worksheet.rowCount > maximumRows + 1) throw badRequest(`Import up to ${maximumRows} guests at a time.`);
  return worksheet;
};

interface SheetRow {
  rowNumber: number;
  values: Record<string, unknown>;
}

const readRows = (worksheet: ExcelJS.Worksheet): SheetRow[] => {
  const fieldNames: string[] = [];
  const rows: SheetRow[] = [];
  worksheet.eachRow((row, rowNumber) => {
    const values: Record<string, unknown> = {};
    row.eachCell((cell, columnNumber) => {
      if (rowNumber === 1) fieldNames[columnNumber] = toFieldName(cell.text);
      else if (fieldNames[columnNumber]) values[fieldNames[columnNumber]] = cell.text.trim();
    });
    if (rowNumber > 1 && Object.values(values).some(Boolean)) rows.push({ rowNumber, values });
  });
  if (!fieldNames.includes('name')) throw badRequest('The first row must contain a "name" column.');
  return rows;
};

interface ImportResult {
  validGuests: GuestInput[];
  skippedRows: { rowNumber: number; reason: string }[];
}

/** Good rows are kept and bad ones are reported, so one typo does not block a whole list. */
const checkRows = (rows: SheetRow[], usedEmails: Set<string>): ImportResult => {
  const result: ImportResult = { validGuests: [], skippedRows: [] };
  rows.forEach(({ rowNumber, values }) => {
    const parsed = guestSchema.safeParse(sanitizeValue(values));
    if (!parsed.success) {
      const reason = parsed.error.issues.map(({ path, message }) => `${path.join('.')}: ${message}`).join(', ');
      result.skippedRows.push({ rowNumber, reason });
    } else if (parsed.data.email && usedEmails.has(parsed.data.email)) {
      result.skippedRows.push({ rowNumber, reason: `${parsed.data.email} is already on the guest list` });
    } else {
      if (parsed.data.email) usedEmails.add(parsed.data.email);
      result.validGuests.push(parsed.data);
    }
  });
  return result;
};

export const importGuests = async (event: EventDocument, actor: AuthPrincipal, file: Express.Multer.File) => {
  const rows = readRows(await openWorksheet(file));
  const currentGuests = await guestRepository.findMany({ eventId: event._id });
  const usedEmails = new Set(currentGuests.flatMap(({ email }) => email ?? []));
  const { validGuests, skippedRows } = checkRows(rows, usedEmails);
  await guestRepository.createMany(
    validGuests.map((guest) => ({ ...guest, eventId: event._id, invitationToken: createRandomToken() })),
  );
  await guestService.recordChange(event, actor, 'GUESTS_IMPORTED', `imported ${validGuests.length} guests`);
  return { importedCount: validGuests.length, skippedRows };
};
