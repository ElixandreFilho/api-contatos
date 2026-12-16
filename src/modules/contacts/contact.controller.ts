import type { Request, Response } from 'express';

import { HttpStatus } from '../../shared/http/http-status';
import type { ValidatedLocals } from '../../shared/middlewares/validate-request';
import type { CreateContactInput } from './contact.schemas';
import type { ContactService } from './contact.service';
import type { Contact } from './contact.types';

export class ContactController {
  constructor(private readonly contactService: ContactService) {}

  create = async (
    _req: Request,
    res: Response<Contact, ValidatedLocals<CreateContactInput>>,
  ): Promise<void> => {
    const contact = await this.contactService.create(res.locals.body);
    res.status(HttpStatus.CREATED).json(contact);
  };
}
