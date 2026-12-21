'use server';

import { z } from 'zod';
import { th } from '@/i18n/th';
import { readWorkspace } from '@/lib/work/server/api';
import { post } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { requestSchema } from '@/types/work';
import { withAction } from '@/utils/with-action';

export async function saveWork(input: unknown) {
  const result = requestSchema.safeParse(input);
  if (!result.success) return { ok: false as const, message: th.invalidWork };

  return withAction(async () => {
    await post(API_ROUTES.WORK.CHANGES, result.data, { schema: z.null() });
    // Refresh separately so a read failure does not turn a confirmed write into a failed write.
    return readWorkspace().catch(() => null);
  }, async (error) => {
    if (error.status !== 409) return undefined;
    let message = th.staleWork;
    if (error.code === 'replay') message = th.replayMismatch;
    if (error.code === 'goal_removed') message = th.goalRemoved;
    return { ok: false, reason: 'conflict', message, latest: await readWorkspace().catch(() => null) };
  });
}
