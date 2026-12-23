'use client';

import Link from 'next/link';
import { useActionState, useEffect, type ReactNode } from 'react';
import {
  requestReset,
  resetPassword,
  signIn,
  signInWithGoogle,
  signUp,
  type FormState,
} from '@/modules/auth/actions';
import { googleEnabled } from '@/modules/auth/env';
import { Button } from '@/components/ui/button';
import { Field } from '@/ui/field';
import { stopAsking } from './ask';

const START: FormState = { status: 'idle' };
const link = 'text-ink underline decoration-dust underline-offset-3 hover:decoration-label';

function Problem({ children }: { children?: ReactNode }) {
  return children ? (
    <p role="alert" className="border-l-2 border-fault pl-4 text-fault">
      {children}
    </p>
  ) : null;
}

function Google({ next }: { next?: string }) {
  if (!googleEnabled) return null;
  return (
    <form action={signInWithGoogle} className="mt-4">
      <input type="hidden" name="next" value={next ?? ''} />
      <Button type="submit" variant="outline" size="lg" className="w-full">
        Continue with Google
      </Button>
    </form>
  );
}

function Sent({
  title,
  level: Heading = 'h1',
  address,
  children,
}: {
  title: string;
  level?: 'h1' | 'h2';
  address?: string;
  children: ReactNode;
}) {
  return (
    <div role="status">
      <Heading className={Heading === 'h1' ? 'text-3xl spine' : 'text-2xl spine'}>{title}</Heading>
      <p className="mt-5 text-lg text-dust">
        {children} <span className="text-ink">{address}</span>
      </p>
      <p className="mt-4 text-dust">
        It can take a few minutes. Check your spam folder if it does not turn up.
      </p>
    </div>
  );
}

type AccountFormProps = {
  /** Where to go once signed in. */
  next?: string;
  problem?: string;
  /** Given by the dialog: stay on this page and say when it is done. */
  onDone?: () => void;
  /** Given by the dialog: change between signing in and joining without leaving. */
  onSwap?: () => void;
};

function useDone(state: FormState, onDone?: () => void) {
  useEffect(() => {
    if (state.status === 'done') onDone?.();
  }, [state, onDone]);
}

function Swap({ to, next, onSwap, children }: AccountFormProps & { to: string; children: string }) {
  if (onSwap)
    return (
      <Button variant="link" size="none" onClick={onSwap}>
        {children}
      </Button>
    );
  return (
    <Link href={next ? `${to}?next=${encodeURIComponent(next)}` : to} className={link}>
      {children}
    </Link>
  );
}

export function SignInFields({ next, problem, onDone, onSwap }: AccountFormProps) {
  const [state, action, pending] = useActionState(signIn, START);
  const busy = pending || state.status === 'done';
  useDone(state, onDone);
  return (
    <>
      <form action={action} className="space-y-7" noValidate>
        <Problem>{state.message ?? problem}</Problem>
        <input type="hidden" name="next" value={next ?? ''} />
        {onDone && <input type="hidden" name="stay" value="1" />}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fields?.email}
          autoFocus
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          error={state.fields?.password}
        />
        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy ? 'Signing in' : 'Sign in'}
        </Button>
      </form>
      <Google next={next} />
      <p className="mt-8 flex flex-wrap justify-between gap-3 text-sm text-dust">
        <Link href="/forgot-password" onClick={stopAsking} className={link}>
          Forgot your password?
        </Link>
        <span>
          New here?{' '}
          <Swap to="/sign-up" next={next} onSwap={onSwap}>
            Make an account
          </Swap>
        </span>
      </p>
    </>
  );
}

export function SignInForm({ note, ...props }: AccountFormProps & { note?: string }) {
  return (
    <>
      <h1 className="text-3xl spine">Sign in</h1>
      {note && <p className="mt-4 text-dust">{note}</p>}
      <div className="mt-9">
        <SignInFields {...props} />
      </div>
    </>
  );
}

export function SignUpFields({ next, problem, onDone, onSwap }: AccountFormProps) {
  const [state, action, pending] = useActionState(signUp, START);
  const busy = pending || state.status === 'done';
  useDone(state, onDone);
  if (state.status === 'sent') {
    return (
      <Sent title="Confirm your email" level="h2" address={state.message}>
        We sent a link to
      </Sent>
    );
  }
  return (
    <>
      <form action={action} className="space-y-7" noValidate>
        <Problem>{state.message ?? problem}</Problem>
        <input type="hidden" name="next" value={next ?? ''} />
        {onDone && <input type="hidden" name="stay" value="1" />}
        <Field
          label="Your name"
          name="name"
          autoComplete="name"
          defaultValue={state.values?.name}
          error={state.fields?.name}
          autoFocus
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fields?.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters"
          error={state.fields?.password}
        />
        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy ? 'Making your account' : 'Make an account'}
        </Button>
      </form>
      <Google next={next} />
      <p className="mt-8 text-sm text-dust">
        Already have one?{' '}
        <Swap to="/sign-in" next={next} onSwap={onSwap}>
          Sign in
        </Swap>
      </p>
    </>
  );
}

export function SignUpForm(props: AccountFormProps) {
  return (
    <>
      <h1 className="text-3xl spine">Make an account</h1>
      <p className="mt-4 text-dust">Free. Like songs, make playlists and keep your history.</p>
      <div className="mt-8">
        <SignUpFields {...props} />
      </div>
    </>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, START);
  if (state.status === 'sent') {
    return (
      <Sent title="Check your email" address={state.message}>
        If there is an account for it, a reset link is on its way to
      </Sent>
    );
  }
  return (
    <>
      <h1 className="text-3xl spine">Reset your password</h1>
      <p className="mt-4 text-dust">We will email you a link to choose a new one.</p>
      <form action={action} className="mt-8 space-y-7" noValidate>
        <Problem>{state.message}</Problem>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.fields?.email}
          autoFocus
        />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Sending' : 'Send reset link'}
        </Button>
      </form>
      <p className="mt-8 text-sm text-dust">
        <Link href="/sign-in" className={link}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(resetPassword, START);
  return (
    <>
      <h1 className="text-3xl spine">Choose a new password</h1>
      <form action={action} className="mt-9 space-y-7" noValidate>
        <Problem>{state.message}</Problem>
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters"
          error={state.fields?.password}
          autoFocus
        />
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Saving' : 'Save new password'}
        </Button>
      </form>
    </>
  );
}
