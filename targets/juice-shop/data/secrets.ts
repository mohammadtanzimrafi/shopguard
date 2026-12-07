import { SECRET_USER_FIELDS } from '../schemas';

/** The claims of a Juice Shop login token; `data` is the user record the server signed. */
export interface TokenPayload {
  data: Record<string, unknown>;
}

/** Decodes a JWT payload without verifying it: tests only inspect what the token discloses. */
export function tokenPayload(token: string | null): TokenPayload {
  const payload = token?.split('.')[1];
  if (!payload) throw new Error('Not a JWT: expected header.payload.signature');
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as TokenPayload;
}

/** Secret user fields that carry a value. Empty strings (the app's "not set") are not a leak. */
export function leakedSecrets(record: Record<string, unknown> | undefined): string[] {
  return SECRET_USER_FIELDS.filter((field) => {
    const value = record?.[field];
    return value !== undefined && value !== null && value !== '';
  });
}
