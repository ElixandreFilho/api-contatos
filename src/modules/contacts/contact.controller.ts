import type { Request, Response } from 'express';

import { HttpStatus } from '../../shared/http/http-status';
import type { ValidatedLocals } from '../../shared/middlewares/validate-request';
import type { ContactIdParams, CreateContactInput, UpdateContactInput } from './contact.schemas';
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

  list = async (_req: Request, res: Response<Contact[]>): Promise<void> => {
    const contacts = await this.contactService.list();
    res.status(HttpStatus.OK).json(contacts);
  };

  update = async (
    _req: Request,
    res: Response<Contact, ValidatedLocals<UpdateContactInput, ContactIdParams>>,
  ): Promise<void> => {
    const contact = await this.contactService.update(res.locals.params.id, res.locals.body);
    res.status(HttpStatus.OK).json(contact);
  };

  delete = async (
    _req: Request,
    res: Response<never, ValidatedLocals<unknown, ContactIdParams>>,
  ): Promise<void> => {
    await this.contactService.delete(res.locals.params.id);
    res.status(HttpStatus.NO_CONTENT).end();
  };
}
