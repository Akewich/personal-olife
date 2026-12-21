import type { ReactNode } from 'react';
import { Brand } from '@/components/layout/brand';
import { Orbit } from '@/components/layout/overview';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <main className="entry">
    <div className="welcome"><Orbit/><strong>จัดวันของคุณ<br/>ให้ลงตัว</strong><p>งาน เป้าหมาย และการเงินในที่เดียว</p></div>
    <div className="login"><Brand />{children}</div>
  </main>;
}
