'use client';

import { Download, Share } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PICTURE, drawYear, type YearPicture as Picture } from './draw-year';

const canShareFiles = () => {
  try {
    const file = new File([''], 'year.png', { type: 'image/png' });
    return Boolean(navigator.canShare?.({ files: [file] }));
  } catch {
    return false;
  }
};

export function YearPicture({ picture, says }: { picture: Picture; says: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [shares, setShares] = useState(false);

  useEffect(() => {
    let left = false;
    const pen = canvas.current?.getContext('2d');
    if (!pen) return;
    const kept = getComputedStyle(document.documentElement);
    const fonts = {
      display: `${kept.getPropertyValue('--font-anybody')}, 'Arial Black', sans-serif`,
      sans: `${kept.getPropertyValue('--font-instrument')}, system-ui, sans-serif`,
    };
    const draw = () => {
      if (left) return;
      drawYear(pen, picture, fonts);
      setShares(canShareFiles());
    };
    void document.fonts.ready.then(draw, draw);
    return () => {
      left = true;
    };
  }, [picture]);

  function withFile(use: (file: File) => Promise<void> | void) {
    canvas.current?.toBlob((blob) => {
      if (!blob) return void toast.error('The picture could not be made. Try again.');
      void use(new File([blob], `my-${picture.year}-on-gatefold.png`, { type: 'image/png' }));
    }, 'image/png');
  }

  const save = () =>
    withFile((file) => {
      const address = URL.createObjectURL(file);
      const link = Object.assign(document.createElement('a'), {
        href: address,
        download: file.name,
      });
      link.click();
      setTimeout(() => URL.revokeObjectURL(address), 10_000);
    });

  const share = () =>
    withFile((file) =>
      navigator.share({ files: [file], title: `My ${picture.year} in music` }).catch((error) => {
        if ((error as Error).name !== 'AbortError')
          toast.error('It could not be shared. Save the picture instead.');
      }),
    );

  return (
    <div className="flex flex-wrap items-end gap-x-12 gap-y-8">
      <canvas
        ref={canvas}
        width={PICTURE.width}
        height={PICTURE.height}
        role="img"
        aria-label={says}
        className="block w-full max-w-sm shadow-pop"
      />
      <div className="max-w-xs">
        <p className="text-lg">
          The picture is made here in your browser. Nobody sees it until you send it to them.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button onClick={save}>
            <Download className="size-4" />
            Save picture
          </Button>
          {shares && (
            <Button variant="outline" onClick={share}>
              <Share className="size-4" />
              Share
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
