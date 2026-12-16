import { env } from '@/config/env.config';
import { cookies } from 'next/headers';

export interface ServerFetchOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

export async function serverFetch(
  endpoint: string,
  options: ServerFetchOptions = {},
): Promise<Response> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get('access_token')?.value;

  const { params, headers: customHeaders, ...restOptions } = options;

  const normalizedEndpoint = endpoint.startsWith('/')
    ? endpoint
    : `/${endpoint}`;
  const url = new URL(`${env.NEXT_PUBLIC_BACKEND_URL}${normalizedEndpoint}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.append(key, String(value));
      }
    });
  }

  const headers = new Headers(customHeaders);

  if (!headers.has('Content-Type') && !(restOptions.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return fetch(url.toString(), {
    ...restOptions,
    headers,
  });
}

export const serverApi = {
  get: (endpoint: string, options?: ServerFetchOptions) =>
    serverFetch(endpoint, { ...options, method: 'GET' }),

  post: (endpoint: string, body?: unknown, options?: ServerFetchOptions) =>
    serverFetch(endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: (endpoint: string, body?: unknown, options?: ServerFetchOptions) =>
    serverFetch(endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  patch: (endpoint: string, body?: unknown, options?: ServerFetchOptions) =>
    serverFetch(endpoint, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: (endpoint: string, options?: ServerFetchOptions) =>
    serverFetch(endpoint, { ...options, method: 'DELETE' }),
};
