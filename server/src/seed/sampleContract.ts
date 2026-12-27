import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { finished } from 'node:stream/promises';
import PDFDocument from 'pdfkit';
import { uploadDirectory } from '../shared/storage/storageService';

export const sampleContractUrl = '/uploads/sample-contract.pdf';

/** Gives the contract links of the sample bookings a real file to open. */
export const saveSampleContract = async (): Promise<void> => {
  await mkdir(uploadDirectory, { recursive: true });
  const file = createWriteStream(path.join(uploadDirectory, path.basename(sampleContractUrl)));
  const document = new PDFDocument({ margin: 56 });
  document.pipe(file);
  document.fontSize(20).text('Sample vendor contract').moveDown();
  document.fontSize(11).text('This file belongs to the EventCraft sample data. It is not a real contract.');
  document.end();
  await finished(file);
};
