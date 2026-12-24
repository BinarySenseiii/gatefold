'use client';

import Link from 'next/link';
import { useStore } from 'zustand';
import type { Room } from '@/modules/room/room';
import { useRoom } from './room-store';

export function RoomLink({ className }: { className?: string }) {
  const room = useRoom((state) => state.room);
  return room && <InRoom room={room} className={className} />;
}

function InRoom({ room, className }: { room: Room; className?: string }) {
  const others = useStore(room.view, (view) => view.people.length - 1);
  return (
    <Link href={`/room/${room.id}`} className={className}>
      {others ? `In a room with ${others}` : 'In your room'}
    </Link>
  );
}
