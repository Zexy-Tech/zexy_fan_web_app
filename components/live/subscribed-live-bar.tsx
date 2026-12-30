'use client';

import Link from 'next/link';
import { Radio } from '@/components/ui/icons';
import { useSubscribedLives } from '@/hooks/useLive';

/** Slim bar under the header while a creator the fan subscribes to is live. */
export function SubscribedLiveBar() {
  const lives = useSubscribedLives();
  if (lives.length === 0) return null;

  const [first] = lives;
  const name = first.creator_name || `@${first.creator_username}`;
  const only = lives.length === 1;

  return (
    <Link
      href={only ? `/live/${first.room_id}` : '/live'}
      className="flex items-center gap-2 bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700"
    >
      <Radio className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate" role="status">
        {only ? `${name} is live now` : `${name} and ${lives.length - 1} more are live now`}
      </span>
      <span className="shrink-0 font-semibold">Watch</span>
    </Link>
  );
}
