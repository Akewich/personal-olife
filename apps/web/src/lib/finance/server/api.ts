import 'server-only';
import type { FinanceRange } from '@/types/finance';
import { get } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { financeEntriesContract } from '@/types/finance/contracts';

export function readFinanceEntries(week: string, range?: FinanceRange) {
  return get(API_ROUTES.FINANCE.LEDGER, {
    schema: financeEntriesContract,
    params: range ? { start: range.from, end: range.to } : { week },
  });
}
