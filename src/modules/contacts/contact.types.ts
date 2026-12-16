export interface Contact {
  id: number;
  nome: string;
  telefone: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateContactData {
  nome: string;
  telefone: string;
}

export type UpdateContactData = Partial<CreateContactData>;
