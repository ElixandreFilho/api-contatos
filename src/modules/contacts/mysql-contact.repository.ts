import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';

import type { ContactRepository } from './contact.repository';
import type { Contact, CreateContactData, UpdateContactData } from './contact.types';

interface ContactRow extends RowDataPacket {
  id: number;
  nome: string;
  telefone: string;
  created_at: Date;
  updated_at: Date;
}

const SELECT_CONTACTS = 'SELECT id, nome, telefone, created_at, updated_at FROM contatos';

function toContact(row: ContactRow): Contact {
  return {
    id: row.id,
    nome: row.nome,
    telefone: row.telefone,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class MySqlContactRepository implements ContactRepository {
  constructor(private readonly pool: Pool) {}

  async create({ nome, telefone }: CreateContactData): Promise<Contact> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      'INSERT INTO contatos (nome, telefone) VALUES (?, ?)',
      [nome, telefone],
    );

    const contact = await this.findById(result.insertId);
    if (!contact) {
      throw new Error(`Contato ${String(result.insertId)} não encontrado após a criação`);
    }

    return contact;
  }

  async findAll(): Promise<Contact[]> {
    const [rows] = await this.pool.execute<ContactRow[]>(`${SELECT_CONTACTS} ORDER BY id`);

    return rows.map(toContact);
  }

  async findById(id: number): Promise<Contact | null> {
    const [rows] = await this.pool.execute<ContactRow[]>(`${SELECT_CONTACTS} WHERE id = ?`, [id]);
    const [row] = rows;

    return row ? toContact(row) : null;
  }

  async update(id: number, { nome, telefone }: UpdateContactData): Promise<Contact | null> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      'UPDATE contatos SET nome = COALESCE(?, nome), telefone = COALESCE(?, telefone) WHERE id = ?',
      [nome ?? null, telefone ?? null, id],
    );

    if (result.affectedRows === 0) {
      return null;
    }

    return this.findById(id);
  }

  async delete(id: number): Promise<boolean> {
    const [result] = await this.pool.execute<ResultSetHeader>('DELETE FROM contatos WHERE id = ?', [
      id,
    ]);

    return result.affectedRows > 0;
  }
}
