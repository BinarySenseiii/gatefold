'use client';

import { Button } from '@/components/ui/button';
import { sourceNames } from '@/modules/catalog';
import type { FoundOnPage } from '@/modules/catalog/react';
import { Empty } from '@/ui/empty';
import { capital, count } from '@/ui/format';

export function OutOfReach({
  found,
  children = 'Everything you saved is safe. Titles and artwork come from the source each time, and it is out of reach.',
}: {
  found: FoundOnPage<unknown>;
  children?: string;
}) {
  return (
    <Empty
      title={`${capital(sourceNames(found.silent))} did not answer`}
      action={<Button onClick={found.retry}>Try again</Button>}
    >
      {children}
    </Empty>
  );
}

export const allOutOfReach = ({ here, coming, outOfReach }: FoundOnPage<unknown>) =>
  !here.length && !coming && outOfReach > 0;

export function Missing({ found, what = 'track' }: { found: FoundOnPage<unknown>; what?: string }) {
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
