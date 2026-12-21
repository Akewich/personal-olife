import { redirect } from 'next/navigation';
import { hasSession } from '@/lib/auth/server/session';
import { todayInBangkok } from '@/lib/finance/week';
import { get } from '@/services/api/base';
import { API_ROUTES } from '@/services/api/route';
import { subscriptionsContract } from '@/types/subscriptions';
import { SubscriptionBoard } from './components/subscription-board';

export default async function SubscriptionsPage() {
  if (!(await hasSession())) redirect('/login');
  const subscriptions = await get(API_ROUTES.SUBSCRIPTIONS.LIST, { schema: subscriptionsContract });
  return <SubscriptionBoard subscriptions={subscriptions} today={todayInBangkok()} />;
}
