import { readFile } from 'node:fs/promises';
import path from 'node:path';

import mysql from 'mysql2/promise';
import type { Connection } from 'mysql2/promise';

import { env } from '../src/config/env';
import { serverConnectionOptions } from '../src/database/connection';

const SCHEMA_FILE_PATH = path.resolve(__dirname, '..', 'sql', 'schema.sql');
const STATEMENT_SEPARATOR = ';';
const DATABASE_LEVEL_STATEMENT = /^(CREATE\s+DATABASE|USE)\b/i;
const FAILURE_EXIT_CODE = 1;

async function readTableStatements(): Promise<string[]> {
  const schema = await readFile(SCHEMA_FILE_PATH, 'utf8');

  return schema
    .split(STATEMENT_SEPARATOR)
    .map((statement) => statement.trim())
    .filter((statement) => statement.length > 0)
    .filter((statement) => !DATABASE_LEVEL_STATEMENT.test(statement));
}

async function createDatabase(connection: Connection): Promise<void> {
  await connection.query('CREATE DATABASE IF NOT EXISTS ??', [env.DB_NAME]);
  await connection.changeUser({ database: env.DB_NAME });
}

async function createTables(connection: Connection): Promise<void> {
  for (const statement of await readTableStatements()) {
    await connection.query(statement);
  }
}

function describeError(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }

  const code = 'code' in error ? String(error.code) : '';
  if (code === 'ECONNREFUSED') {
    return `Não foi possível conectar ao MySQL em ${env.DB_HOST}:${String(env.DB_PORT)}. Verifique se ele está rodando.`;
  }
  if (code === 'ER_ACCESS_DENIED_ERROR') {
    return 'Acesso negado ao MySQL. Confira DB_USER e DB_PASSWORD no .env.';
  }

  return error.message;
}

async function setupDatabase(): Promise<void> {
  const connection = await mysql.createConnection(serverConnectionOptions);

  try {
    await createDatabase(connection);
    await createTables(connection);
  } finally {
    await connection.end();
  }
}

async function main(): Promise<void> {
  try {
    await setupDatabase();
    console.log(`Banco "${env.DB_NAME}" e tabela "contatos" prontos.`);
  } catch (error) {
    console.error(`Falha ao preparar o banco: ${describeError(error)}`);
    process.exitCode = FAILURE_EXIT_CODE;
  }
}

void main();
