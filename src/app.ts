import express from 'express';
import type { Express } from 'express';

import { ContactController } from './modules/contacts/contact.controller';
import type { ContactRepository } from './modules/contacts/contact.repository';
import { createContactRoutes } from './modules/contacts/contact.routes';
import { ContactService } from './modules/contacts/contact.service';
import { createErrorHandler } from './shared/middlewares/error-handler';
import type { ErrorLogger } from './shared/middlewares/error-handler';
import { routeNotFound } from './shared/middlewares/route-not-found';

export interface AppDependencies {
  contactRepository: ContactRepository;
  logError?: ErrorLogger;
}

export function createApp({ contactRepository, logError }: AppDependencies): Express {
  const app = express();
  const contactController = new ContactController(new ContactService(contactRepository));

  app.disable('x-powered-by');
  app.use(express.json());

  app.use('/contatos', createContactRoutes(contactController));

  app.use(routeNotFound);
  app.use(createErrorHandler(logError));

  return app;
}
