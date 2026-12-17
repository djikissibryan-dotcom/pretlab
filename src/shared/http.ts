import type { IncomingMessage, ServerResponse } from 'node:http';

export class HttpError extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}

/** Un controller traite une requête et renvoie true s'il l'a prise en charge. */
export interface Controller {
  handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean>;
}

export function send(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

export async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) throw new HttpError(413, 'BODY_TOO_LARGE');
    chunks.push(Buffer.from(chunk));
  }
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'INVALID_JSON');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'INVALID_BODY');
  return value as Record<string, unknown>;
}

export function failure(res: ServerResponse, e: unknown): void {
  send(res, e instanceof HttpError ? e.status : 500, { error: e instanceof HttpError ? e.message : 'INTERNAL_ERROR' });
}
