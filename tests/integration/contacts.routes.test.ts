import type { Express } from 'express';
import request from 'supertest';

import { createApp } from '../../src/app';
import type { Contact } from '../../src/modules/contacts/contact.types';
import { HttpStatus } from '../../src/shared/http/http-status';
import { InMemoryContactRepository } from '../support/in-memory-contact.repository';

type ContactResponse = Omit<Contact, 'createdAt' | 'updatedAt'> & {
  createdAt: string;
  updatedAt: string;
};

interface ErrorResponse {
  error: {
    message: string;
    details?: { field: string; message: string }[];
  };
}

const CONTACTS_PATH = '/contatos';
const NON_EXISTENT_ID = 999;
const OVERSIZED_TEXT_LENGTH = 200_000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const VALIDATION_ERROR_MESSAGE = 'Dados inválidos';
const INVALID_ID_DETAIL = { field: 'id', message: 'O id deve ser um número inteiro positivo' };

const joseData = { nome: 'José Ricardo Almeida', telefone: '85999998888' };
const anaData = { nome: 'Ana Beatriz Souza', telefone: '8532345678' };

function contactPath(id: number | string): string {
  return `${CONTACTS_PATH}/${String(id)}`;
}

describe('Rotas de contatos', () => {
  let app: Express;

  async function createContact(data: object): Promise<ContactResponse> {
    const response = await request(app).post(CONTACTS_PATH).send(data);

    return response.body as ContactResponse;
  }

  beforeEach(() => {
    app = createApp({ contactRepository: new InMemoryContactRepository() });
  });

  describe('POST /contatos', () => {
    it('cria o contato com dados normalizados e retorna 201', async () => {
      const response = await request(app)
        .post(CONTACTS_PATH)
        .send({ nome: '  José   Ricardo Almeida ', telefone: '(85) 99999-8888' });

      expect(response.status).toBe(HttpStatus.CREATED);
      expect(response.body).toEqual({
        id: 1,
        ...joseData,
        createdAt: expect.stringMatching(ISO_DATE_PATTERN) as string,
        updatedAt: expect.stringMatching(ISO_DATE_PATTERN) as string,
      });
    });

    it('retorna 400 com o detalhe do campo quando o nome é inválido', async () => {
      const response = await request(app)
        .post(CONTACTS_PATH)
        .send({ nome: 'Maria da Silva', telefone: '85999998888' });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({
        error: {
          message: VALIDATION_ERROR_MESSAGE,
          details: [
            { field: 'nome', message: 'Cada palavra do nome deve ter pelo menos 3 letras' },
          ],
        },
      });
    });

    it('retorna 400 quando o telefone é inválido', async () => {
      const response = await request(app)
        .post(CONTACTS_PATH)
        .send({ nome: 'Ana Beatriz', telefone: '05999998888' });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([
        { field: 'telefone', message: 'O DDD não pode começar com 0' },
      ]);
    });

    it('retorna 400 listando os campos obrigatórios que faltam', async () => {
      const response = await request(app).post(CONTACTS_PATH).send({});

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([
        { field: 'nome', message: 'O nome é obrigatório' },
        { field: 'telefone', message: 'O telefone é obrigatório' },
      ]);
    });

    it('retorna 400 quando a requisição não tem corpo', async () => {
      const response = await request(app).post(CONTACTS_PATH);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.message).toBe(VALIDATION_ERROR_MESSAGE);
    });

    it('retorna 400 quando há campos desconhecidos', async () => {
      const response = await request(app)
        .post(CONTACTS_PATH)
        .send({ ...joseData, email: 'jose@exemplo.com' });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([
        { field: 'email', message: 'Campo não permitido' },
      ]);
    });

    it('retorna 400 quando o JSON está malformado', async () => {
      const response = await request(app)
        .post(CONTACTS_PATH)
        .set('Content-Type', 'application/json')
        .send('{"nome": ');

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({
        error: { message: 'JSON malformado no corpo da requisição' },
      });
    });
  });

  describe('GET /contatos', () => {
    it('retorna 200 com lista vazia quando não há contatos', async () => {
      const response = await request(app).get(CONTACTS_PATH);

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual([]);
    });

    it('retorna 200 com todos os contatos criados', async () => {
      const jose = await createContact(joseData);
      const ana = await createContact(anaData);

      const response = await request(app).get(CONTACTS_PATH);

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual([jose, ana]);
    });
  });

  describe('PATCH /contatos/:id', () => {
    it('atualiza só o telefone, mantém o nome e retorna 200', async () => {
      const { id } = await createContact(joseData);

      const response = await request(app)
        .patch(contactPath(id))
        .send({ telefone: '(85) 3234-5678' });

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toMatchObject({ id, nome: joseData.nome, telefone: '8532345678' });
    });

    it('atualiza só o nome e retorna 200', async () => {
      const { id } = await createContact(joseData);

      const response = await request(app).patch(contactPath(id)).send({ nome: 'Carlos Eduardo' });

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toMatchObject({
        id,
        nome: 'Carlos Eduardo',
        telefone: joseData.telefone,
      });
    });

    it('retorna 400 quando nenhum campo é enviado', async () => {
      const { id } = await createContact(joseData);

      const response = await request(app).patch(contactPath(id)).send({});

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([
        { field: 'body', message: 'Informe ao menos um campo para atualizar: nome ou telefone' },
      ]);
    });

    it('retorna 400 quando o nome enviado é inválido', async () => {
      const { id } = await createContact(joseData);

      const response = await request(app).patch(contactPath(id)).send({ nome: 'José' });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([
        { field: 'nome', message: 'O nome deve ter pelo menos 2 palavras' },
      ]);
    });

    it.each(['abc', '0', '-1', '1.5'])('retorna 400 quando o id é "%s"', async (id) => {
      const response = await request(app).patch(contactPath(id)).send({ nome: 'Ana Beatriz' });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([INVALID_ID_DETAIL]);
    });

    it('retorna 404 ao atualizar contato inexistente', async () => {
      const response = await request(app)
        .patch(contactPath(NON_EXISTENT_ID))
        .send({ nome: 'Ana Beatriz' });

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect(response.body).toEqual({
        error: { message: `Contato ${String(NON_EXISTENT_ID)} não encontrado` },
      });
    });
  });

  describe('DELETE /contatos/:id', () => {
    it('exclui o contato e retorna 204 sem corpo', async () => {
      const { id } = await createContact(joseData);

      const response = await request(app).delete(contactPath(id));

      expect(response.status).toBe(HttpStatus.NO_CONTENT);
      expect(response.text).toBe('');
      expect(response.headers['content-type']).toBeUndefined();
    });

    it('remove o contato excluído da listagem', async () => {
      const { id } = await createContact(joseData);
      const ana = await createContact(anaData);

      await request(app).delete(contactPath(id));
      const response = await request(app).get(CONTACTS_PATH);

      expect(response.body).toEqual([ana]);
    });

    it('retorna 404 ao excluir contato inexistente', async () => {
      const response = await request(app).delete(contactPath(NON_EXISTENT_ID));

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorResponse).error.message).toBe(
        `Contato ${String(NON_EXISTENT_ID)} não encontrado`,
      );
    });

    it('retorna 400 quando o id não é um inteiro positivo', async () => {
      const response = await request(app).delete(contactPath('abc'));

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorResponse).error.details).toEqual([INVALID_ID_DETAIL]);
    });
  });

  describe('Erros gerais', () => {
    it('retorna 404 para rota inexistente', async () => {
      const response = await request(app).get('/rota-inexistente');

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect(response.body).toEqual({
        error: { message: 'Rota GET /rota-inexistente não encontrada' },
      });
    });

    it('retorna 404 para método não suportado na rota de contatos', async () => {
      const response = await request(app).put(contactPath(1)).send(joseData);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
    });

    it('retorna 413 com mensagem genérica quando o corpo é grande demais', async () => {
      const response = await request(app)
        .post(CONTACTS_PATH)
        .send({ nome: 'A'.repeat(OVERSIZED_TEXT_LENGTH), telefone: '85999998888' });

      expect(response.status).toBe(HttpStatus.PAYLOAD_TOO_LARGE);
      expect(response.body).toEqual({ error: { message: 'Requisição inválida' } });
    });

    it('retorna 500 quando o erro lançado não é um objeto Error', async () => {
      const repository = new InMemoryContactRepository();
      jest.spyOn(repository, 'findAll').mockRejectedValue('falha inesperada');
      const failingApp = createApp({ contactRepository: repository });

      const response = await request(failingApp).get(CONTACTS_PATH);

      expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(response.body).toEqual({ error: { message: 'Erro interno do servidor' } });
    });

    it('retorna 500 com mensagem genérica sem vazar detalhes do erro', async () => {
      const failure = new Error('SELECT * FROM contatos falhou');
      const repository = new InMemoryContactRepository();
      jest.spyOn(repository, 'findAll').mockRejectedValue(failure);
      const logError = jest.fn();
      const failingApp = createApp({ contactRepository: repository, logError });

      const response = await request(failingApp).get(CONTACTS_PATH);

      expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(response.body).toEqual({ error: { message: 'Erro interno do servidor' } });
      expect(response.text).not.toContain('SELECT');
      expect(logError).toHaveBeenCalledWith(failure);
    });
  });
});
