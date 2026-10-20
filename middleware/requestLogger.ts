
import {Request, Response, NextFunction} from 'express';
import {randomUUID} from 'node:crypto';
import logger from '../utils/logger.js';

const requestLogger = (
    req: Request,
    res: Response,
    next: NextFunction,
): void => {
  const requestId = randomUUID();
  const startTime = process.hrtime.bigint();

  res.setHeader('X-Request-ID', requestId);

  res.on('finish', () => {
    const durationMs = Number(
        process.hrtime.bigint() - startTime,
    ) / 1_000_000;

    logger.info('HTTP request completed', {
      requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    });
  });

  next();
};

export default requestLogger;
