'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { th } from '@/i18n/th';
import { useOnline } from '@/hooks/use-online';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Field, FieldLabel, FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { signIn } from '../action';

export function LoginForm({ onUnlock }: { onUnlock?: () => void }) {
  const router = useRouter();
  const online = useOnline();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !navigator.onLine) return;
    const input = event.currentTarget.elements.namedItem('password') as HTMLInputElement;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await signIn(input.value);
      if (result.ok) {
        if (onUnlock) onUnlock();
        else router.replace('/work');
        return;
      }
      setError(result.message);
    } catch {
      setError(th.requestFailed);
    }
    lock.current = false;
    setBusy(false);
    input.focus();
  }
  return (
    <form className="grid gap-5" onSubmit={submit}>
      {!onUnlock && (
        <div>
          <h1>ยินดีต้อนรับกลับมา</h1>
          <p className="text-muted-foreground">เข้าสู่ระบบเพื่อเปิดพื้นที่ส่วนตัวของคุณ</p>
        </div>
      )}
      <Field>
        <FieldLabel htmlFor="password">{th.password}</FieldLabel>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          readOnly={busy}
          aria-invalid={!!error}
          aria-describedby={error ? 'login-error' : undefined}
        />
        {error && <FieldError id="login-error">{error}</FieldError>}
      </Field>
      {!online && <p role="status">{th.offline}</p>}
      <Button disabled={busy || !online}>
        {busy && <Spinner />}
        {busy ? th.signingIn : th.signIn}
      </Button>
    </form>
  );
}
