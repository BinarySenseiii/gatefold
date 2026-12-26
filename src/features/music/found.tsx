'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { sourceNames } from '@/modules/catalog';
import type { FoundOnPage } from '@/modules/catalog/react';
import { BlankRows } from '@/ui/blank';
import { Empty } from '@/ui/empty';
import { capital, count } from '@/ui/format';

type Props<T> = {
  found: FoundOnPage<T>;
  what?: string;
  none?: ReactNode;
  coming?: ReactNode;
  safe?: string;
  children: (here: T[]) => ReactNode;
};

export function FoundMusic<T>({
  found,
  what,
  none = null,
  coming = <BlankRows />,
  safe = 'Everything you saved is safe. Titles and artwork come from the source each time, and it is out of reach.',
  children,
}: Props<T>) {
  if (found.state === 'none') return none;
  if (found.state === 'coming') return coming;
  if (found.state === 'out-of-reach')
    return (
      <Empty
        title={`${capital(sourceNames(found.silent))} did not answer`}
        action={<Button onClick={found.retry}>Try again</Button>}
      >
        {safe}
      </Empty>
    );
  return (
    <>
      {children(found.here)}
      <Missing found={found} what={what} />
    </>
  );
}

function Missing({ found, what = 'track' }: { found: FoundOnPage<unknown>; what?: string }) {
  const { withdrawn, outOfReach, silent, retry } = found;
  if (!withdrawn && !outOfReach) return null;
  return (
    <div className="mt-5 space-y-2 text-sm text-dust">
      {outOfReach > 0 && (
        <p>
          {count(outOfReach, what)} {outOfReach === 1 ? 'is' : 'are'} out of reach because{' '}
          {sourceNames(silent)} did not answer.{' '}
          <Button variant="link" size="none" className="text-sm" onClick={retry}>
            Try again
          </Button>
        </p>
      )}
      {withdrawn > 0 && (
        <p>
          {count(withdrawn, what)} {withdrawn === 1 ? 'is' : 'are'} no longer available from the
          source.
        </p>
      )}
    </div>
  );
}
