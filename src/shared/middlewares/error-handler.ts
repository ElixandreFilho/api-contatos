import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import type { core } from 'zod';

import { AppError } from '../errors/app-error';
import type { ErrorDetail } from '../errors/app-error';
import { HttpStatus } from '../http/http-status';

export type ErrorLogger = (error: unknown) => void;

interface ErrorResponse {
  statusCode: number;
  message: string;
  details: ErrorDetail[];
}

interface ErrorResponseBody {
  error: {
    message: string;
    details?: ErrorDetail[];
  };
}

const VALIDATION_ERROR_MESSAGE = 'Dados inválidos';
const MALFORMED_JSON_MESSAGE = 'JSON malformado no corpo da requisição';
const INVALID_REQUEST_MESSAGE = 'Requisição inválida';
const INTERNAL_ERROR_MESSAGE = 'Erro interno do servidor';
const MALFORMED_JSON_ERROR_TYPE = 'entity.parse.failed';
const ROOT_FIELD = 'body';
const MIN_CLIENT_ERROR_STATUS = 400;
const MAX_CLIENT_ERROR_STATUS = 499;

const ignoreError: ErrorLogger = () => undefined;

function toFieldName(path: PropertyKey[]): string {
  return path.length > 0 ? path.map(String).join('.') : ROOT_FIELD;
}

function toErrorDetails(issue: core.$ZodIssue): ErrorDetail[] {
  if (issue.code === 'unrecognized_keys') {
    return issue.keys.map((key) => ({ field: key, message: issue.message }));
  }

  return [{ field: toFieldName(issue.path), message: issue.message }];
}

function fromZodError(error: ZodError): ErrorResponse {
  return {
    statusCode: HttpStatus.BAD_REQUEST,
    message: VALIDATION_ERROR_MESSAGE,
    details: error.issues.flatMap(toErrorDetails),
  };
}

function isMalformedJsonError(error: unknown): boolean {
  return (
    error instanceof SyntaxError && 'type' in error && error.type === MALFORMED_JSON_ERROR_TYPE
  );
}

function isClientHttpError(error: unknown): error is { status: number } {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  if (!('status' in error) || typeof error.status !== 'number') {
    return false;
  }

  return error.status >= MIN_CLIENT_ERROR_STATUS && error.status <= MAX_CLIENT_ERROR_STATUS;
}

function toErrorResponse(error: unknown): ErrorResponse | null {
  if (error instanceof ZodError) {
    return fromZodError(error);
  }
  if (error instanceof AppError) {
    return { statusCode: error.statusCode, message: error.message, details: error.details };
  }
  if (isMalformedJsonError(error)) {
    return { statusCode: HttpStatus.BAD_REQUEST, message: MALFORMED_JSON_MESSAGE, details: [] };
  }
  if (isClientHttpError(error)) {
    return { statusCode: error.status, message: INVALID_REQUEST_MESSAGE, details: [] };
  }

  return null;
}

const internalErrorResponse: ErrorResponse = {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  message: INTERNAL_ERROR_MESSAGE,
  details: [],
};

function toResponseBody({ message, details }: ErrorResponse): ErrorResponseBody {
  return { error: details.length > 0 ? { message, details } : { message } };
}

export function createErrorHandler(logError: ErrorLogger = ignoreError): ErrorRequestHandler {
  return (error: unknown, _req, res, _next) => {
    const knownError = toErrorResponse(error);
    if (!knownError) {
      logError(error);
    }

    const response = knownError ?? internalErrorResponse;
    res.status(response.statusCode).json(toResponseBody(response));
  };
}
