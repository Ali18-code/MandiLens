import { Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type { NextFunction, Request, Response } from 'express';

const httpLogger = new Logger('HTTP');

export function securityAndTracingMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const requestId =
    (req.headers['x-request-id'] as string | undefined) || randomUUID();
  const startedAt = Date.now();

  res.setHeader('X-Request-Id', requestId);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()',
  );
  res.removeHeader('X-Powered-By');

  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    if (res.statusCode >= 500) {
      httpLogger.error(
        `[${requestId.slice(0, 8)}] ${req.method} ${req.originalUrl} ${res.statusCode} (${durationMs}ms)`,
      );
    } else if (res.statusCode >= 400) {
      httpLogger.warn(
        `[${requestId.slice(0, 8)}] ${req.method} ${req.originalUrl} ${res.statusCode} (${durationMs}ms)`,
      );
    }
  });

  next();
}
