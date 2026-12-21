'use client';

import { Icon } from '../layout/overview';
import { Popover, PopoverTrigger, PopoverContent } from './popover';
import { Button } from './button';
import { Calendar } from './calendar';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { th } from 'react-day-picker/locale';

export type DateRangeValue = { from: string; to: string };

function calendarDate(value: string) {
  return new Date(`${value}T12:00:00`);
}

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const popoverClass =
  'w-auto max-w-[calc(100vw-16px)] overflow-auto p-0 max-h-[var(--radix-popover-content-available-height)]';
const dateFormat = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' });

export function DatePicker({
  value,
  onChange,
  today,
  label = 'วันเรียกเก็บครั้งถัดไป',
  optional,
}: {
  label?: string;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = value ? calendarDate(value) : undefined;
  const display = selected ? dateFormat.format(selected) : 'ไม่กำหนด';
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" type="button" aria-label={`${label} ${display}`}>
          <Icon name="calendar" />
          {display}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        aria-label={label === 'วันเรียกเก็บครั้งถัดไป' ? 'เลือกวันเรียกเก็บ' : label}
        className={popoverClass}
        align="start"
        sideOffset={8}
      >
        <Calendar
          className="[--cell-size:clamp(34px,11vw,44px)]"
          mode="single"
          required
          locale={th}
          autoFocus
          today={calendarDate(today)}
          defaultMonth={selected ?? calendarDate(today)}
          selected={selected}
          startMonth={new Date(1900, 0)}
          endMonth={new Date(9998, 11)}
          onSelect={(date) => {
            if (!date) return;
            onChange(isoDate(date));
            setOpen(false);
          }}
        />
        {optional && (
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
          >
            ไม่กำหนดวัน
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function DateRangePicker({
  value,
  onChange,
  today,
  label = 'เลือกช่วงวันเรียกเก็บ',
  disabled,
}: {
  label?: string;
  disabled?: boolean;
  value?: DateRangeValue;
  onChange: (value?: DateRangeValue) => void;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>();
  const display = value ? dateFormat.formatRange(calendarDate(value.from), calendarDate(value.to)) : label;

  function apply() {
    if (!draft?.from) return;
    onChange({ from: isoDate(draft.from), to: isoDate(draft.to ?? draft.from) });
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          setDraft(value ? { from: calendarDate(value.from), to: calendarDate(value.to) } : undefined);
        }
        setOpen(nextOpen);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          type="button"
          disabled={disabled}
          aria-label={value ? label + ' ' + display : label}
        >
          <Icon name="calendar" />
          {display}
        </Button>
      </PopoverTrigger>

      <PopoverContent aria-label={label} className={popoverClass} align="start" sideOffset={8}>
        <Calendar
          className="[--cell-size:clamp(34px,11vw,44px)]"
          mode="range"
          startMonth={new Date(1900, 0)}
          endMonth={new Date(9998, 11)}
          resetOnSelect
          locale={th}
          autoFocus
          today={calendarDate(today)}
          defaultMonth={calendarDate(value?.from ?? today)}
          selected={draft}
          onSelect={setDraft}
        />
        <p className="px-3 text-center text-sm text-muted-foreground" aria-live="polite">
          {draft?.from && !draft.to ? 'เลือกวันสิ้นสุด หรือกดใช้เพื่อดูวันเดียว' : 'เลือกวันเริ่มต้นและวันสิ้นสุด'}
        </p>
        <div className="flex justify-between gap-1 p-2">
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              onChange(undefined);
              setOpen(false);
            }}
          >
            ล้างช่วงวันที่
          </Button>
          <Button type="button" disabled={!draft?.from} onClick={apply}>
            ใช้ช่วงวันที่
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
