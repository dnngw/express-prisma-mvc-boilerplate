import { ZodError } from 'zod';
import { Prisma } from '../generated/prisma/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const notFoundHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let message = 'Internal server error';
  let errors = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'unique field';
      message = `A record with that ${target} already exists`;
    } else if (err.code === 'P2025') {
      statusCode = 404;
      message = 'Requested record does not exist';
    } else if (err.code === 'P2003') {
      statusCode = 400;
      message = 'Related resource reference is invalid';
    } else {
      statusCode = 400;
      message = 'Database request error';
    }
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON payload';
  }

  if (statusCode >= 500) {
    logger.error({ err, method: req.method, url: req.originalUrl }, 'Unhandled server error');
  }

  const responsePayload = {
    statusCode,
    message,
    errors,
  };

  if (env.NODE_ENV === 'development' && statusCode >= 500 && err?.stack) {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(errors ? { errors } : {}),
      stack: err.stack,
    });
  }

  return ApiResponse.error(res, responsePayload);
};
