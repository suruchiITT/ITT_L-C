import type { Request, RequestHandler } from 'express';
import multer from 'multer';
import { badRequest } from '../errors/appError';

const megabyte = 1024 * 1024;

export type UploadKind = 'MEDIA' | 'SPREADSHEET';

const startsWith = (buffer: Buffer, signature: number[]): boolean =>
  signature.every((byte, index) => buffer[index] === byte);

// The browser-supplied type can be faked, so the first bytes of the file decide.
const mediaTypes = [
  { mimeType: 'image/jpeg', extension: 'jpg', signature: [0xff, 0xd8, 0xff] },
  { mimeType: 'image/png', extension: 'png', signature: [0x89, 0x50, 0x4e, 0x47] },
  { mimeType: 'image/webp', extension: 'webp', signature: [0x52, 0x49, 0x46, 0x46] },
  { mimeType: 'application/pdf', extension: 'pdf', signature: [0x25, 0x50, 0x44, 0x46] },
];

export const detectMediaType = (buffer: Buffer) =>
  mediaTypes.find(({ signature }) => startsWith(buffer, signature));

const uploaders: Record<UploadKind, multer.Multer> = {
  MEDIA: multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * megabyte, files: 1 } }),
  SPREADSHEET: multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * megabyte, files: 1 } }),
};

export const receiveFile = (kind: UploadKind): RequestHandler => uploaders[kind].single('file');

export const getUploadedFile = (request: Request): Express.Multer.File => {
  if (!request.file) throw badRequest('Attach a file in the "file" field.');
  return request.file;
};
