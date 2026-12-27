import { createHash, randomBytes, randomInt } from 'node:crypto';

export const createRandomToken = (byteCount = 32): string => randomBytes(byteCount).toString('base64url');

export const createOneTimeCode = (): string => String(randomInt(0, 1_000_000)).padStart(6, '0');

/** Only hashes of tokens are stored, so a leaked database cannot be used to log in. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');
