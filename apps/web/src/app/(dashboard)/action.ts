'use server';

import { closeSession } from '@/lib/auth/server/session';
import { withAction } from '@/utils/with-action';

export async function signOut() {
  return withAction(closeSession);
}
