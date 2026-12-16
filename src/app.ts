import express from 'express';
import type { Express } from 'express';

import { createErrorHandler } from './shared/middlewares/error-handler';
import type { ErrorLogger } from './shared/middlewares/error-handler';
import { routeNotFound } from './shared/middlewares/route-not-found';

export interface AppDependencies {
  logError?: ErrorLogger;
}

export function createApp({ logError }: AppDependencies = {}): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json());

  app.use(routeNotFound);
  app.use(createErrorHandler(logError));

  return app;
}
