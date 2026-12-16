import {
  contactIdParamsSchema,
  createContactSchema,
  updateContactSchema,
} from '../../src/modules/contacts/contact.schemas';

const VALID_NAME = 'José Ricardo Almeida';
const VALID_PHONE = '85999998888';

function errorMessages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

function parseName(nome: unknown) {
  return createContactSchema.safeParse({ nome, telefone: VALID_PHONE });
}

function parsePhone(telefone: unknown) {
  return createContactSchema.safeParse({ nome: VALID_NAME, telefone });
}

describe('createContactSchema', () => {
  describe('nome', () => {
    it.each([
      ['duas palavras', 'Ana Beatriz'],
      ['três palavras com acentos', 'José Ricardo Almeida'],
      ['acentos e cedilha', 'Conceição Araújo'],
    ])('aceita nome com %s', (_description, nome) => {
      const result = parseName(nome);

      expect(result.success).toBe(true);
      expect(result.data?.nome).toBe(nome);
    });

    it('remove espaços nas pontas e espaços repetidos entre as palavras', () => {
      const result = parseName('   José    Ricardo   Almeida  ');

      expect(result.data?.nome).toBe('José Ricardo Almeida');
    });

    it('normaliza acentos decompostos para a forma composta', () => {
      const result = parseName('Jose\u0301 Ricardo');

      expect(result.data?.nome).toBe('José Ricardo');
    });

    it.each([
      ['uma palavra só', 'José', 'O nome deve ter pelo menos 2 palavras'],
      ['palavra com 2 letras', 'Ana Li', 'Cada palavra do nome deve ter pelo menos 3 letras'],
      ['preposição curta', 'Maria da Silva', 'Cada palavra do nome deve ter pelo menos 3 letras'],
      ['números', 'João 123', 'O nome deve conter apenas letras, sem números, hífen ou símbolos'],
      [
        'hífen',
        'Ana-Luíza Souza',
        'O nome deve conter apenas letras, sem números, hífen ou símbolos',
      ],
      [
        'apóstrofo',
        "Joana D'Arc",
        'O nome deve conter apenas letras, sem números, hífen ou símbolos',
      ],
      ['texto vazio', '', 'O nome é obrigatório'],
      ['apenas espaços', '    ', 'O nome é obrigatório'],
      [
        'mais de 120 caracteres',
        `${'A'.repeat(60)} ${'B'.repeat(60)}`,
        'O nome deve ter no máximo 120 caracteres',
      ],
      ['valor que não é texto', 123, 'O nome deve ser um texto'],
    ])('recusa nome com %s', (_description, nome, expectedMessage) => {
      const result = parseName(nome);

      expect(result.success).toBe(false);
      expect(errorMessages(result)).toEqual([expectedMessage]);
    });
  });

  describe('telefone', () => {
    it.each([
      ['celular formatado com parênteses', '(85) 99999-8888', '85999998888'],
      ['celular com espaço e hífen', '85 99999-8888', '85999998888'],
      ['celular só com dígitos', '85999998888', '85999998888'],
      ['fixo com 10 dígitos', '(85) 3234-5678', '8532345678'],
      ['fixo separado por pontos', '85.3234.5678', '8532345678'],
    ])('aceita telefone %s e salva só os dígitos', (_description, telefone, expected) => {
      const result = parsePhone(telefone);

      expect(result.success).toBe(true);
      expect(result.data?.telefone).toBe(expected);
    });

    it.each([
      ['curto', '859999', 'O telefone deve ter 10 ou 11 dígitos, incluindo o DDD'],
      ['longo', '859999988881', 'O telefone deve ter 10 ou 11 dígitos, incluindo o DDD'],
      ['vazio', '', 'O telefone deve ter 10 ou 11 dígitos, incluindo o DDD'],
      ['com DDD iniciado em 0', '05999998888', 'O DDD não pode começar com 0'],
      [
        'com letras',
        '85abc999998888',
        'O telefone deve conter apenas números, espaços, parênteses, ponto e hífen',
      ],
      [
        'com código do país',
        '+55 85 99999-8888',
        'O telefone deve conter apenas números, espaços, parênteses, ponto e hífen',
      ],
      ['que não é texto', 85999998888, 'O telefone deve ser um texto'],
    ])('recusa telefone %s', (_description, telefone, expectedMessage) => {
      const result = parsePhone(telefone);

      expect(result.success).toBe(false);
      expect(errorMessages(result)).toEqual([expectedMessage]);
    });
  });

  it('exige nome e telefone', () => {
    const result = createContactSchema.safeParse({});

    expect(errorMessages(result)).toEqual(['O nome é obrigatório', 'O telefone é obrigatório']);
  });

  it('recusa campos desconhecidos', () => {
    const result = createContactSchema.safeParse({
      nome: VALID_NAME,
      telefone: VALID_PHONE,
      email: 'jose@exemplo.com',
    });

    expect(result.success).toBe(false);
    expect(errorMessages(result)).toEqual(['Campo não permitido']);
  });

  it('recusa corpo que não é um objeto', () => {
    const result = createContactSchema.safeParse([]);

    expect(errorMessages(result)).toEqual(['O corpo da requisição deve ser um objeto JSON']);
  });
});

describe('updateContactSchema', () => {
  it('aceita atualização só do nome', () => {
    const result = updateContactSchema.safeParse({ nome: '  Ana   Beatriz ' });

    expect(result.data).toEqual({ nome: 'Ana Beatriz' });
  });

  it('aceita atualização só do telefone', () => {
    const result = updateContactSchema.safeParse({ telefone: '(85) 3234-5678' });

    expect(result.data).toEqual({ telefone: '8532345678' });
  });

  it('recusa corpo sem nenhum campo', () => {
    const result = updateContactSchema.safeParse({});

    expect(errorMessages(result)).toEqual([
      'Informe ao menos um campo para atualizar: nome ou telefone',
    ]);
  });

  it('recusa campos desconhecidos sem repetir o aviso de corpo vazio', () => {
    const result = updateContactSchema.safeParse({ idade: 30 });

    expect(errorMessages(result)).toEqual(['Campo não permitido']);
  });

  it('aplica as mesmas regras de nome da criação', () => {
    const result = updateContactSchema.safeParse({ nome: 'Maria da Silva' });

    expect(errorMessages(result)).toEqual(['Cada palavra do nome deve ter pelo menos 3 letras']);
  });
});

describe('contactIdParamsSchema', () => {
  it('converte o id da rota para número', () => {
    expect(contactIdParamsSchema.parse({ id: '42' })).toEqual({ id: 42 });
  });

  it.each([
    ['zero', '0'],
    ['negativo', '-1'],
    ['decimal', '1.5'],
    ['texto', 'abc'],
    ['vazio', ''],
    ['acima do limite da coluna', '4294967296'],
  ])('recusa id %s', (_description, id) => {
    const result = contactIdParamsSchema.safeParse({ id });

    expect(errorMessages(result)).toEqual(['O id deve ser um número inteiro positivo']);
  });
});
