import 'server-only';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { ApiError, get } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { cookieName, getAccessToken, production } from './cookies';

const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: production, path: '/' } as const;

export async function hasSession() {
  if (!(await getAccessToken())) return false;
  try {
    await get(API_ROUTES.AUTH.SESSION, { schema: z.null() });
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return false;
    throw error;
  }
}

export async function openSession(token: string) {
  (await cookies()).set(cookieName, token, { ...cookieOptions, maxAge: 12 * 60 * 60 });
}

export async function closeSession() {
  (await cookies()).set(cookieName, '', { ...cookieOptions, expires: new Date(0) });
}
