import 'server-only';
import { z } from 'zod';
import { getAccessToken } from '@/lib/auth/server/cookies';
import { ApiError } from './errors';

export { ApiError } from './errors';

type QueryValue = string | number | boolean | null | undefined;
type RequestOptions = {
  auth?: boolean;
  params?: Record<string, QueryValue>;
};

const errorContract = z.object({ code: z.string().optional() });

async function request<Schema extends z.ZodType>(
  method: 'GET' | 'POST',
  path: `/${string}`,
  schema: Schema,
  options: RequestOptions = {},
  body?: unknown,
): Promise<z.output<Schema>> {
  const base = process.env.OLIFE_API_URL ?? 'http://127.0.0.1:8000';
  const url = new URL(`/api/v1${path}`, base);
  for (const [key, value] of Object.entries(options.params ?? {})) {
    if (value != null) url.searchParams.set(key, String(value));
  }

  const headers = new Headers({ Accept: 'application/json' });
  if (options.auth !== false) {
    const token = await getAccessToken();
    if (!token) throw new ApiError(401);
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
  } catch (cause) {
    throw new ApiError(0, undefined, { cause });
  }

  const payload: unknown = response.status === 204
    ? null
    : await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = errorContract.safeParse(payload);
    throw new ApiError(response.status, error.data?.code);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new ApiError(502, 'contract');
  return parsed.data;
}

type ResponseOptions<Schema extends z.ZodType> = RequestOptions & { schema: Schema };

export function get<Schema extends z.ZodType>(
  path: `/${string}`,
  { schema, ...options }: ResponseOptions<Schema>,
) {
  return request('GET', path, schema, options);
}

export function post<Schema extends z.ZodType>(
  path: `/${string}`,
  body: unknown,
  { schema, ...options }: ResponseOptions<Schema>,
) {
  return request('POST', path, schema, options, body);
}
