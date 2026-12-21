export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; message: string; reason?: 'conflict' | 'unauthorized' | 'unknown'; latest?: T };
