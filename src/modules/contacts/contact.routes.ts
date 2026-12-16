import { Router } from 'express';

import { validateRequest } from '../../shared/middlewares/validate-request';
import type { ContactController } from './contact.controller';
import { contactIdParamsSchema, createContactSchema, updateContactSchema } from './contact.schemas';

export function createContactRoutes(contactController: ContactController): Router {
  const router = Router();

  router.post('/', validateRequest({ body: createContactSchema }), contactController.create);
  router.get('/', contactController.list);
  router.patch(
    '/:id',
    validateRequest({ params: contactIdParamsSchema, body: updateContactSchema }),
    contactController.update,
  );
  router.delete(
    '/:id',
    validateRequest({ params: contactIdParamsSchema }),
    contactController.delete,
  );

  return router;
}
