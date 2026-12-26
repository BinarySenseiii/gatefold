'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { report } from '@/modules/trouble';
import { Empty } from '@/ui/empty';

type Props = { error: Error & { digest?: string }; reset: () => void };

export default function PageError({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
    if (!error.digest) void report(error, location.pathname);
  }, [error]);
  return (
    <div className="gutter pt-10">
      <Empty title="This page did not load" action={<Button onClick={reset}>Try again</Button>}>
        The source took too long or gave an answer we could not read. Whatever is playing carries
        on.
      </Empty>
    </div>
  );
}
