import 'server-only';
import { after } from 'next/server';
import { report } from './index';

export function tell(problem: unknown, during: string) {
  console.error(problem);
  after(() => report(problem, during));
}
