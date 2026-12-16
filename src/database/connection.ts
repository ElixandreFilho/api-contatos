import mysql from 'mysql2/promise';
import type { ConnectionOptions, Pool } from 'mysql2/promise';

import { env } from '../config/env';

const POOL_CONNECTION_LIMIT = 10;
const UTC_TIMEZONE = 'Z';

export const serverConnectionOptions: ConnectionOptions = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  timezone: UTC_TIMEZONE,
};

export function createDatabasePool(): Pool {
  return mysql.createPool({
    ...serverConnectionOptions,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: POOL_CONNECTION_LIMIT,
  });
}
