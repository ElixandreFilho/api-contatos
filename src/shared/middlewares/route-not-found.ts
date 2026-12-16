import type { Request } from 'express';

import { NotFoundError } from '../errors/not-found-error';

export function routeNotFound(req: Request): never {
  throw new NotFoundError(`Rota ${req.method} ${req.path} não encontrada`);
}
