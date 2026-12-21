import { z } from 'zod';

const id = z.uuid();
const version = z.number().int().positive();
export const entryDate = z.iso.date().refine((date) => date >= '1900-01-01' && date <= '9998-12-31');
export const entryKind = z.enum(['income', 'expense']);
export const entryFields = z.object({
  kind: entryKind,
  date: entryDate,
  category: z.string().trim().min(1).max(48),
  note: z.string().trim().max(120),
  amountSatang: z.number().int().min(1).max(999_999_999),
});

const change = z.discriminatedUnion('type', [
  z.object({ type: z.literal('create'), entry: entryFields }),
  z.object({ type: z.literal('update'), id, version, entry: entryFields }),
  z.object({ type: z.literal('delete'), id, version }),
]);

export const financeRange = z.object({ from: entryDate, to: entryDate }).refine(({ from, to }) => from <= to);
export type FinanceRange = z.infer<typeof financeRange>;
export const financeRequest = z.object({ requestId: id, week: entryDate, range: financeRange.optional(), change });
export const financeEntry = entryFields.extend({ id, version });
export type FinanceChange = z.infer<typeof change>;
export type FinanceRequest = z.infer<typeof financeRequest>;
export type FinanceEntry = z.infer<typeof financeEntry>;
export type EntryKind = z.infer<typeof entryKind>;

export function parseBaht(text: string) {
  const match = /^(\d{1,7})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const satang = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return satang > 0 ? satang : null;
}
