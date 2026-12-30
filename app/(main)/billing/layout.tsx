import { redirect } from 'next/navigation';
import { PAYMENTS_ENABLED } from '@/lib/features';

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  if (!PAYMENTS_ENABLED) redirect('/profile');
  return children;
}
