import type { Server } from 'node:http';

import type { Pool } from 'mysql2/promise';

import { createApp } from './app';
import { env } from './config/env';
import { createDatabasePool } from './database/connection';
import { MySqlContactRepository } from './modules/contacts/mysql-contact.repository';

const SHUTDOWN_TIMEOUT_MS = 10_000;
const FAILURE_EXIT_CODE = 1;
const SHUTDOWN_SIGNALS = ['SIGINT', 'SIGTERM'] as const;

function logError(error: unknown): void {
  console.error(error);
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function forceExitAfterTimeout(): void {
  setTimeout(() => {
    console.error('Encerramento demorou demais. Forçando saída.');
    process.exit(FAILURE_EXIT_CODE);
  }, SHUTDOWN_TIMEOUT_MS).unref();
}

async function shutdown(server: Server, pool: Pool, signal: string): Promise<void> {
  console.log(`${signal} recebido. Encerrando o servidor...`);
  forceExitAfterTimeout();

  try {
    await closeServer(server);
    await pool.end();
    console.log('Servidor e conexões com o banco encerrados.');
  } catch (error) {
    logError(error);
    process.exitCode = FAILURE_EXIT_CODE;
  }
}

function start(): void {
  const pool = createDatabasePool();
  const app = createApp({ contactRepository: new MySqlContactRepository(pool), logError });

  const server = app.listen(env.PORT, (error) => {
    if (error) {
      console.error(
        `Não foi possível iniciar o servidor na porta ${String(env.PORT)}: ${error.message}`,
      );
      process.exitCode = FAILURE_EXIT_CODE;
      return;
    }
    console.log(`Servidor rodando em http://localhost:${String(env.PORT)}`);
  });

  for (const signal of SHUTDOWN_SIGNALS) {
    process.once(signal, () => void shutdown(server, pool, signal));
  }
}

start();
