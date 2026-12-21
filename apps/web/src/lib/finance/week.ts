import { entryDate } from '@/types/finance';

const bangkokDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
});

function utcDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

export function todayInBangkok(now = new Date()) {
  const parts = bangkokDate.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function addDays(value: string, days: number) {
  const date = utcDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().split('T')[0];
}

export function startOfWeek(value: string) {
  const daysSinceMonday = (utcDate(value).getUTCDay() + 6) % 7;
  return addDays(value, -daysSinceMonday);
}

export function selectedWeek(raw: unknown, today: string) {
  const value = entryDate.safeParse(raw);
  return startOfWeek(value.success ? value.data : today);
}
