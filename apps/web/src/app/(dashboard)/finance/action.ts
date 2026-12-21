'use server';

import { z } from 'zod';
import { th } from '@/i18n/th';
import { readFinanceEntries } from '@/lib/finance/server/api';
import { startOfWeek } from '@/lib/finance/week';
import { post } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { financeRequest } from '@/types/finance';
import { withAction } from '@/utils/with-action';

export async function saveFinance(input: unknown) {
  const parsed = financeRequest.safeParse(input);
  if (!parsed.success) return { ok: false as const, message: th.invalidWork };
  const week = startOfWeek(parsed.data.week);

  const { requestId, change } = parsed.data;
  return withAction(
    async () => {
      await post(API_ROUTES.FINANCE.CHANGES, { requestId, change }, { schema: z.null() });
      return readFinanceEntries(week, parsed.data.range).catch(() => null);
    },
    async (error) => {
      if (error.status !== 409) return undefined;
      const message = error.code === 'replay' ? th.replayMismatch : th.staleWork;
      return {
        ok: false,
        reason: 'conflict',
        message,
        latest: await readFinanceEntries(week, parsed.data.range).catch(() => null),
      };
    },
  );
}
