'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { SearchIcon, X, Trash2, Inbox } from 'lucide-react';
import { LoginForm } from '@/app/(auth)/login/components/login-form';
import { useIsMobile } from '@/hooks/use-mobile';
import { useOnline } from '@/hooks/use-online';
import { useWrite } from '@/hooks/use-write';
import { Button } from './ui/button';
import { Spinner } from './ui/spinner';
import { Input } from './ui/input';
import { Alert, AlertDescription } from './ui/alert';
import { Select, SelectContent, SelectTrigger, SelectItem, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from './ui/dialog';
import { Drawer, DrawerContent, DrawerTitle } from './ui/drawer';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogFooter,
} from './ui/alert-dialog';

export { useOnline, useWrite };

export function WriteStatus({ write }: { write: Omit<ReturnType<typeof useWrite>, 'run'> }) {
  const online = useOnline();
  if (write.locked)
    return (
      <Dialog open>
        <DialogContent
          data-lock=""
          className="z-[80]"
          showCloseButton={false}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogTitle>เซสชันหมดอายุ</DialogTitle>
          <DialogDescription>เข้าสู่ระบบอีกครั้งเพื่อทำรายการเดิมต่อ</DialogDescription>
          <LoginForm onUnlock={write.unlock} />
        </DialogContent>
      </Dialog>
    );
  if (write.retry)
    return (
      <AlertDialog open>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยังไม่ได้ยืนยันผลรายการ</AlertDialogTitle>
            <AlertDialogDescription>
              ส่งคำขอเดิมอีกครั้งด้วยรหัสเดิม ระบบจะบันทึกหากยังไม่ได้รับคำขอ หรือยืนยันผลเดิมโดยไม่สร้างรายการซ้ำ
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Button disabled={write.busy || !online} onClick={write.retry} type="button">
            {write.busy && <Spinner />}
            {online ? 'ตรวจผลและลองอีกครั้ง' : 'รอเชื่อมต่ออินเทอร์เน็ต'}
          </Button>
        </AlertDialogContent>
      </AlertDialog>
    );
  return write.error ? (
    <Alert variant="destructive">
      <AlertDescription>{write.error}</AlertDescription>
    </Alert>
  ) : null;
}

export function Editor({
  title,
  dirty,
  busy,
  onClose,
  children,
}: {
  title: string;
  dirty: boolean;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const mobile = useIsMobile();
  const online = useOnline();
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, [dirty]);
  const [trigger] = useState(() => (typeof document === 'undefined' ? null : document.activeElement));
  function restoreFocus(event: Event) {
    if (trigger instanceof HTMLElement && trigger.isConnected) {
      event.preventDefault();
      requestAnimationFrame(() => trigger.focus());
    }
  }
  function dismiss() {
    if (!busy) {
      if (dirty) setConfirm(true);
      else onClose();
    }
  }
  const body = (
    <>
      {!online && (
        <Alert>
          <AlertDescription>ออฟไลน์ · เชื่อมต่ออินเทอร์เน็ตเพื่อบันทึก</AlertDescription>
        </Alert>
      )}
      {children}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ทิ้งการเปลี่ยนแปลง?</AlertDialogTitle>
            <AlertDialogDescription>ข้อมูลที่แก้ไขยังไม่ได้บันทึกและจะหายไปเมื่อปิด</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>แก้ไขต่อ</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onClose}>
              ทิ้งการเปลี่ยนแปลง
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
  if (mobile)
    return (
      <Drawer
        open
        onOpenChange={(open) => {
          if (!open) dismiss();
        }}
        dismissible={!busy}
        repositionInputs={false}
      >
        <DrawerContent onCloseAutoFocus={restoreFocus} aria-describedby={undefined} className="bg-card">
          <div className="grid min-w-0 gap-4 overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-2">
            <div className="flex items-center justify-between">
              <DrawerTitle>{title}</DrawerTitle>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="ปิด"
                onClick={dismiss}
                disabled={busy}
              >
                <X />
              </Button>
            </div>
            {body}
          </div>
        </DrawerContent>
      </Drawer>
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) dismiss();
      }}
    >
      <DialogContent
        onCloseAutoFocus={restoreFocus}
        aria-describedby={undefined}
        showCloseButton={!busy}
        className="max-h-[90dvh] overflow-y-auto bg-card"
      >
        <DialogTitle>{title}</DialogTitle>
        {body}
      </DialogContent>
    </Dialog>
  );
}

export function DeleteButton({
  label,
  message,
  disabled,
  busy,
  onConfirm,
}: {
  label: string;
  message: string;
  disabled: boolean;
  busy: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-destructive"
          aria-label={label}
          disabled={disabled}
        >
          {busy ? <Spinner /> : <Trash2 />}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>ยืนยันการลบ</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">{message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={disabled} onClick={onConfirm}>
            ลบ
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type Control = { label: string; value: string; onChange: (value: string) => void };
export function Choice({
  label,
  value,
  onChange,
  options,
}: Control & { options: readonly (readonly [string, string])[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="max-w-full min-w-0 data-[size=default]:h-11">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" className="max-w-[min(90vw,30rem)]">
        {options.map(([id, text]) => (
          <SelectItem key={id} value={id} className="min-h-10 wrap-anywhere">
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function Search({ label, value, onChange }: Control) {
  return (
    <div className="relative min-w-0 flex-auto">
      <SearchIcon aria-hidden className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
      <Input
        data-search=""
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="px-10"
      />
      {value && (
        <Button
          className="absolute top-0 right-0"
          size="icon"
          variant="ghost"
          aria-label="ล้างคำค้น"
          onClick={() => onChange('')}
        >
          <X />
        </Button>
      )}
    </div>
  );
}
export function Empty({
  text,
  action,
  onClick,
  disabled,
}: {
  text: string;
  action?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid justify-items-center gap-3 py-9 text-center text-muted-foreground">
      <Inbox aria-hidden className="size-9 text-primary" strokeWidth={1.5} />
      <p>{text}</p>
      {action && onClick && (
        <Button variant="outline" disabled={disabled} onClick={onClick}>
          {action}
        </Button>
      )}
    </div>
  );
}
