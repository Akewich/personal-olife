'use server';

import { z } from 'zod';
import { th } from '@/i18n/th';
import { post } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { subscriptionRequest } from '@/types/subscriptions';
import { withAction } from '@/utils/with-action';

export async function saveSubscription(input: unknown) {
  const parsed = subscriptionRequest.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: th.invalidWork };
  return withAction(async () => {
    await post(API_ROUTES.SUBSCRIPTIONS.CHANGES, parsed.data, { schema: z.null() });
  }, (error) => {
    if (error.status === 409) {
      return { ok: false, reason: 'conflict', message: error.code === 'replay' ? th.replayMismatch : th.staleWork };
    }
  });
}
