import { ApiError } from '../utils/ApiError.js';

/**
 * Validates incoming `req.body`, `req.query`, and/or `req.params` against Zod schemas.
 * Safely overrides `req.query` via `Object.defineProperty` for Express 5 compatibility.
 */
export const validate = (schemas) => (req, _res, next) => {
  const validationErrors = [];
  req.validated = req.validated ?? {};

  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;

    const result = schemas[key].safeParse(req[key]);

    if (!result.success) {
      for (const issue of result.error.issues) {
        validationErrors.push({
          location: key,
          field: issue.path.join('.') || key,
          message: issue.message,
        });
      }
      continue;
    }

    req.validated[key] = result.data;

    if (key === 'query') {
      Object.defineProperty(req, 'query', {
        value: result.data,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    } else {
      req[key] = result.data;
    }
  }

  if (validationErrors.length > 0) {
    return next(ApiError.badRequest('Validation failed', validationErrors));
  }

  return next();
};
