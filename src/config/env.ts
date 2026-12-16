import { config } from 'dotenv';
import { z } from 'zod';

const MIN_PORT = 1;
const MAX_PORT = 65_535;
const DEFAULT_APP_PORT = 3000;
const DEFAULT_DB_PORT = 3306;
const INVALID_ENV_EXIT_CODE = 1;
const DATABASE_NAME_PATTERN = /^\w+$/;

const portSchema = z.coerce
  .number({ error: 'deve ser um número' })
  .int('deve ser um número inteiro')
  .min(MIN_PORT, `deve estar entre ${String(MIN_PORT)} e ${String(MAX_PORT)}`)
  .max(MAX_PORT, `deve estar entre ${String(MIN_PORT)} e ${String(MAX_PORT)}`);

const requiredText = z.string({ error: 'é obrigatória' }).trim().min(1, 'não pode ser vazia');

const envSchema = z.object({
  PORT: portSchema.default(DEFAULT_APP_PORT),
  DB_HOST: requiredText,
  DB_PORT: portSchema.default(DEFAULT_DB_PORT),
  DB_USER: requiredText,
  DB_PASSWORD: z.string({ error: 'é obrigatória (pode ser vazia: DB_PASSWORD=)' }),
  DB_NAME: requiredText.regex(DATABASE_NAME_PATTERN, 'deve conter apenas letras, números e _'),
});

export type Env = z.infer<typeof envSchema>;

function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`).join('\n');
}

function loadEnv(): Env {
  config({ quiet: true });

  const result = envSchema.safeParse(process.env);
  if (result.success) {
    return result.data;
  }

  process.stderr.write(
    `Variáveis de ambiente inválidas. Confira o arquivo .env (modelo em .env.example):\n${formatIssues(result.error)}\n`,
  );
  process.exit(INVALID_ENV_EXIT_CODE);
}

export const env = loadEnv();
