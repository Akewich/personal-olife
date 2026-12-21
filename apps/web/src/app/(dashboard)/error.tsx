'use client';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { th } from '@/i18n/th';
export default function WorkspaceError({ retry }: { retry: () => void }) {
  const [busy, startRetry] = useTransition();
  return (
    <Alert>
      <AlertTitle>{th.workspaceUnavailable}</AlertTitle>
      <AlertDescription>
        {th.workspaceUnavailableDetail}
        <Button className="mt-4" disabled={busy} onClick={() => startRetry(retry)}>
          {busy && <Spinner />}
          {th.retry}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
