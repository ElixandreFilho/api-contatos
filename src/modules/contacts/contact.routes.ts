import { Router } from 'express';

import { validateRequest } from '../../shared/middlewares/validate-request';
import type { ContactController } from './contact.controller';
import { createContactSchema } from './contact.schemas';

export function createContactRoutes(contactController: ContactController): Router {
  const router = Router();

  router.post('/', validateRequest({ body: createContactSchema }), contactController.create);
  router.get('/', contactController.list);

  return router;
}
