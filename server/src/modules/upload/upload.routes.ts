import type { Request, Response } from 'express';
import { badRequest } from '../../shared/errors/appError';
import { createModuleRouter } from '../../shared/http/routeRegistry';
import { detectMediaType, getUploadedFile } from '../../shared/middlewares/uploadFile';
import { storageService } from '../../shared/storage/storageService';

const uploadFile = async (request: Request, response: Response) => {
  const file = getUploadedFile(request);
  const mediaType = detectMediaType(file.buffer);
  if (!mediaType) throw badRequest('Upload a JPG, PNG, WebP or PDF file.');
  const url = await storageService.save({ buffer: file.buffer, extension: mediaType.extension });
  response.status(201).json({ url, name: file.originalname });
};

export const uploadRouter = createModuleRouter('Uploads', [
  { method: 'post', path: '/uploads', summary: 'Upload an image or PDF and get its link', access: ['PLANNER', 'VENDOR', 'SUPER_ADMIN'], upload: 'MEDIA', handler: uploadFile },
]);
