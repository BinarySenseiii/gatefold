'use client';

import { Heart } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import type { Track } from '@/modules/catalog';
import { IconButton } from '@/ui/icon-button';
import { useLibraryActions, useSaved } from '../library/library-provider';

type Props = Omit<ComponentProps<typeof IconButton>, 'label' | 'children' | 'on'> & {
  track: Track | null;
  /** Says which track, where there is more than one on the page. */
  named?: boolean;
  icon?: string;
};

export function LikeButton({ track, named, icon = 'size-4.5', className, ...props }: Props) {
  const liked = useSaved('track', track?.ref ?? '');
  const { toggleSaved } = useLibraryActions();
  // Only a press makes it beat. A page full of liked songs opens quietly.
  const [pressed, setPressed] = useState(false);
  const word = liked ? 'Unlike' : 'Like';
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
