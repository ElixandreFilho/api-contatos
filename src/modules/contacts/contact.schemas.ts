import { z } from 'zod';

const NAME_MAX_LENGTH = 120;
const NAME_MIN_WORDS = 2;
const NAME_MIN_LETTERS_PER_WORD = 3;
const PHONE_MIN_DIGITS = 10;
const PHONE_MAX_DIGITS = 11;
const INVALID_AREA_CODE_PREFIX = '0';
const MAX_UNSIGNED_INT = 4_294_967_295;

const WORD_SEPARATOR = ' ';
const WHITESPACE_SEQUENCE = /\s+/g;
const LETTERS_ONLY = /^\p{L}+$/u;
const LETTER = /\p{L}/gu;
const NON_DIGIT = /\D/g;
const PHONE_ALLOWED_CHARACTERS = /^[\d\s().-]*$/;

const INVALID_ID_MESSAGE = 'O id deve ser um número inteiro positivo';

function requiredTextError(field: string) {
  return (issue: { input?: unknown }): string =>
    issue.input === undefined ? `O ${field} é obrigatório` : `O ${field} deve ser um texto`;
}

function normalizeName(name: string): string {
  return name.normalize('NFC').trim().replace(WHITESPACE_SEQUENCE, WORD_SEPARATOR);
}

function splitWords(name: string): string[] {
  return name.split(WORD_SEPARATOR);
}

function hasMinimumWords(name: string): boolean {
  return splitWords(name).length >= NAME_MIN_WORDS;
}

function hasOnlyLetters(name: string): boolean {
  return splitWords(name).every((word) => LETTERS_ONLY.test(word));
}

function countLetters(word: string): number {
  return word.match(LETTER)?.length ?? 0;
}

function hasMinimumLettersPerWord(name: string): boolean {
  return splitWords(name).every((word) => countLetters(word) >= NAME_MIN_LETTERS_PER_WORD);
}

function toDigits(phone: string): string {
  return phone.replace(NON_DIGIT, '');
}

function hasValidPhoneLength(phone: string): boolean {
  return phone.length >= PHONE_MIN_DIGITS && phone.length <= PHONE_MAX_DIGITS;
}

function hasValidAreaCode(phone: string): boolean {
  return !phone.startsWith(INVALID_AREA_CODE_PREFIX);
}

function requestBodyError(issue: { code?: string }): string {
  return issue.code === 'unrecognized_keys'
    ? 'Campo não permitido'
    : 'O corpo da requisição deve ser um objeto JSON';
}

const nomeSchema = z
  .string({ error: requiredTextError('nome') })
  .overwrite(normalizeName)
  .min(1, { error: 'O nome é obrigatório', abort: true })
  .max(NAME_MAX_LENGTH, `O nome deve ter no máximo ${String(NAME_MAX_LENGTH)} caracteres`)
  .refine(hasMinimumWords, `O nome deve ter pelo menos ${String(NAME_MIN_WORDS)} palavras`)
  .refine(hasOnlyLetters, {
    error: 'O nome deve conter apenas letras, sem números, hífen ou símbolos',
    abort: true,
  })
  .refine(
    hasMinimumLettersPerWord,
    `Cada palavra do nome deve ter pelo menos ${String(NAME_MIN_LETTERS_PER_WORD)} letras`,
  );

const telefoneSchema = z
  .string({ error: requiredTextError('telefone') })
  .regex(PHONE_ALLOWED_CHARACTERS, {
    error: 'O telefone deve conter apenas números, espaços, parênteses, ponto e hífen',
    abort: true,
  })
  .overwrite(toDigits)
  .refine(hasValidPhoneLength, {
    error: `O telefone deve ter ${String(PHONE_MIN_DIGITS)} ou ${String(PHONE_MAX_DIGITS)} dígitos, incluindo o DDD`,
    abort: true,
  })
  .refine(hasValidAreaCode, 'O DDD não pode começar com 0');

export const createContactSchema = z.strictObject(
  { nome: nomeSchema, telefone: telefoneSchema },
  { error: requestBodyError },
);

export const updateContactSchema = z
  .strictObject(
    { nome: nomeSchema.optional(), telefone: telefoneSchema.optional() },
    { error: requestBodyError },
  )
  .refine((data) => data.nome !== undefined || data.telefone !== undefined, {
    error: 'Informe ao menos um campo para atualizar: nome ou telefone',
    when: (payload) => payload.issues.length === 0,
  });

export const contactIdParamsSchema = z.object({
  id: z.coerce
    .number({ error: INVALID_ID_MESSAGE })
    .int(INVALID_ID_MESSAGE)
    .positive(INVALID_ID_MESSAGE)
    .max(MAX_UNSIGNED_INT, INVALID_ID_MESSAGE),
});

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type ContactIdParams = z.infer<typeof contactIdParamsSchema>;
