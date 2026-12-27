import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary';
import { env } from '../../config/env';

export interface FileToStore {
  buffer: Buffer;
  extension: string;
}

export interface StorageService {
  /** Saves the file and returns the URL that opens it. */
  save(file: FileToStore): Promise<string>;
}

export const uploadDirectory = path.resolve(process.cwd(), 'uploads');

class LocalStorageService implements StorageService {
  async save({ buffer, extension }: FileToStore): Promise<string> {
    // The name is always generated, so an uploaded file name can never reach the disk path.
    const fileName = `${randomUUID()}.${extension}`;
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(path.join(uploadDirectory, fileName), buffer);
    return `/uploads/${fileName}`;
  }
}

class CloudinaryStorageService implements StorageService {
  constructor() {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    });
  }

  async save({ buffer }: FileToStore): Promise<string> {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: 'eventcraft', resource_type: 'auto' },
        (error, response) => (response ? resolve(response) : reject(error)),
      );
      uploadStream.end(buffer);
    });
    return result.secure_url;
  }
}

export const storageService: StorageService = env.CLOUDINARY_CLOUD_NAME
  ? new CloudinaryStorageService()
  : new LocalStorageService();
