import type { ContactRepository } from './contact.repository';
import type { Contact, CreateContactData } from './contact.types';

export class ContactService {
  constructor(private readonly contactRepository: ContactRepository) {}

  create(data: CreateContactData): Promise<Contact> {
    return this.contactRepository.create(data);
  }

  list(): Promise<Contact[]> {
    return this.contactRepository.findAll();
  }
}
