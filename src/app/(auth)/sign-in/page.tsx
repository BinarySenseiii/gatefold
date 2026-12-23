import type { Metadata } from 'next';
import { SignInForm } from '@/features/auth/forms';
import { loadSignIn } from '@/lib/address';
import { supabaseEnv } from '@/modules/auth/env';

export const metadata: Metadata = { title: 'Sign in' };

const PROBLEMS = {
  link: 'That link has expired or was already used. Sign in, or ask for a new one.',
  google: 'Google sign-in is not ready on this copy of Gatefold. Use your email.',
  none: 'Accounts are not set up on this copy of Gatefold. You can still listen to everything.',
};

const NOTES = {
  taste: 'Your picks are kept in your account, so sign in to choose them.',
};

export default async function Page({ searchParams }: PageProps<'/sign-in'>) {
  const { next, problem, why } = await loadSignIn(searchParams);
  const trouble = supabaseEnv ? problem : 'none';
  return (
    <SignInForm
      next={next ?? undefined}
      problem={trouble ? PROBLEMS[trouble] : undefined}
      note={why ? NOTES[why] : undefined}
    />
  );
}
