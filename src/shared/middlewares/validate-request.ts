import type { RequestHandler } from 'express';
import { ZodError } from 'zod';
import type { ZodType, core } from 'zod';

type RequestPart = 'params' | 'body';

type RequestSchemas = Partial<Record<RequestPart, ZodType>>;

export interface ValidatedLocals<TBody = unknown, TParams = unknown> {
  body: TBody;
  params: TParams;
}

const REQUEST_PARTS: readonly RequestPart[] = ['params', 'body'];
const EMPTY_BODY = {};

export function validateRequest(schemas: RequestSchemas): RequestHandler {
  return (req, res, next) => {
    const input: Record<RequestPart, unknown> = {
      params: req.params,
      body: req.body ?? EMPTY_BODY,
    };
    const issues: core.$ZodIssue[] = [];

    for (const part of REQUEST_PARTS) {
      const schema = schemas[part];
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(input[part]);
      if (result.success) {
        res.locals[part] = result.data;
      } else {
        issues.push(...result.error.issues);
      }
    }

    if (issues.length > 0) {
      throw new ZodError(issues);
    }

    next();
  };
}
