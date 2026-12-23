'use client';

import Link from 'next/link';
import { useActionState, type ReactNode } from 'react';
import {
  requestReset,
  resetPassword,
  signIn,
  signInWithGoogle,
  signUp,
  type FormState,
} from '@/modules/auth/actions';
import { googleEnabled } from '@/modules/auth/env';
import { Button } from '@/ui/button';
import { Field } from '@/ui/field';

const START: FormState = { status: 'idle' };
const link = 'text-ink underline decoration-dust underline-offset-3 hover:decoration-ivory';

function Problem({ children }: { children?: ReactNode }) {
  return children ? (
    <p role="alert" className="border-l-2 border-fault pl-4 text-fault">
      {children}
    </p>
  ) : null;
}

function Google() {
  if (!googleEnabled) return null;
  return (
    <form action={signInWithGoogle} className="mt-4">
      <Button type="submit" tone="line" size="lg" className="w-full">
        Continue with Google
      </Button>
    </form>
  );
}

function Sent({
  title,
  address,
  children,
}: {
  title: string;
  address?: string;
  children: ReactNode;
}) {
  return (
    <div role="status">
      <h1 className="text-3xl spine">{title}</h1>
      <p className="mt-5 text-lg text-dust">
        {children} <span className="text-ink">{address}</span>
      </p>
      <p className="mt-4 text-dust">
        It can take a few minutes. Check your spam folder if it does not turn up.
      </p>
    </div>
  );
}

export function SignInForm({ next, problem }: { next?: string; problem?: string }) {
  const [state, action, pending] = useActionState(signIn, START);
  return (
    <>
      <h1 className="text-3xl spine">Sign in</h1>
      <form action={action} className="mt-9 space-y-7" noValidate>
        <Problem>{state.message ?? problem}</Problem>
        <input type="hidden" name="next" value={next ?? ''} />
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
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Signing in' : 'Sign in'}
        </Button>
      </form>
      <Google />
      <p className="mt-8 flex flex-wrap justify-between gap-3 text-sm text-dust">
        <Link href="/forgot-password" className={link}>
          Forgot your password?
        </Link>
        <span>
          New here?{' '}
          <Link href="/sign-up" className={link}>
            Make an account
          </Link>
        </span>
      </p>
    </>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, START);
  if (state.status === 'sent') {
    return (
      <Sent title="Confirm your email" address={state.message}>
        We sent a link to
      </Sent>
    );
  }
  return (
    <>
      <h1 className="text-3xl spine">Make an account</h1>
      <p className="mt-4 text-dust">Free. Anything you saved on this device comes with you.</p>
      <form action={action} className="mt-8 space-y-7" noValidate>
        <Problem>{state.message}</Problem>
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
        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? 'Making your account' : 'Make an account'}
        </Button>
      </form>
      <Google />
      <p className="mt-8 text-sm text-dust">
        Already have one?{' '}
        <Link href="/sign-in" className={link}>
          Sign in
        </Link>
      </p>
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
