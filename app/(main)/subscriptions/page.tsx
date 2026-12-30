'use client';

import { clean } from '@/lib/validation/fields';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useResolvedSubscriptionRows } from '@/hooks/useResolvedSubscriptionRows';
import { Input } from '@/components/ui/input';
import { Loader2, MessageCircle, Radio, Image as ImageIcon, Video, Music, Package, Search, Users } from '@/components/ui/icons';
import { EmptyStatePlaceholder } from '@/components/ui/empty-state-placeholder';
import { useCreatorLive } from '@/hooks/useLive';
import { subscriptionAvatarSrc } from '@/lib/subscriptionUi';
import { cn } from '@/lib/utils';
import { toUserCode } from '@/lib/userCode';
import type { ActiveSubscription } from '@/services/subscriptions';

function HollowBadge({
  icon: Icon,
  count,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  count: number;
  label: string;
}) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border border-border bg-transparent px-2 py-0.5 text-[11px] text-muted-foreground"
      title={label}
    >
      <Icon className="size-3 shrink-0" aria-hidden />
      <span className="tabular-nums font-medium">{count}</span>
    </span>
  );
}

function SubscribedCreatorRow({ sub }: { sub: ActiveSubscription }) {
  const avatarUrl = subscriptionAvatarSrc(sub.creator_avatar);
  const live = useCreatorLive(sub.creator_uid);

  return (
    <div className="-mx-4 border-b border-border px-4 py-4 last:border-b-0 sm:-mx-0 sm:px-0">
      <div className="flex gap-3">
        <Link href={`/creator/${sub.creator_username || sub.creator_user_code || toUserCode(sub.creator_uid, 'creator')}`} className="flex min-w-0 flex-1 gap-3">
          <div
            className={cn(
              'flex size-14 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-lg font-semibold text-white',
              live && 'ring-2 ring-red-500 ring-offset-2 ring-offset-background'
            )}
          >
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
            ) : (
              <span className="grid h-full w-full place-items-center">{sub.creator_name?.[0] || 'C'}</span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-tight">{sub.creator_name || 'Creator'}</p>
            <p className="truncate text-sm text-muted-foreground">@{sub.creator_username || sub.creator_uid}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <HollowBadge icon={ImageIcon} count={sub.image_count ?? 0} label="Images" />
              <HollowBadge icon={Video} count={sub.video_count ?? 0} label="Videos" />
              <HollowBadge icon={Music} count={sub.audio_count ?? 0} label="Audios" />
              <HollowBadge icon={Package} count={sub.product_count ?? 0} label="Products" />
            </div>
          </div>
        </Link>

        {live && (
          <Link
            href={`/live/${live.room_id}`}
            className="flex h-10 shrink-0 items-center gap-1.5 self-start rounded-full bg-red-600 px-3 text-xs font-bold text-white hover:bg-red-700"
            aria-label={`${sub.creator_name || 'Creator'} is live now. Watch`}
          >
            <Radio className="size-3.5" aria-hidden />
            LIVE
          </Link>
        )}

        <Link
          href={`/messages/${sub.creator_user_code || toUserCode(sub.creator_uid, 'creator')}`}
          className="flex size-10 shrink-0 items-center justify-center self-start rounded-full border border-border bg-transparent text-muted-foreground hover:bg-accent hover:text-foreground"
          aria-label={`Message ${sub.creator_name}`}
        >
          <MessageCircle className="size-5" strokeWidth={1.75} />
        </Link>
      </div>
    </div>
  );
}

export default function MyCreatorsPage() {
  const { rows, isLoading, error } = useResolvedSubscriptionRows();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (sub) =>
        (sub.creator_name?.toLowerCase() || '').includes(q) ||
        (sub.creator_username?.toLowerCase() || '').includes(q)
    );
  }, [rows, query]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-hidden />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-destructive">Failed to load your creators</p>
      </div>
    );
  }

  return (
    <div className="-mt-2 space-y-4">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(clean.search(e.target.value))}
          maxLength={50}
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search creators…"
          className="pl-9"
          aria-label="Search subscribed creators"
        />
      </div>

      {filtered.length === 0 && query.trim() ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No creators match your search.</p>
      ) : filtered.length === 0 ? (
        <EmptyStatePlaceholder
          icon={Users}
          title="You are not subscribed to any creators yet."
          description="Subscribe to a creator to unlock their exclusive posts and message them."
          action={{ label: 'Find creators to subscribe', href: '/creators' }}
        />
      ) : (
        <div>
          {filtered.map((sub) => (
            <SubscribedCreatorRow key={sub.id} sub={sub} />
          ))}
        </div>
      )}
    </div>
  );
}
