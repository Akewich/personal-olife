import 'server-only';
import { cookies } from 'next/headers';

export const production = process.env.NODE_ENV === 'production';
export const cookieName = production ? '__Host-olife' : 'olife-dev';

export async function getAccessToken() {
  return (await cookies()).get(cookieName)?.value;
}
