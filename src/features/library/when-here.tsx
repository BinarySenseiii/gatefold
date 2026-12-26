'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { BlankRows } from '@/ui/blank';
import { Empty } from '@/ui/empty';
import { useLibrary, useOpenLibrary } from './library-provider';

export function WhenLibraryIsHere({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const status = useLibrary((state) => state.status);
  if (status === 'ready') return children;
  return <div className={className}>{status === 'loading' ? <BlankRows /> : <NotReached />}</div>;
}

function NotReached() {
  const open = useOpenLibrary();
  const [trying, setTrying] = useState(false);
  const again = async () => {
    setTrying(true);
    await open();
    setTrying(false);
  };
  return (
    <Empty
      title="Your library did not load"
      action={
        <Button disabled={trying} onClick={() => void again()}>
          {trying ? 'Trying again' : 'Try again'}
        </Button>
      }
    >
      Nothing is lost. The account library could not be reached.
    </Empty>
  );
}
