import { redirect } from 'next/navigation';
import { hasSession } from '@/lib/auth/server/session';
import { readFinanceEntries } from '@/lib/finance/server/api';
import { financeRange } from '@/types/finance';
import { addDays, selectedWeek, startOfWeek, todayInBangkok } from '@/lib/finance/week';
import { FinanceLedger } from './components/finance-ledger';
import { demoEntries } from './demo';

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{
    week?: string | string[];
    from?: string | string[];
    to?: string | string[];
    demo?: string | string[];
  }>;
}) {
  if (!(await hasSession())) redirect('/login');
  const params = await searchParams;
  const today = todayInBangkok();
  const demo = params.demo === '1';
  const range = financeRange.safeParse({ from: params.from, to: params.to }).data;
  const week = selectedWeek(range?.from ?? params.week, today);
  const from = range?.from ?? week;
  const to = range?.to ?? addDays(week, 6);
  const entries = demo
    ? demoEntries(startOfWeek(today)).filter((entry) => from <= entry.date && entry.date <= to)
    : await readFinanceEntries(week, range);
  return (
    <FinanceLedger
      key={`${demo}-${from}-${to}-${!!range}`}
      week={week}
      range={range}
      today={today}
      initialEntries={entries}
      demo={demo}
    />
  );
}
