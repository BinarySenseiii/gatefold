import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ResetForm } from '@/features/auth/forms';
import { toSignIn } from '@/lib/address';
import { getAccount } from '@/modules/auth/server';

export const metadata: Metadata = { title: 'Choose a new password' };

export default async function Page() {
  if (!(await getAccount())) redirect(toSignIn({ problem: 'link' }));
  return <ResetForm />;
}
