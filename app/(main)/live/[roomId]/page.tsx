'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';
import { clean, url } from '@/lib/validation/fields';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Lock, Radio, Send, Users, VolumeX, X } from '@/components/ui/icons';
import { ReportButton } from '@/components/report-button';
import { Watermark } from '@/components/SecurityShield';
import { useLive } from '@/hooks/useLive';
import { useWatchLive, type WatchState } from '@/hooks/useWatchLive';
import { QUICK_REACTIONS } from '@/lib/liveChat';

const NOTICE: Record<Exclude<WatchState, 'live'>, { title: string; text?: string }> = {
  connecting: { title: 'Joining live...' },
  waiting: { title: 'Waiting for video...', text: 'The creator will be back in a moment.' },
  ended: { title: 'This live has ended', text: 'Thanks for watching.' },
  'subscribers-only': { title: 'Subscribers only', text: 'Subscribe to this creator to watch.' },
  'other-tab': { title: 'Playing somewhere else', text: 'You opened this live in another tab or device.' },
  error: { title: 'Could not play this live', text: 'Check your internet connection and try again.' },
};

export default function LiveRoomPage() {
  const params = useParams();
  const { back, push } = useRouter();
  const roomId = url.roomId(params.roomId) ?? '';
  const { data: live } = useLive(roomId);
  const { videoRef, state, viewers, comments, sendComment, soundBlocked, enableSound, retry } =
    useWatchLive(roomId);
  const [text, setText] = useState('');

  const inRoom = state === 'live' || state === 'waiting';
  const creatorHref = live?.creator_username ? `/creator/${live.creator_username}` : null;
  const pinned = comments.filter((c) => c.pinned);

  const send = async (message: string) => {
    try {
      await sendComment(message);
      return true;
    } catch {
      toast.error('Message not sent. Please try again.');
      return false;
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const message = text.trim();
    if (message && (await send(message))) setText('');
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col md:flex-row">
      <Watermark creator={live?.creator_uid} />

      <div className="relative flex-1 min-h-0 p-1 bg-zinc-900 flex items-center justify-center overflow-hidden">
        {/* Flashing frame around the video while the creator is live */}
        {state === 'live' && (
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-br from-[#e789ff] via-[#e11d48] to-[#ff6d8b] live-flash"
          />
        )}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className={`relative w-full h-full bg-zinc-900 object-contain ${state === 'live' ? '' : 'invisible'}`}
        />

        {state !== 'live' && (
          <div
            role="status"
            className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-black flex flex-col items-center justify-center gap-4 px-6 text-center"
          >
            {state === 'connecting' || state === 'waiting' ? (
              <Loader2 className="size-12 text-red-500 animate-spin" />
            ) : state === 'subscribers-only' ? (
              <Lock className="size-12 text-zinc-400" />
            ) : (
              <Radio className="size-12 text-zinc-500" />
            )}
            <div className="space-y-1">
              <p className="text-lg font-medium text-zinc-200">{NOTICE[state].title}</p>
              {NOTICE[state].text && <p className="text-sm text-zinc-400">{NOTICE[state].text}</p>}
            </div>
            {(state === 'error' || state === 'other-tab') && (
              <Button onClick={retry} className="rounded-full">
                {state === 'error' ? 'Try again' : 'Watch here'}
              </Button>
            )}
            {state === 'subscribers-only' && creatorHref && (
              <Button onClick={() => push(creatorHref)} className="rounded-full">
                View subscription plans
              </Button>
            )}
            {state === 'ended' && (
              <Button onClick={() => push('/live')} className="rounded-full">
                See who is live
              </Button>
            )}
          </div>
        )}

        <div className="absolute top-4 left-4 right-16 space-y-2">
          {inRoom && (
            <div className="flex gap-2">
              <Badge
                className={`${state === 'live' ? 'bg-red-500' : 'bg-zinc-600'} text-white border-none px-2 py-1 flex items-center gap-1`}
              >
                <Radio className="size-3" />
                {state === 'live' ? 'LIVE' : 'WAITING'}
              </Badge>
              <Badge
                variant="secondary"
                aria-label={`${viewers} watching`}
                className="bg-black/50 text-white border-none backdrop-blur-md flex items-center gap-1"
              >
                <Users className="size-3" />
                {viewers}
              </Badge>
            </div>
          )}
          {live && (
            <div className="text-white drop-shadow">
              <h1 className="text-sm font-semibold truncate">{live.creator_name || `@${live.creator_username}`}</h1>
              {live.creator_name && <p className="text-xs text-zinc-300">@{live.creator_username}</p>}
              <ReportButton
                target={{ target_type: 'user', target_id: live.creator_uid }}
                label="Report"
                className="mt-1 flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-2 text-xs backdrop-blur-md hover:bg-black/70"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => back()}
          className="absolute top-4 right-4 size-10 bg-black/50 rounded-full flex items-center justify-center text-white backdrop-blur-md hover:bg-black/70"
          aria-label="Exit live"
        >
          <X className="size-6" />
        </button>

        {state === 'live' && soundBlocked && (
          <Button onClick={enableSound} className="absolute bottom-6 rounded-full">
            <VolumeX className="size-4 mr-2" />
            Tap for sound
          </Button>
        )}
      </div>

      {inRoom && (
        <div className="w-full md:w-80 h-2/5 md:h-full bg-black border-t md:border-t-0 md:border-l border-white/10 flex flex-col">
          <div className="hidden md:block p-4 border-b border-white/10 font-semibold text-sm tracking-wide text-white">
            LIVE CHAT
          </div>

          {pinned.map((c) => (
            <div key={c.id} className="px-4 py-2 border-b border-white/10 bg-white/5 text-sm break-words">
              <span className="text-xs text-zinc-400 block">Pinned</span>
              <span className="font-bold text-zinc-400 mr-2">{c.username}:</span>
              <span className="text-zinc-200">{c.text}</span>
            </div>
          ))}

          {/* Reversed column: stays on the newest comment, unless the fan scrolls up to read */}
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 flex flex-col-reverse gap-3">
            {comments.length === 0 && <p className="text-sm text-zinc-500">Say hi to the creator!</p>}
            {[...comments].reverse().map((c) => (
              <div key={c.id} className="text-sm break-words">
                <span className="font-bold text-zinc-400 mr-2">{c.username}:</span>
                <span className="text-zinc-200">{c.text}</span>
                {c.count && <span className="ml-1 text-xs font-bold text-zinc-400">×{c.count}</span>}
              </div>
            ))}
          </div>

          <div className="px-4 pt-3 border-t border-white/10 flex justify-between gap-2">
            {QUICK_REACTIONS.map(({ emoji, label }) => (
              <button
                key={label}
                type="button"
                onClick={() => send(emoji)}
                aria-label={`Send ${label}`}
                className="h-12 flex-1 rounded-full bg-zinc-900 text-2xl hover:bg-zinc-800 active:scale-90"
              >
                {emoji}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="px-4 py-3 flex gap-2">
            <input
              type="text"
              placeholder="Say something..."
              aria-label="Live chat message"
              className="flex-1 min-w-0 h-12 bg-zinc-900 text-white border-none rounded-full px-4 text-base focus:ring-1 focus:ring-primary outline-none"
              value={text}
              onChange={(e) => setText(clean.text(e.target.value, 300))}
              maxLength={300}
            />
            <Button type="submit" size="icon" className="size-12 shrink-0 rounded-full" aria-label="Send">
              <Send className="size-5" />
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
