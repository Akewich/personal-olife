'use client';

import { Pencil, Plus, RefreshCw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';
import { Overview } from '@/components/layout/overview';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePicker, DateRangePicker, type DateRangeValue } from '@/components/ui/date-picker';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import {
  Choice,
  DeleteButton,
  Editor,
  Empty,
  Search,
  WriteStatus,
  useOnline,
  useWrite,
} from '@/components/workspace';
import { addDays } from '@/lib/finance/week';
import { parseBaht } from '@/types/finance';
import type { Subscription, SubscriptionChange } from '@/types/subscriptions';
import { saveSubscription } from '../action';

const money = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' });
const dates = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'UTC' });
const cycles = { monthly: 'รายเดือน', yearly: 'รายปี' };

function makeDraft(today: string, original?: Subscription) {
  return {
    original,
    name: original?.name ?? '',
    amount: original ? String(original.amountSatang / 100) : '',
    cycle: original?.cycle ?? 'monthly',
    nextBillDate: original?.nextBillDate ?? today,
  };
}

type Draft = ReturnType<typeof makeDraft>;

export function SubscriptionBoard({
  subscriptions,
  today,
}: {
  subscriptions: Subscription[];
  today: string;
}) {
  const router = useRouter();
  const online = useOnline();
  const [range, setRange] = useState<DateRangeValue>();
  const [query, setQuery] = useState('');
  const [cycle, setCycle] = useState('all');
  const [sort, setSort] = useState('date');
  const [draft, setDraft] = useState<Draft>();
  const [validated, setValidated] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [refreshing, startRefresh] = useTransition();

  function refresh() {
    startRefresh(() => router.refresh());
  }

  const write = useWrite<SubscriptionChange, void>(
    (change, requestId) => saveSubscription({ requestId, change }),
    () => {
      setDraft(undefined);
      refresh();
    },
    (failure, change) => {
      if (failure.reason === 'conflict') {
        setConflict(change.type === 'update');
        refresh();
      }
    },
  );
  const blocked = write.blocked || refreshing || !online;
  const latest = conflict ? subscriptions.find((item) => item.id === draft?.original?.id) : undefined;
  const dirty = draft && JSON.stringify(draft) !== JSON.stringify(makeDraft(today, draft.original));
  const nameError = validated && !draft?.name.trim();
  const amountError = validated && !parseBaht(draft?.amount ?? '');
  const endDate = addDays(today, 29);
  const search = query.trim().toLowerCase();
  const visible = subscriptions.filter(
    (item) =>
      item.name.toLowerCase().includes(search) &&
      (cycle === 'all' || cycle === item.cycle) &&
      (!range || (range.from <= item.nextBillDate && item.nextBillDate <= range.to)),
  );
  if (sort === 'high') visible.sort((a, b) => b.amountSatang - a.amountSatang);
  if (sort === 'low') visible.sort((a, b) => a.amountSatang - b.amountSatang);

  function clearFilters() {
    setRange(undefined);
    setQuery('');
    setCycle('all');
  }

  function open(original?: Subscription) {
    write.clear();
    setValidated(false);
    setConflict(false);
    setDraft(makeDraft(today, original));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || blocked || conflict) return;
    const amountSatang = parseBaht(draft.amount);
    const name = draft.name.trim();
    if (!amountSatang || !name) {
      setValidated(true);
      event.currentTarget
        .querySelector<HTMLInputElement>(!name ? '#service-name' : '#service-price')
        ?.focus();
      return;
    }
    const subscription = { name, amountSatang, cycle: draft.cycle, nextBillDate: draft.nextBillDate };
    const original = draft.original;
    write.run(
      original
        ? { type: 'update', subscription, id: original.id, version: original.version }
        : { type: 'create', subscription },
    );
  }

  const status = (
    <>
      <WriteStatus write={write} />
      {refreshing && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Spinner />
          กำลังโหลดข้อมูลล่าสุด…
        </p>
      )}
    </>
  );

  return (
    <div className="board">
      <header className="board-heading">
        <h1>Subscription</h1>
        <Button data-create="" disabled={blocked} onClick={() => open()}>
          <Plus />
          เพิ่ม Subscription
        </Button>
      </header>

      <Overview
        items={[
          { label: 'บริการทั้งหมด', value: subscriptions.length, icon: 'subscriptions' },
          {
            label: 'บิลใน 30 วัน',
            value: subscriptions.filter((item) => item.nextBillDate >= today && item.nextBillDate <= endDate)
              .length,
            icon: 'calendar',
          },
          {
            label: 'เลยวันเรียกเก็บ',
            value: subscriptions.filter((item) => item.nextBillDate < today).length,
            icon: 'expense',
          },
        ]}
      />

      {draft ? (
        <Editor
          title={draft.original ? 'แก้ไข Subscription' : 'เพิ่ม Subscription'}
          dirty={!!dirty}
          busy={write.busy}
          onClose={() => {
            setDraft(undefined);
            write.clear();
          }}
        >
          {status}
          {conflict && !refreshing && (
            <Alert>
              <AlertDescription className="min-w-0 gap-3 wrap-anywhere">
                {latest && latest.version !== draft.original?.version ? (
                  <>
                    <p>
                      ข้อมูลล่าสุดของ {latest.name} · {money.format(latest.amountSatang / 100)}{' '}
                      {cycles[latest.cycle]} · {dates.format(new Date(latest.nextBillDate))}
                    </p>
                    <Button variant="outline" disabled={blocked} onClick={() => open(latest)}>
                      ใช้ข้อมูลล่าสุดแทนร่าง
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={blocked}
                      onClick={() => {
                        const original = makeDraft(today, draft.original);
                        const current = makeDraft(today, latest);
                        setDraft({
                          ...current,
                          name: draft.name === original.name ? current.name : draft.name,
                          amount: draft.amount === original.amount ? current.amount : draft.amount,
                          cycle: draft.cycle === original.cycle ? current.cycle : draft.cycle,
                          nextBillDate:
                            draft.nextBillDate === original.nextBillDate
                              ? current.nextBillDate
                              : draft.nextBillDate,
                        });
                        setConflict(false);
                        write.clear();
                      }}
                    >
                      ตรวจแล้ว แก้ร่างต่อ
                    </Button>
                  </>
                ) : (
                  <>
                    <p>{latest ? 'ยังไม่ได้รับข้อมูลเวอร์ชันใหม่' : 'ไม่พบรายการนี้ อาจถูกลบแล้ว'}</p>
                    <Button variant="outline" disabled={blocked} onClick={refresh}>
                      <RefreshCw />
                      โหลดข้อมูลล่าสุด
                    </Button>
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}
          <form onSubmit={submit} noValidate>
            <fieldset className="grid min-w-0 gap-5" disabled={write.blocked}>
              <Field>
                <FieldLabel htmlFor="service-name">ชื่อบริการ</FieldLabel>
                <Input
                  id="service-name"
                  required
                  autoFocus
                  maxLength={120}
                  value={draft.name}
                  aria-invalid={nameError}
                  aria-describedby={nameError ? 'service-name-error' : undefined}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
                {nameError && <FieldError id="service-name-error">กรอกชื่อบริการ</FieldError>}
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="service-price">ค่าบริการ (บาท)</FieldLabel>
                  <Input
                    id="service-price"
                    required
                    inputMode="decimal"
                    value={draft.amount}
                    aria-invalid={amountError}
                    aria-describedby={amountError ? 'service-price-error' : undefined}
                    onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
                  />
                  {amountError && (
                    <FieldError id="service-price-error">
                      กรอก 0.01 ถึง 9999999.99 บาท ทศนิยมไม่เกิน 2 ตำแหน่ง
                    </FieldError>
                  )}
                </Field>
                <Field>
                  <span className="text-sm font-medium">รอบบิล</span>
                  <Choice
                    label="รอบบิล"
                    value={draft.cycle}
                    options={[
                      ['monthly', cycles.monthly],
                      ['yearly', cycles.yearly],
                    ]}
                    onChange={(value) =>
                      setDraft({ ...draft, cycle: value === 'yearly' ? 'yearly' : 'monthly' })
                    }
                  />
                </Field>
              </div>
              <Field>
                <span className="text-sm font-medium">วันเรียกเก็บครั้งถัดไป</span>
                <DatePicker
                  value={draft.nextBillDate}
                  today={today}
                  onChange={(nextBillDate) => setDraft({ ...draft, nextBillDate })}
                />
              </Field>
              <Button type="submit" disabled={blocked || conflict}>
                {write.busy ? (
                  <>
                    <Spinner />
                    กำลังบันทึก…
                  </>
                ) : (
                  'บันทึก'
                )}
              </Button>
            </fieldset>
          </form>
        </Editor>
      ) : (
        status
      )}

      <Card className="min-w-0 gap-4 p-4 sm:p-6" aria-labelledby="subscriptions-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="subscriptions-heading">รอบบิล</h2>
          <span className="text-sm text-muted-foreground" role="status">
            แสดง {visible.length} จาก {subscriptions.length} บริการ
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Search label="ค้นหาชื่อบริการ" value={query} onChange={setQuery} />
          <Choice
            label="กรองรอบบิล"
            value={cycle}
            onChange={setCycle}
            options={[
              ['all', 'ทุกรอบบิล'],
              ['monthly', cycles.monthly],
              ['yearly', cycles.yearly],
            ]}
          />
          <Choice
            label="เรียงตาม"
            value={sort}
            onChange={setSort}
            options={[
              ['date', 'วันเรียกเก็บ'],
              ['high', 'ราคาสูงสุดก่อน'],
              ['low', 'ราคาต่ำสุดก่อน'],
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker value={range} today={today} onChange={setRange} />
          <Button
            variant="outline"
            aria-pressed={range?.from === today && range.to === endDate}
            onClick={() => setRange({ from: today, to: endDate })}
          >
            30 วันข้างหน้า
          </Button>
          {range && (
            <Button variant="ghost" onClick={() => setRange(undefined)}>
              ดูทั้งหมด
            </Button>
          )}
        </div>
        {visible.length > 0 ? (
          <ul className="divide-y">
            {visible.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 py-4 last:pb-0">
                <span
                  className="hidden size-10 place-items-center rounded-full bg-primary/10 font-medium text-primary sm:grid"
                  aria-hidden="true"
                >
                  {Array.from(item.name)[0]}
                </span>
                <div className="min-w-0 flex-[1_1_9rem] wrap-anywhere">
                  <strong className="font-medium">{item.name}</strong>
                  <div className="text-sm text-muted-foreground">
                    <time dateTime={item.nextBillDate}>{dates.format(new Date(item.nextBillDate))}</time>
                    {item.nextBillDate < today && <span className="text-destructive"> · เลยวันเรียกเก็บ</span>}
                  </div>
                </div>
                <div className="min-w-0 wrap-anywhere sm:text-right">
                  <strong className="font-medium tabular-nums">
                    {money.format(item.amountSatang / 100)}
                  </strong>
                  <div className="text-sm text-muted-foreground">{cycles[item.cycle]}</div>
                </div>
                <div className="ml-auto flex gap-1">
                  <Button
                    variant="ghost"
                    disabled={blocked}
                    aria-label={`แก้ไข ${item.name}`}
                    onClick={() => open(item)}
                  >
                    <Pencil />
                    แก้ไข
                  </Button>
                  <DeleteButton
                    label={`ลบ ${item.name}`}
                    message={`ลบ «${item.name}» ออกจากรายการถาวร การลบนี้จะไม่ยกเลิกบริการกับผู้ให้บริการ`}
                    disabled={blocked}
                    busy={write.pending === item.id}
                    onConfirm={() =>
                      write.run({ type: 'delete', id: item.id, version: item.version }, item.id)
                    }
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : subscriptions.length ? (
          <Empty
            text={range && !search && cycle === 'all' ? 'ไม่มีบิลในช่วงวันที่นี้' : 'ไม่พบบริการที่ตรงกับตัวกรอง'}
            action="ล้างตัวกรอง"
            onClick={clearFilters}
          />
        ) : (
          <Empty text="ยังไม่มี Subscription" action="เพิ่มบริการแรก" onClick={() => open()} disabled={blocked} />
        )}
      </Card>
    </div>
  );
}
