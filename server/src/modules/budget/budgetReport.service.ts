import PDFDocument from 'pdfkit';
import { formatDate } from '../../shared/utils/dateUtils';
import { formatRupees } from '../../shared/utils/moneyUtils';
import { humanizeCode, toCsv } from '../../shared/utils/textUtils';
import type { EventDocument } from '../event/event.model';
import { budgetService } from './budget.service';
import type { ExpenseDocument } from './expense.model';
import { expenseService } from './expense.service';

interface ReportData {
  event: EventDocument;
  summary: Awaited<ReturnType<typeof budgetService.getSummary>>;
  expenses: ExpenseDocument[];
}

type Pdf = InstanceType<typeof PDFDocument>;

const loadReportData = async (event: EventDocument): Promise<ReportData> => {
  const [summary, expenses] = await Promise.all([budgetService.getSummary(event), expenseService.listExpenses(event)]);
  return { event, summary, expenses };
};

const categoryRows = ({ summary }: ReportData): (string | number)[][] =>
  summary.categories.map(({ category, allocated, spent, variance }) => [humanizeCode(category), allocated, spent, variance]);

const expenseRows = ({ expenses }: ReportData): (string | number)[][] =>
  expenses.map(({ date, title, category, paymentMethod, amount }) => [
    formatDate(date), title, humanizeCode(category), humanizeCode(paymentMethod), amount,
  ]);

const buildCsv = (data: ReportData): string =>
  toCsv([
    ['Budget report', data.event.title],
    ['Total budget', data.summary.totalBudget],
    ['Total spent', data.summary.totalSpent],
    ['Remaining', data.summary.remaining],
    [],
    ['Category', 'Allocated', 'Spent', 'Variance'],
    ...categoryRows(data),
    [],
    ['Date', 'Expense', 'Category', 'Paid by', 'Amount'],
    ...expenseRows(data),
  ]);

const toText = (cell: string | number): string => (typeof cell === 'number' ? formatRupees(cell) : cell);

const drawTable = (pdf: Pdf, title: string, headings: string[], rows: (string | number)[][]): void => {
  pdf.moveDown().fontSize(14).text(title).moveDown(0.5).fontSize(9);
  if (rows.length === 0) {
    pdf.text('Nothing recorded yet.');
    return;
  }
  pdf.table({ data: [headings, ...rows.map((row) => row.map(toText))] });
};

const buildPdf = (data: ReportData): Pdf => {
  const { event, summary } = data;
  const pdf = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `${event.title} budget` } });
  pdf.fontSize(20).text(event.title);
  pdf.fontSize(10).text(`Budget report, ${formatDate(new Date())}`).moveDown();
  pdf.text(`Total budget: ${formatRupees(summary.totalBudget)}`);
  pdf.text(`Spent: ${formatRupees(summary.totalSpent)} (${summary.utilizationPercentage}%)`);
  pdf.text(`Remaining: ${formatRupees(summary.remaining)}`);
  drawTable(pdf, 'Categories', ['Category', 'Allocated', 'Spent', 'Variance'], categoryRows(data));
  drawTable(pdf, 'Expenses', ['Date', 'Expense', 'Category', 'Paid by', 'Amount'], expenseRows(data));
  pdf.end();
  return pdf;
};

export const budgetReportService = {
  exportCsv: async (event: EventDocument) => buildCsv(await loadReportData(event)),
  exportPdf: async (event: EventDocument) => buildPdf(await loadReportData(event)),
};
