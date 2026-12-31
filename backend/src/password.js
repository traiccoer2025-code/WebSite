import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
export const hash = (pw, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(pw, salt, 64).toString('hex');
export const matches = (pw, stored) => timingSafeEqual(Buffer.from(hash(pw, stored.split(':')[0])), Buffer.from(stored));
export const sha = t => createHash('sha256').update(t).digest('hex');
export const random = n => randomBytes(n).toString('base64url');
