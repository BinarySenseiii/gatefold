import type { Metadata } from 'next';
import { SignUpForm } from '@/features/auth/forms';

export const metadata: Metadata = { title: 'Make an account' };

export default async function Page({ searchParams }: PageProps<'/sign-up'>) {
  const { next } = await searchParams;
  return <SignUpForm next={typeof next === 'string' ? next : undefined} />;
}
