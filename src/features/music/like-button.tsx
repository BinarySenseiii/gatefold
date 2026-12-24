'use client';

import { Heart } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { isPodcast, type Track } from '@/modules/catalog';
import { IconButton } from '@/ui/icon-button';
import { useEdits, useSaved } from '../library/library-provider';

type Props = Omit<ComponentProps<typeof IconButton>, 'label' | 'children' | 'on'> & {
  track: Track | null;
  named?: boolean;
  icon?: string;
};

export function LikeButton({ track, named, icon = 'size-4.5', className, ...props }: Props) {
  const liked = useSaved('track', track?.ref ?? '');
  const { toggleSaved } = useEdits();
  const [pressed, setPressed] = useState(false);
  const [add, remove] =
    track && isPodcast(track.ref) ? (['Save', 'Unsave'] as const) : (['Like', 'Unlike'] as const);
  const word = liked ? remove : add;
  return (
    <IconButton
      label={named && track ? `${word} ${track.title}` : word}
      on={liked}
      aria-pressed={liked}
      onClick={() => {
        if (!track) return;
        setPressed(true);
        void toggleSaved('track', track.ref, track.title);
      }}
      className={cn(pressed && liked && 'heart-beat', className)}
      {...props}
    >
      <Heart className={cn(icon, 'transition-[fill]', liked && 'fill-current')} />
    </IconButton>
  );
}
