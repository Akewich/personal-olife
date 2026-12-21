'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react';
import { Pie, PieChart } from 'recharts';
import { Overview } from '@/components/layout/overview';
import { Editor, DeleteButton, Choice, Search, Empty, WriteStatus, useWrite } from '@/components/workspace';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChartContainer } from '@/components/ui/chart';
import { DatePicker, DateRangePicker } from '@/components/ui/date-picker';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { th } from '@/i18n/th';
import { addDays, startOfWeek } from '@/lib/finance/week';
import {
  entryDate,
  parseBaht,
  type EntryKind,
  type FinanceRange,
  type FinanceChange,
  type FinanceEntry,
} from '@/types/finance';
import { saveFinance } from '../action';

type Draft = {
  kind: EntryKind;
  date: string;
  amount: string;
  category: string;
  note: string;
  original?: FinanceEntry;
};
type FieldErrors = Partial<Record<'amount' | 'category', string>>;
type Filter = EntryKind | 'all';

const copy = th.finance;
const dateFormat = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const integerFormat = new Intl.NumberFormat('th-TH');

function dateObject(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function money(satang: bigint, showPositive = false) {
  const absolute = satang < 0n ? -satang : satang;
  const sign = satang < 0n ? '−' : showPositive ? '+' : '';
  return `${sign}฿${integerFormat.format(absolute / 100n)}.${String(absolute % 100n).padStart(2, '0')}`;
}

function toDraft(entry: FinanceEntry): Draft {
  return { ...entry, amount: (entry.amountSatang / 100).toFixed(2), original: entry };
}

function financeLink(week: string, demo: boolean) {
  return `/finance?week=${week}${demo ? '&demo=1' : ''}`;
}

export function FinanceLedger({
  week,
  range,
  today,
  initialEntries,
  demo,
}: {
  week: string;
  range?: FinanceRange;
  today: string;
  initialEntries: FinanceEntry[];
  demo: boolean;
}) {
  const router = useRouter();
  const [entries, setEntries] = useState(initialEntries);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, startTransition] = useTransition();
  const [draft, setDraft] = useState<Draft>();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [movedWeek, setMovedWeek] = useState<string>();
  const [conflict, setConflict] = useState(false);
  const latest =
    conflict && draft?.original
      ? entries.find((entry) => entry.id === draft.original?.id && entry.version !== draft.original.version)
      : undefined;
  const amountInput = useRef<HTMLInputElement>(null);
  const categoryInput = useRef<HTMLInputElement>(null);
  const currentWeek = startOfWeek(today);
  const period = range ?? { from: week, to: addDays(week, 6) };
  const includesDate = (date: string) => period.from <= date && date <= period.to;

  useEffect(() => {
    setEntries(initialEntries);
  }, [initialEntries]);

  function syncEntries(data?: FinanceEntry[] | null) {
    if (data) setEntries(data);
    else startTransition(() => router.refresh());
  }

  const write = useWrite<FinanceChange, FinanceEntry[] | null>(
    async (change, requestId) => saveFinance({ requestId, week, range, change }),
    (data, change) => {
      syncEntries(data);
      setDraft(undefined);
      resetFilters();
      setMovedWeek(
        change.type !== 'delete' && !includesDate(change.entry.date)
          ? startOfWeek(change.entry.date)
          : undefined,
      );
    },
    (failure, change) => {
      if (failure.reason !== 'conflict') return;
      syncEntries(failure.latest);
      if (change.type === 'update') {
        setConflict(true);
      }
    },
  );
  const blocked = demo || loading || write.blocked;

  const expenseByCategory = new Map<string, bigint>();
  let income = 0n;
  let expense = 0n;
  for (const entry of entries) {
    const amount = BigInt(entry.amountSatang);
    if (entry.kind === 'income') income += amount;
    else {
      expense += amount;
      expenseByCategory.set(entry.category, (expenseByCategory.get(entry.category) ?? 0n) + amount);
    }
  }
  const breakdown = [...expenseByCategory].sort((left, right) =>
    left[1] === right[1] ? left[0].localeCompare(right[0], 'th') : left[1] > right[1] ? -1 : 1,
  );
  const needle = query.trim().toLocaleLowerCase('th');
  const visibleEntries = entries.filter(
    (entry) =>
      (filter === 'all' || entry.kind === filter) &&
      [entry.category, entry.note].some((text) => text.toLocaleLowerCase('th').includes(needle)),
  );
  if (sort === 'oldest') visibleEntries.sort((a, b) => a.date.localeCompare(b.date));
  if (sort === 'highest') visibleEntries.sort((a, b) => b.amountSatang - a.amountSatang);
  if (sort === 'lowest') visibleEntries.sort((a, b) => a.amountSatang - b.amountSatang);
  const previousWeek = addDays(week, -7);
  const nextWeek = addDays(week, 7);
  function selectRange(next?: FinanceRange) {
    if (!next) return navigate(currentWeek);
    const query = new URLSearchParams({ from: next.from, to: next.to });
    if (demo) query.set('demo', '1');
    startTransition(() => router.push('/finance?' + query.toString(), { scroll: false }));
  }

  const blank: Draft = {
    kind: 'expense',
    date: includesDate(today) ? today : period.from,
    amount: '',
    category: '',
    note: '',
  };
  const original = draft?.original ? toDraft(draft.original) : blank;
  const dirty =
    !!draft &&
    (draft.kind !== original.kind ||
      draft.date !== original.date ||
      draft.amount !== original.amount ||
      draft.category !== original.category ||
      draft.note !== original.note);

  function resetFilters() {
    setQuery('');
    setFilter('all');
  }

  function navigate(destination: string) {
    startTransition(() => router.push(financeLink(destination, demo), { scroll: false }));
  }

  function open(next: Draft) {
    if (demo) return;
    write.clear();
    setDraft(next);
    setErrors({});
    setMovedWeek(undefined);
    setConflict(false);
  }

  function close() {
    setDraft(undefined);
    write.clear();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || conflict || blocked) return;
    const amountSatang = parseBaht(draft.amount);
    const category = draft.category.trim();
    const nextErrors: FieldErrors = {};
    if (amountSatang === null) nextErrors.amount = copy.amountError;
    if (!category) nextErrors.category = copy.categoryError;
    setErrors(nextErrors);
    if (amountSatang === null) {
      amountInput.current?.focus();
      return;
    }
    if (!category) {
      categoryInput.current?.focus();
      return;
    }
    const entry = { kind: draft.kind, date: draft.date, note: draft.note.trim(), category, amountSatang };
    write.run(
      draft.original
        ? { type: 'update', id: draft.original.id, version: draft.original.version, entry }
        : { type: 'create', entry },
    );
  }

  function rebaseDraft() {
    if (!latest || !draft?.original) return;
    const current = toDraft(latest);
    const original = toDraft(draft.original);
    open({
      ...current,
      kind: draft.kind === original.kind ? current.kind : draft.kind,
      date: draft.date === original.date ? current.date : draft.date,
      amount: draft.amount === original.amount ? current.amount : draft.amount,
      category: draft.category === original.category ? current.category : draft.category,
      note: draft.note === original.note ? current.note : draft.note,
    });
  }

  function actions(entry: FinanceEntry) {
    const title = entry.note || entry.category;
    return (
      <div className="flex justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          aria-label={copy.editLabel(title)}
          disabled={blocked}
          onClick={() => open(toDraft(entry))}
        >
          <Pencil />
        </Button>
        <DeleteButton
          label={copy.deleteLabel(title)}
          message={`${copy.confirmDelete(title)} ยอดรวมช่วงนี้จะเปลี่ยนและกู้คืนรายการไม่ได้`}
          disabled={blocked}
          busy={write.pending === entry.id}
          onConfirm={() => write.run({ type: 'delete', id: entry.id, version: entry.version }, entry.id)}
        />
      </div>
    );
  }

  return (
    <div className="board">
      <header className="board-heading">
        <h1>{copy.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {demo ? (
            <Button asChild variant="outline">
              <Link href="/finance">{copy.exitDemo}</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost">
                <Link href="/finance?demo=1">{copy.demo}</Link>
              </Button>
              <Button data-create="" disabled={blocked} onClick={() => open(blank)}>
                <Plus />
                {copy.add}
              </Button>
            </>
          )}
        </div>
      </header>
      {demo && (
        <Alert>
          <AlertTitle>{copy.demoLabel}</AlertTitle>
          <AlertDescription>{copy.demoDetail}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <DateRangePicker
            value={period}
            label="เลือกช่วงวันที่"
            today={today}
            onChange={selectRange}
            disabled={loading || write.busy}
          />
          {loading && (
            <span role="status" className="flex items-center gap-2 text-sm">
              <Spinner />
              กำลังโหลดรายการ
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={loading || write.busy}
            onClick={() => selectRange({ from: today, to: today })}
          >
            วันนี้
          </Button>
          <Button
            variant="ghost"
            disabled={loading || write.busy}
            onClick={() => {
              const from = today.slice(0, 7) + '-01';
              const next = addDays(from, 32).slice(0, 7) + '-01';
              selectRange({ from, to: addDays(next, -1) });
            }}
          >
            เดือนนี้
          </Button>
          <Button
            variant="ghost"
            disabled={loading || write.busy || (!range && week === currentWeek)}
            aria-current={!range && week === currentWeek ? 'date' : undefined}
            onClick={() => navigate(currentWeek)}
          >
            {copy.currentWeek}
          </Button>
          {!range && (
            <>
              <Button
                variant="outline"
                size="icon"
                aria-label={copy.previousWeek}
                disabled={loading || write.busy || !entryDate.safeParse(previousWeek).success}
                onClick={() => navigate(previousWeek)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={copy.nextWeek}
                disabled={loading || write.busy || !entryDate.safeParse(nextWeek).success}
                onClick={() => navigate(nextWeek)}
              >
                <ChevronRight />
              </Button>
            </>
          )}
        </div>
      </div>
      <Overview
        items={[
          { label: copy.net, value: money(income - expense), icon: 'finance' },
          { label: copy.income, value: money(income), icon: 'income' },
          { label: copy.expense, value: money(expense), icon: 'expense' },
        ]}
      />
      {movedWeek && (
        <Alert role="status">
          <AlertTitle className="line-clamp-none">{copy.moved}</AlertTitle>
          <AlertDescription>
            <Link className="text-primary underline" href={financeLink(movedWeek, false)}>
              {copy.viewMoved}
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {!draft && <WriteStatus write={write} />}
      {draft && (
        <Editor title={draft.original ? copy.edit : copy.add} dirty={dirty} busy={write.busy} onClose={close}>
          <WriteStatus write={write} />
          <form noValidate onSubmit={submit}>
            <fieldset disabled={write.busy} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel asChild>
                  <span>{copy.type}</span>
                </FieldLabel>
                <Choice
                  label={copy.type}
                  value={draft.kind}
                  options={[
                    ['expense', copy.expense],
                    ['income', copy.income],
                  ]}
                  onChange={(kind) => setDraft({ ...draft, kind: kind === 'income' ? 'income' : 'expense' })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="finance-amount">{copy.amount}</FieldLabel>
                <Input
                  id="finance-amount"
                  ref={amountInput}
                  autoFocus
                  inputMode="decimal"
                  required
                  value={draft.amount}
                  maxLength={10}
                  aria-invalid={!!errors.amount}
                  aria-describedby={errors.amount ? 'amount-error' : undefined}
                  onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
                />
                <FieldError id="amount-error">{errors.amount}</FieldError>
              </Field>
              <Field>
                <FieldLabel asChild>
                  <span>{copy.date}</span>
                </FieldLabel>
                <DatePicker
                  label={copy.date}
                  today={today}
                  value={draft.date}
                  onChange={(date) => setDraft({ ...draft, date })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="finance-category">{copy.category}</FieldLabel>
                <Input
                  id="finance-category"
                  ref={categoryInput}
                  required
                  value={draft.category}
                  maxLength={48}
                  list="finance-categories"
                  aria-invalid={!!errors.category}
                  aria-describedby={errors.category ? 'category-error' : undefined}
                  onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                />
                <datalist id="finance-categories">
                  {(draft.kind === 'income' ? copy.incomeCategories : copy.expenseCategories).map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                <FieldError id="category-error">{errors.category}</FieldError>
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="finance-note">{copy.note}</FieldLabel>
                <Input
                  id="finance-note"
                  value={draft.note}
                  maxLength={120}
                  onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                />
              </Field>
              {conflict && (
                <Alert className="sm:col-span-2">
                  <AlertDescription className="wrap-anywhere">
                    {latest ? (
                      <>
                        <span>
                          {th.latest} · {dateFormat.format(dateObject(latest.date))} · {copy[latest.kind]} ·{' '}
                          {latest.category}
                          {latest.note && ` · ${latest.note}`} · {money(BigInt(latest.amountSatang))}
                        </span>
                        <Button type="button" variant="outline" onClick={rebaseDraft}>
                          {th.useLatest}
                        </Button>
                      </>
                    ) : (
                      copy.entryUnavailable
                    )}
                  </AlertDescription>
                </Alert>
              )}
              <Button type="submit" className="sm:col-span-2" disabled={blocked || conflict}>
                {write.busy && <Spinner />}
                {write.busy ? th.saving : th.save}
              </Button>
            </fieldset>
          </form>
        </Editor>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <Card role="region" aria-labelledby="ledger-heading" className="min-w-0 gap-4 p-4 sm:p-6">
          <h2 id="ledger-heading">{copy.entries}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-0 flex-[1_1_13rem]">
              <Search label="ค้นหาหมวดหมู่หรือรายละเอียด" value={query} onChange={setQuery} />
            </div>
            <Choice
              label={copy.filter}
              value={filter}
              onChange={(value) => setFilter(value as Filter)}
              options={[
                ['all', copy.all],
                ['income', copy.income],
                ['expense', copy.expense],
              ]}
            />
            <Choice
              label="เรียงรายการ"
              value={sort}
              onChange={setSort}
              options={[
                ['newest', 'ล่าสุดก่อน'],
                ['oldest', 'เก่าสุดก่อน'],
                ['highest', 'ยอดมากก่อน'],
                ['lowest', 'ยอดน้อยก่อน'],
              ]}
            />
          </div>
          {!visibleEntries.length ? (
            entries.length ? (
              <Empty
                text={needle ? 'ไม่พบรายการที่ค้นหา' : copy.noFiltered}
                action="ล้างตัวกรอง"
                onClick={resetFilters}
              />
            ) : (
              <Empty
                text={copy.noEntries}
                action={demo ? copy.currentWeek : copy.add}
                onClick={() => (demo ? navigate(currentWeek) : open(blank))}
                disabled={demo ? loading : blocked}
              />
            )
          ) : (
            <>
              <div className="hidden md:block">
                <Table aria-labelledby="ledger-heading" className="table-fixed">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-20">{copy.date}</TableHead>
                      <TableHead>รายการ</TableHead>
                      <TableHead className="w-36 text-right">{copy.amount}</TableHead>
                      {!demo && (
                        <TableHead className="w-28">
                          <span className="sr-only">จัดการ</span>
                        </TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <time dateTime={entry.date}>{dateFormat.format(dateObject(entry.date))}</time>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <EntryTitle entry={entry} />
                        </TableCell>
                        <TableCell className="text-right">
                          <EntryAmount entry={entry} />
                        </TableCell>
                        {!demo && <TableCell>{actions(entry)}</TableCell>}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <ul className="grid gap-3 md:hidden">
                {visibleEntries.map((entry) => (
                  <li key={entry.id}>
                    <Card className="gap-2 p-3 text-sm shadow-none">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <time className="text-muted-foreground" dateTime={entry.date}>
                          {dateFormat.format(dateObject(entry.date))}
                        </time>
                        <EntryAmount entry={entry} />
                      </div>
                      <EntryTitle entry={entry} />
                      {!demo && actions(entry)}
                    </Card>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
        <Card role="region" aria-labelledby="breakdown-heading" className="min-w-0 gap-4 p-4 sm:p-6">
          <div>
            <h2 id="breakdown-heading">{copy.breakdown}</h2>
            <p className="text-sm text-muted-foreground">ยอดรวมตามวันที่เลือกก่อนกรองรายการ</p>
          </div>
          {breakdown.length ? <ExpenseChart breakdown={breakdown} /> : <Empty text={copy.noExpenses} />}
        </Card>
      </div>
    </div>
  );
}

function EntryTitle({ entry }: { entry: FinanceEntry }) {
  return (
    <div className="wrap-anywhere">
      <strong className="font-medium">{entry.note || entry.category}</strong>
      <p className="text-sm text-muted-foreground">
        {copy[entry.kind]}
        {entry.note && ` · ${entry.category}`}
      </p>
    </div>
  );
}

function EntryAmount({ entry }: { entry: FinanceEntry }) {
  const amount = BigInt(entry.amountSatang);
  return (
    <span className="font-medium tabular-nums">
      {entry.kind === 'income' ? (
        <span className="text-emerald-700 dark:text-emerald-400">{money(amount, true)}</span>
      ) : (
        money(-amount)
      )}
    </span>
  );
}

function ExpenseChart({ breakdown }: { breakdown: [string, bigint][] }) {
  const data = breakdown.map(([category, total], index) => ({
    category,
    amount: Number(total),
    label: money(total),
    fill: `var(--chart-${(index % 5) + 1})`,
  }));
  return (
    <>
      <ChartContainer
        config={{ amount: { label: copy.expense } }}
        aria-hidden="true"
        className="mx-auto aspect-square w-full max-w-44"
      >
        <PieChart accessibilityLayer={false}>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="category"
            innerRadius="63%"
            outerRadius="96%"
            stroke="var(--card)"
            isAnimationActive={false}
          />
        </PieChart>
      </ChartContainer>
      <ul className="grid gap-3 text-sm">
        {data.map(({ category, label, fill }) => (
          <li key={category} className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 wrap-anywhere">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: fill }} />
              {category}
            </span>
            <strong className="font-medium tabular-nums">{label}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}
