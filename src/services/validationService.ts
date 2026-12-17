import { HttpError } from '../shared/http.ts';

/** Service transverse : validation des entrées, utilisé par les controllers. */
export function identifier(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(value)) throw new HttpError(400, 'INVALID_ID');
  return value;
}
