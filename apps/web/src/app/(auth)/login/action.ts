'use server';

import { z } from 'zod';
import { th } from '@/i18n/th';
import { openSession } from '@/lib/auth/server/session';
import { post } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { withAction } from '@/utils/with-action';

const loginContract = z.object({ token: z.string().min(1) });

export async function signIn(password: unknown) {
  if (typeof password !== 'string') return { ok: false as const, message: th.invalidPassword };

  return withAction(async () => {
    const { token } = await post(API_ROUTES.AUTH.LOGIN, { password }, { schema: loginContract, auth: false });
    await openSession(token);
  }, (error) => {
    if (error.status === 400 || error.status === 401) return { ok: false, message: th.invalidPassword };
    if (error.status === 429) return { ok: false, message: th.tryAgainLater };
  });
}
