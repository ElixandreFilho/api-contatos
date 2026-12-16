import type { Server } from 'node:http';

import { createApp } from './app';
import { env } from './config/env';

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

async function shutdown(server: Server, signal: string): Promise<void> {
  console.log(`${signal} recebido. Encerrando o servidor...`);
  forceExitAfterTimeout();

  try {
    await closeServer(server);
    console.log('Servidor encerrado.');
  } catch (error) {
    logError(error);
    process.exitCode = FAILURE_EXIT_CODE;
  }
}

function start(): void {
  const app = createApp({ logError });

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
    process.once(signal, () => void shutdown(server, signal));
  }
}

start();
