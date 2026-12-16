import { ContactService } from '../../src/modules/contacts/contact.service';
import { NotFoundError } from '../../src/shared/errors/not-found-error';
import { HttpStatus } from '../../src/shared/http/http-status';
import { InMemoryContactRepository } from '../support/in-memory-contact.repository';

const NON_EXISTENT_ID = 999;
const contactData = { nome: 'José Ricardo Almeida', telefone: '85999998888' };

describe('ContactService', () => {
  let service: ContactService;

  beforeEach(() => {
    service = new ContactService(new InMemoryContactRepository());
  });

  it('cria um contato com id e datas', async () => {
    const contact = await service.create(contactData);

    expect(contact).toEqual({
      id: 1,
      ...contactData,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
  });

  it('lista os contatos criados', async () => {
    await service.create(contactData);
    await service.create({ nome: 'Ana Beatriz Souza', telefone: '8532345678' });

    const contacts = await service.list();

    expect(contacts.map((contact) => contact.nome)).toEqual([
      'José Ricardo Almeida',
      'Ana Beatriz Souza',
    ]);
  });

  it('retorna lista vazia quando não há contatos', async () => {
    await expect(service.list()).resolves.toEqual([]);
  });

  it('atualiza apenas os campos enviados', async () => {
    const { id } = await service.create(contactData);

    const updated = await service.update(id, { telefone: '8532345678' });

    expect(updated).toMatchObject({ id, nome: contactData.nome, telefone: '8532345678' });
  });

  it('lança NotFoundError ao atualizar contato inexistente', async () => {
    const update = service.update(NON_EXISTENT_ID, { nome: 'Ana Beatriz' });

    await expect(update).rejects.toThrow(NotFoundError);
    await expect(update).rejects.toMatchObject({
      statusCode: HttpStatus.NOT_FOUND,
      message: `Contato ${String(NON_EXISTENT_ID)} não encontrado`,
    });
  });

  it('exclui um contato existente', async () => {
    const { id } = await service.create(contactData);

    await service.delete(id);

    await expect(service.list()).resolves.toEqual([]);
  });

  it('lança NotFoundError ao excluir contato inexistente', async () => {
    const deletion = service.delete(NON_EXISTENT_ID);

    await expect(deletion).rejects.toThrow(NotFoundError);
    await expect(deletion).rejects.toMatchObject({ statusCode: HttpStatus.NOT_FOUND });
  });
});
