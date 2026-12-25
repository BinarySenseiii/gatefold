'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { useMedia } from '@/ui/use-media';

const EACH = 5200;

export function Shots() {
  const [second, setSecond] = useState(false);
  const calm = useMedia('(prefers-reduced-motion: reduce)');

  useEffect(() => {
    if (calm) return;
    const timer = setInterval(() => setSecond((shown) => !shown), EACH);
    return () => clearInterval(timer);
  }, [calm]);

  return (
    <div className="relative mx-auto mt-11 max-w-310 md:mt-18">
      <div
        aria-hidden
        className={cn(
          'absolute inset-[-6%_4%_20%] rounded-full opacity-20 blur-[120px] transition-colors duration-1600',
          second ? 'bg-[#f7cb4d]' : 'bg-[#f3a9cf]',
        )}
      />
      <div className="tilts relative aspect-[1440/900] overflow-hidden rounded-md shadow-[0_0_0_1px_rgb(242_239_233/0.1),0_60px_100px_-50px_#000] md:rounded-lg">
        <img
          src="/front/home.webp"
          alt="Gatefold’s home screen: covers on the left, the song playing on the right"
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
        <img
          src="/front/turned.webp"
          alt="The same screen with another song. Its cover is turned over to show the songs"
          loading="lazy"
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-1400',
            !second && 'opacity-0',
          )}
        />
      </div>
      <img
        src="/front/phone.webp"
        alt="The player on a phone"
        loading="lazy"
        className="absolute -bottom-17.5 -left-1.5 aspect-[390/844] w-25 rounded-[1.125rem] object-cover shadow-[0_0_0_4px_#050507,0_0_0_5px_#34323b,0_40px_70px_-20px_#000] md:-bottom-21 md:left-14 md:w-[18%] md:rounded-[2.125rem] md:shadow-[0_0_0_8px_#050507,0_0_0_9.5px_#34323b,0_40px_70px_-20px_#000]"
      />
    </div>
  );
}
