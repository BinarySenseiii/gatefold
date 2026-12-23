import type { Metadata } from 'next';
import { SignUpForm } from '@/features/auth/forms';

export const metadata: Metadata = { title: 'Make an account' };

export default function Page() {
  return <SignUpForm />;
}
