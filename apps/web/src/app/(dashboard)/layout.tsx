import type { ReactNode } from 'react';
import { DashboardMain, DashboardShell } from '@/components/layout/dashboard-links';

// Each server page verifies the session before reading private data.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell>
      <DashboardMain>{children}</DashboardMain>
    </DashboardShell>
  );
}
