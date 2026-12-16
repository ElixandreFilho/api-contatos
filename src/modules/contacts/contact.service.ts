import { NotFoundError } from '../../shared/errors/not-found-error';
import type { ContactRepository } from './contact.repository';
import type { Contact, CreateContactData, UpdateContactData } from './contact.types';

function contactNotFound(id: number): NotFoundError {
  return new NotFoundError(`Contato ${String(id)} não encontrado`);
}

export class ContactService {
  constructor(private readonly contactRepository: ContactRepository) {}

  create(data: CreateContactData): Promise<Contact> {
    return this.contactRepository.create(data);
  }

  list(): Promise<Contact[]> {
    return this.contactRepository.findAll();
  }

  async update(id: number, data: UpdateContactData): Promise<Contact> {
    const contact = await this.contactRepository.update(id, data);
    if (!contact) {
      throw contactNotFound(id);
    }

    return contact;
  }

  async delete(id: number): Promise<void> {
    const deleted = await this.contactRepository.delete(id);
    if (!deleted) {
      throw contactNotFound(id);
    }
  }
}
