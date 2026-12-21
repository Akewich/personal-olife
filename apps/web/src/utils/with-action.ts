import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { th } from '@/i18n/th';
import type { ActionResult } from '@/lib/action-result';
import { ApiError } from '@/services/api/base';

type Failure<T> = Extract<ActionResult<T>, { ok: false }>;
type ErrorHandler<T> = (error: ApiError) => Failure<T> | undefined | Promise<Failure<T> | undefined>;

export async function withAction<T>(
  run: () => Promise<T>,
  onApiError?: ErrorHandler<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError) {
      const failure = await onApiError?.(error);
      if (failure) return failure;
      if (error.status === 400) return { ok: false, message: th.invalidWork };
      if (error.status === 401) return { ok: false, reason: 'unauthorized', message: th.sessionExpired };
    }
    console.error('Server action failed:', error);
    return { ok: false, reason: 'unknown', message: th.serverError };
  }
}
