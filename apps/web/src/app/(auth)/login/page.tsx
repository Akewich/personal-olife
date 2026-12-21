import { redirect } from 'next/navigation';
import { hasSession } from '@/lib/auth/server/session';
import { LoginForm } from './components/login-form';

export default async function LoginPage() {
  if (await hasSession()) redirect('/work');
  return <LoginForm />;
}
