'use client';

import { useEffect } from 'react';
import { report } from '@/modules/trouble';
import './globals.css';

type Props = { error: Error & { digest?: string }; reset: () => void };

export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    if (!error.digest) void report(error, location.pathname);
  }, [error]);
  return (
    <html lang="en" className="dark">
      <body>
        <title>Gatefold did not open</title>
        <main className="grid min-h-dvh place-content-center justify-items-start gap-5 px-6">
          <div className="max-w-md">
            <h1 className="text-2xl heading">Gatefold did not open</h1>
            <p className="mt-2 text-dust">
              Something went wrong on our side. What you saved in your library is safe.
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-full bg-ink px-6 font-medium text-room"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
