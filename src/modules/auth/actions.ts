'use server';

import type { AuthError } from '@supabase/supabase-js';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { safeNext } from './next-path';
import { getAccount, getSupabase } from './server';

export type FormState = {
  /** `done` means signed in, for a form that stays where it is. */
  status: 'idle' | 'error' | 'sent' | 'done';
  message?: string;
  fields?: Partial<Record<string, string>>;
  values?: Record<string, string>;
};

const NEXT_COOKIE = 'gf-auth-next';
const NOT_CONFIGURED =
  'Accounts are not set up on this copy of Gatefold. You can still listen to everything.';

const email = z.email('Enter an email address like name@example.com');
const newPassword = z
  .string()
  .min(10, 'Use at least 10 characters')
  .max(72, 'Use 72 characters or fewer');
const name = z.string().trim().min(1, 'Enter a name').max(60, 'Use 60 characters or fewer');

function read<T extends z.ZodType>(schema: T, form: FormData) {
  const raw = Object.fromEntries(form) as Record<string, string>;
  const parsed = schema.safeParse(raw);
  const values: Record<string, string> = { email: raw.email ?? '', name: raw.name ?? '' };
  if (parsed.success) return { ok: true as const, data: parsed.data as z.infer<T>, values };
  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
  return { ok: false as const, state: { status: 'error', fields, values } satisfies FormState };
}

function explain(error: AuthError): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'That email and password do not match an account.';
    case 'email_not_confirmed':
      return 'Confirm your email first. The link is in the message we sent when you signed up.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many tries in a short time. Wait a few minutes and try again.';
    case 'weak_password':
      return 'That password is too easy to guess. Try a longer one.';
    case 'same_password':
      return 'Choose a password you have not used here before.';
    case 'signup_disabled':
      return 'This copy of Gatefold is not taking new accounts.';
    default:
      return 'The account service did not accept that. Try again in a moment.';
  }
}

async function origin() {
  const list = await headers();
  const host = list.get('x-forwarded-host') ?? list.get('host') ?? 'localhost:3000';
  const protocol =
    list.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https');
  return process.env.NEXT_PUBLIC_SITE_URL ?? `${protocol}://${host}`;
}

/** Remembered in a cookie because Supabase drops unlisted redirect URLs. */
async function rememberNext(path: string) {
  (await cookies()).set(NEXT_COOKIE, path, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 3600,
    path: '/',
  });
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const input = read(z.object({ email, password: z.string().min(1, 'Enter your password') }), form);
  if (!input.ok) return input.state;
  const supabase = await getSupabase();
  if (!supabase) return { status: 'error', message: NOT_CONFIGURED, values: input.values };
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) return { status: 'error', message: explain(error), values: input.values };
  if (form.has('stay')) return { status: 'done' };
  redirect(safeNext(form.get('next')));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const input = read(z.object({ name, email, password: newPassword }), form);
  if (!input.ok) return input.state;
  const supabase = await getSupabase();
  if (!supabase) return { status: 'error', message: NOT_CONFIGURED, values: input.values };
  const next = safeNext(form.get('next'), '/onboarding');
  await rememberNext(next);
  const { data, error } = await supabase.auth.signUp({
    email: input.data.email,
    password: input.data.password,
    options: {
      data: { display_name: input.data.name },
      emailRedirectTo: `${await origin()}/auth/callback`,
    },
  });
  if (error) return { status: 'error', message: explain(error), values: input.values };
  if (data.session && form.has('stay')) return { status: 'done' };
  if (data.session) redirect(next);
  return { status: 'sent', message: input.data.email };
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const input = read(z.object({ email }), form);
  if (!input.ok) return input.state;
  const supabase = await getSupabase();
  if (!supabase) return { status: 'error', message: NOT_CONFIGURED, values: input.values };
  await rememberNext('/reset-password');
  const { error } = await supabase.auth.resetPasswordForEmail(input.data.email, {
    redirectTo: `${await origin()}/auth/callback`,
  });
  if (error?.code?.startsWith('over_'))
    return { status: 'error', message: explain(error), values: input.values };
  return { status: 'sent', message: input.data.email };
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const input = read(z.object({ password: newPassword }), form);
  if (!input.ok) return input.state;
  const supabase = await getSupabase();
  if (!supabase) return { status: 'error', message: NOT_CONFIGURED };
  const { error } = await supabase.auth.updateUser({ password: input.data.password });
  if (error) return { status: 'error', message: explain(error) };
  redirect('/home');
}

export async function signInWithGoogle(form: FormData) {
  const supabase = await getSupabase();
  if (!supabase) redirect('/sign-in');
  await rememberNext(safeNext(form.get('next')));
  const { data } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${await origin()}/auth/callback` },
  });
  redirect(data.url ?? '/sign-in?problem=google');
}

export async function signOut() {
  await (await getSupabase())?.auth.signOut();
  redirect('/home');
}

export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const account = await getAccount();
  if (!account) redirect('/sign-in');
  if (String(form.get('confirm')).trim().toLowerCase() !== account.email.toLowerCase()) {
    return { status: 'error', fields: { confirm: 'Type your email address exactly to confirm.' } };
  }
  const db = getDb();
  if (!db) return { status: 'error', message: 'Connect the database before deleting accounts.' };
  try {
    await db.$transaction([
      db.profile.deleteMany({ where: { id: account.id } }),
      db.$executeRaw`delete from auth.users where id = ${account.id}::uuid`,
    ]);
  } catch {
    return {
      status: 'error',
      message: 'Your account was not deleted. Nothing changed. Try again in a moment.',
    };
  }
  await (await getSupabase())?.auth.signOut({ scope: 'local' });
  redirect('/?goodbye=1');
}
