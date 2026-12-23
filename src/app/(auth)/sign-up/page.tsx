import type { Metadata } from 'next';
import { SignUpForm } from '@/features/auth/forms';
import { loadSignIn } from '@/lib/address';

export const metadata: Metadata = { title: 'Make an account' };

export default async function Page({ searchParams }: PageProps<'/sign-up'>) {
  const { next } = await loadSignIn(searchParams);
  return <SignUpForm next={next ?? undefined} />;
}
