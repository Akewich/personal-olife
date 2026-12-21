'use client';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { ActionResult } from '@/lib/action-result';
import { useOnline } from './use-online';

export function useWrite<C, T>(
  send: (change: C, requestId: string) => Promise<ActionResult<T>>,
  success: (data: T, change: C) => void,
  failure: (error: Extract<ActionResult<T>, { ok: false }>, change: C) => void,
) {
  type Attempt = { change: C; id: string; key: string };
  const active = useRef(false);
  const online = useOnline();
  const [pending, setPending] = useState<string>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState<Attempt>();
  const [locked, setLocked] = useState(false);
  useEffect(() => {
    if (!pending && !retry) return;
    const prevent = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', prevent);
    return () => window.removeEventListener('beforeunload', prevent);
  }, [pending, retry]);

  async function submit(attempt: Attempt) {
    if (active.current || !navigator.onLine || locked) return;
    active.current = true;
    setPending(attempt.key);
    setError('');
    const { change, id } = attempt;
    try {
      const result: ActionResult<T> = await send(change, id).catch(() => ({
        ok: false as const,
        reason: 'unknown' as const,
        message: 'ยังไม่ได้รับผลการบันทึก',
      }));
      if (!result.ok && (result.reason === 'unknown' || result.reason === 'unauthorized')) {
        setRetry(attempt);
        setLocked(result.reason === 'unauthorized');
        if (result.reason === 'unknown') toast.error('ยังยืนยันผลไม่ได้');
        return;
      }
      setRetry(undefined);
      if (result.ok) {
        success(result.data, change);
        toast.success(
          attempt.key.startsWith('toggle-') || attempt.key === 'save' ? 'บันทึกแล้ว' : 'ลบรายการแล้ว',
        );
      } else {
        setError(result.message);
        toast.error(result.message);
        failure(result, change);
      }
    } finally {
      active.current = false;
      setPending(undefined);
    }
  }
  return {
    pending,
    busy: !!pending,
    blocked: !!pending || !online || !!retry,
    error,
    clear: () => setError(''),
    locked,
    unlock: () => setLocked(false),
    retry: retry ? () => void submit(retry) : undefined,
    run(change: C, key = 'save') {
      if (!retry) void submit({ change, id: crypto.randomUUID(), key });
    },
  };
}
