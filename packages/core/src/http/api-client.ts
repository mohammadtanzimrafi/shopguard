import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { z } from 'zod';
import { expectSchema, preview } from './expect-schema';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  params?: Record<string, string | number | boolean>;
  json?: unknown;
  form?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
}

export interface CallOptions extends RequestOptions {
  /** Exact status the call must return. Without it any 2xx is accepted. */
  status?: number;
}

/** Thrown when a call returns an unexpected status. Negative tests catch it with expectApiError(). */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  constructor(
    readonly method: HttpMethod,
    readonly url: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`${method} ${url} returned ${status}: ${preview(body)}`);
  }
}

/**
 * Base for resource clients. The request context already carries the role's auth headers,
 * so a client is bound to one persona. Calls are retry-free by design: a retry would hide a defect.
 */
export abstract class ApiClient {
  constructor(protected readonly request: APIRequestContext) {}

  /** Sends a request with no status or schema check. Use it only where the raw response is the point. */
  protected send(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<APIResponse> {
    return this.request.fetch(path, {
      method,
      params: options.params,
      data: options.json,
      form: options.form,
      headers: options.headers,
      failOnStatusCode: false,
      maxRetries: 0,
    });
  }

  /** Sends a request, checks the status and validates the JSON body against its contract. */
  protected async call<S extends z.ZodType>(
    method: HttpMethod,
    path: string,
    schema: S,
    options: CallOptions = {},
  ): Promise<z.output<S>> {
    const response = await this.send(method, path, options);
    const body = await readBody(response);
    const ok = options.status === undefined ? response.ok() : response.status() === options.status;
    if (!ok) throw new ApiError(method, response.url(), response.status(), body);
    return expectSchema(schema, body, `${method} ${path}`);
  }
}

export async function readBody(response: APIResponse): Promise<unknown> {
  const text = await response.text();
  if (text === '') return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

/**
 * Asserts that an API call fails with one of the given statuses and returns the error for further checks.
 * Reads as: await expectApiError(bob.baskets.get(aliceBasketId), [401, 403]).
 */
export async function expectApiError(call: Promise<unknown>, status: number | readonly number[]): Promise<ApiError> {
  const allowed = typeof status === 'number' ? [status] : status;
  try {
    await call;
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (allowed.includes(error.status)) return error;
    throw new Error(`Expected status ${allowed.join(' or ')} but ${error.message}`, { cause: error });
  }
  throw new Error(`Expected the call to fail with status ${allowed.join(' or ')}, but it succeeded`);
}
