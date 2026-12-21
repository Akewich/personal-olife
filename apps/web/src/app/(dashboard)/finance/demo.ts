import { addDays } from '@/lib/finance/week';
import type { FinanceEntry } from '@/types/finance';

export function demoEntries(week: string): FinanceEntry[] {
  return [
    { id: 'demo-7', version: 1, kind: 'expense', date: addDays(week, 5), category: 'ของใช้', note: 'ของเข้าบ้าน', amountSatang: 54800 },
    { id: 'demo-6', version: 1, kind: 'expense', date: addDays(week, 4), category: 'อาหารและเครื่องดื่ม', note: 'มื้อเย็นวันศุกร์', amountSatang: 32000 },
    { id: 'demo-5', version: 1, kind: 'income', date: addDays(week, 3), category: 'งานเสริม', note: 'ค่าทำเว็บไซต์', amountSatang: 420000 },
    { id: 'demo-4', version: 1, kind: 'expense', date: addDays(week, 2), category: 'เดินทาง', note: 'เติมเงินบัตรรถไฟฟ้า', amountSatang: 30000 },
    { id: 'demo-3', version: 1, kind: 'expense', date: addDays(week, 1), category: 'ค่าบริการ', note: 'ค่าอินเทอร์เน็ตบ้าน', amountSatang: 59900 },
    { id: 'demo-2', version: 1, kind: 'expense', date: week, category: 'อาหารและเครื่องดื่ม', note: 'อาหารกลางวัน', amountSatang: 9500 },
    { id: 'demo-1', version: 1, kind: 'income', date: week, category: 'เงินเดือน', note: 'เงินเดือน', amountSatang: 2850000 },
  ];
}
