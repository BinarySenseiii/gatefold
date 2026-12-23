'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Empty } from '@/ui/empty';

export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="gutter pt-10">
      <Empty title="This page did not load" action={<Button onClick={reset}>Try again</Button>}>
        The source took too long or gave an answer we could not read. Whatever is playing carries
        on.
      </Empty>
    </div>
  );
}
