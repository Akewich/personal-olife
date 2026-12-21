import { redirect } from 'next/navigation';
import { hasSession } from '@/lib/auth/server/session';
import { readWorkspace } from '@/lib/work/server/api';
import { WorkBoard } from './components/work-board';

export default async function WorkPage() {
  if (!(await hasSession())) redirect('/login');
  return <WorkBoard workspace={await readWorkspace()} />;
}
