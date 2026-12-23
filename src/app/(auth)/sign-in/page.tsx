import type { Metadata } from 'next';
import { SignInForm } from '@/features/auth/forms';
import { supabaseEnv } from '@/modules/auth/env';

export const metadata: Metadata = { title: 'Sign in' };

const PROBLEMS: Record<string, string> = {
  link: 'That link has expired or was already used. Sign in, or ask for a new one.',
  google: 'Google sign-in is not ready on this copy of Gatefold. Use your email.',
  none: 'Accounts are not set up on this copy of Gatefold. You can still listen to everything.',
};

const NOTES: Record<string, string> = {
  taste: 'Your picks are kept in your account, so sign in to choose them.',
};

export default async function Page({ searchParams }: PageProps<'/sign-in'>) {
  const { next, problem, why } = await searchParams;
  const trouble = supabaseEnv ? problem : 'none';
  return (
    <SignInForm
      next={typeof next === 'string' ? next : undefined}
      problem={typeof trouble === 'string' ? PROBLEMS[trouble] : undefined}
      note={typeof why === 'string' ? NOTES[why] : undefined}
    />
  );
}
