import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    req.requestId = req.headers['x-request-id']?.toString() ?? randomUUID();
    res.setHeader('x-request-id', req.requestId);
    next();
  }
}
