# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/api/access-control.spec.ts >> Access control API >> between customers >> a customer cannot change another customer's basket item
- Location: targets/juice-shop/tests/api/access-control.spec.ts:41:5

# Error details

```
Error: Expected the call to fail with status 400 or 401 or 403 or 404, but it succeeded
```

# Test source

```ts
  1  | import type { APIRequestContext, APIResponse } from '@playwright/test';
  2  | import type { z } from 'zod';
  3  | import { expectSchema, preview } from './expect-schema';
  4  | 
  5  | export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  6  | 
  7  | export interface RequestOptions {
  8  |   params?: Record<string, string | number | boolean>;
  9  |   json?: unknown;
  10 |   form?: Record<string, string | number | boolean>;
  11 |   headers?: Record<string, string>;
  12 | }
  13 | 
  14 | export interface CallOptions extends RequestOptions {
  15 |   /** Exact status the call must return. Without it any 2xx is accepted. */
  16 |   status?: number;
  17 | }
  18 | 
  19 | /** Thrown when a call returns an unexpected status. Negative tests catch it with expectApiError(). */
  20 | export class ApiError extends Error {
  21 |   override readonly name = 'ApiError';
  22 |   constructor(
  23 |     readonly method: HttpMethod,
  24 |     readonly url: string,
  25 |     readonly status: number,
  26 |     readonly body: unknown,
  27 |   ) {
  28 |     super(`${method} ${url} returned ${status}: ${preview(body)}`);
  29 |   }
  30 | }
  31 | 
  32 | /**
  33 |  * Base for resource clients. The request context already carries the role's auth headers,
  34 |  * so a client is bound to one persona. Calls are retry-free by design: a retry would hide a defect.
  35 |  */
  36 | export abstract class ApiClient {
  37 |   constructor(protected readonly request: APIRequestContext) {}
  38 | 
  39 |   /** Sends a request with no status or schema check. Use it only where the raw response is the point. */
  40 |   protected send(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<APIResponse> {
  41 |     return this.request.fetch(path, {
  42 |       method,
  43 |       params: options.params,
  44 |       data: options.json,
  45 |       form: options.form,
  46 |       headers: options.headers,
  47 |       failOnStatusCode: false,
  48 |       maxRetries: 0,
  49 |     });
  50 |   }
  51 | 
  52 |   /** Sends a request, checks the status and validates the JSON body against its contract. */
  53 |   protected async call<S extends z.ZodType>(
  54 |     method: HttpMethod,
  55 |     path: string,
  56 |     schema: S,
  57 |     options: CallOptions = {},
  58 |   ): Promise<z.output<S>> {
  59 |     const response = await this.send(method, path, options);
  60 |     const body = await readBody(response);
  61 |     const ok = options.status === undefined ? response.ok() : response.status() === options.status;
  62 |     if (!ok) throw new ApiError(method, response.url(), response.status(), body);
  63 |     return expectSchema(schema, body, `${method} ${path}`);
  64 |   }
  65 | }
  66 | 
  67 | export async function readBody(response: APIResponse): Promise<unknown> {
  68 |   const text = await response.text();
  69 |   if (text === '') return undefined;
  70 |   try {
  71 |     return JSON.parse(text) as unknown;
  72 |   } catch {
  73 |     return text;
  74 |   }
  75 | }
  76 | 
  77 | /**
  78 |  * Asserts that an API call fails with one of the given statuses and returns the error for further checks.
  79 |  * Reads as: await expectApiError(bob.baskets.get(aliceBasketId), [401, 403]).
  80 |  */
  81 | export async function expectApiError(call: Promise<unknown>, status: number | readonly number[]): Promise<ApiError> {
  82 |   const allowed = typeof status === 'number' ? [status] : status;
  83 |   try {
  84 |     await call;
  85 |   } catch (error) {
  86 |     if (!(error instanceof ApiError)) throw error;
  87 |     if (allowed.includes(error.status)) return error;
  88 |     throw new Error(`Expected status ${allowed.join(' or ')} but ${error.message}`, { cause: error });
  89 |   }
> 90 |   throw new Error(`Expected the call to fail with status ${allowed.join(' or ')}, but it succeeded`);
     |         ^ Error: Expected the call to fail with status 400 or 401 or 403 or 404, but it succeeded
  91 | }
  92 | 
```