import { HttpStatus } from '../http/http-status';
import { AppError } from './app-error';

export class NotFoundError extends AppError {
  constructor(message: string) {
    super(message, HttpStatus.NOT_FOUND);
  }
}
