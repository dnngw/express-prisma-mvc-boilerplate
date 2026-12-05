import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { openApiSpec } from './docs/openapi.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';
import { apiRateLimiter } from './middlewares/rateLimit.middleware.js';
import { requestLogger } from './middlewares/requestLogger.middleware.js';
import apiRoutes from './routes/index.js';
import { ApiResponse } from './utils/apiResponse.js';

const app = express();

app.disable('x-powered-by');
if (env.TRUST_PROXY) {
  app.set('trust proxy', 1);
}

const swaggerCspMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
    },
  },
});

app.use(
  '/api/docs',
  swaggerCspMiddleware,
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, { explorer: true }),
);

app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN === '*' ? '*' : env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: env.CORS_ORIGIN !== '*',
  }),
);
app.use(compression());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(requestLogger);

app.get('/', (_req, res) => {
  return ApiResponse.success(res, {
    message: `Welcome to ${env.APP_NAME}`,
    data: {
      version: 'v1',
      docs: '/api/docs',
      health: '/api/v1/health',
    },
  });
});

app.get('/api/docs.json', (_req, res) => {
  res.status(200).json(openApiSpec);
});

app.use('/api/v1', apiRateLimiter, apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
