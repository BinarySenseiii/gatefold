import type { Metadata } from 'next';
import { SignInForm } from '@/features/auth/forms';

export const metadata: Metadata = { title: 'Sign in' };

const PROBLEMS: Record<string, string> = {
  link: 'That link has expired or was already used. Sign in, or ask for a new one.',
  google: 'Google sign-in is not ready on this copy of Gatefold. Use your email.',
};

export default async function Page({ searchParams }: PageProps<'/sign-in'>) {
  const { next, problem } = await searchParams;
  return (
    <SignInForm
      next={typeof next === 'string' ? next : undefined}
      problem={typeof problem === 'string' ? PROBLEMS[problem] : undefined}
    />
  );
}
