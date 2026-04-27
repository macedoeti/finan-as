import type { Request } from 'express';

export function getRequestMetadata(request: Request) {
  return {
    requestId: request.requestId,
    method: request.method,
    path: request.originalUrl ?? request.url,
  };
}
