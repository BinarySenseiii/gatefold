'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/ui/dialog';
import { EMBED_HEIGHT, embedCode } from './address';

export function EmbedButton({
  path,
  title,
  size,
}: {
  path: string;
  title: string;
  size?: 'default' | 'lg';
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size={size} onClick={() => setOpen(true)}>
        Embed
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Put this on your website"
        description="Paste the code where the player should appear. Visitors can play it there without an account."
        className="max-w-2xl"
      >
        {open && <Code path={path} title={title} />}
      </Dialog>
    </>
  );
}

function Code({ path, title }: { path: string; title: string }) {
  const code = embedCode(path, title, location.origin);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      toast('Code copied');
    } catch {
      toast.error('Your browser would not let us copy it. Select the code and copy it by hand.');
    }
  }

  return (
    <>
      <iframe
        src={`/embed${path}`}
        title={`Preview of ${title}`}
        height={EMBED_HEIGHT}
        className="w-full rounded-lg border-0 max-sm:h-[27rem]"
      />
      <textarea
        readOnly
        aria-label="Code for your website"
        value={code}
        rows={4}
        onFocus={(event) => event.currentTarget.select()}
        className="mt-5 block w-full resize-none rounded-md bg-lift p-4 font-mono text-sm break-all"
      />
      <div className="mt-5 flex justify-end">
        <Button onClick={() => void copy()}>Copy code</Button>
      </div>
    </>
  );
}
