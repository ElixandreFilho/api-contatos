import type { ContactRepository } from '../../src/modules/contacts/contact.repository';
import type {
  Contact,
  CreateContactData,
  UpdateContactData,
} from '../../src/modules/contacts/contact.types';

export class InMemoryContactRepository implements ContactRepository {
  private readonly contacts = new Map<number, Contact>();
  private nextId = 1;

  create(data: CreateContactData): Promise<Contact> {
    const now = new Date();
    const contact: Contact = { id: this.nextId++, ...data, createdAt: now, updatedAt: now };
    this.contacts.set(contact.id, contact);

    return Promise.resolve({ ...contact });
  }

  findAll(): Promise<Contact[]> {
    return Promise.resolve([...this.contacts.values()].map((contact) => ({ ...contact })));
  }

  findById(id: number): Promise<Contact | null> {
    const contact = this.contacts.get(id);

    return Promise.resolve(contact ? { ...contact } : null);
  }

  update(id: number, data: UpdateContactData): Promise<Contact | null> {
    const contact = this.contacts.get(id);
    if (!contact) {
      return Promise.resolve(null);
    }

    const updated: Contact = {
      ...contact,
      nome: data.nome ?? contact.nome,
      telefone: data.telefone ?? contact.telefone,
      updatedAt: new Date(),
    };
    this.contacts.set(id, updated);

    return Promise.resolve({ ...updated });
  }

  delete(id: number): Promise<boolean> {
    return Promise.resolve(this.contacts.delete(id));
  }
}
