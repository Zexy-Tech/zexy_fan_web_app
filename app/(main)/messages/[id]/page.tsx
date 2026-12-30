'use client';

import { LIMITS, clean, url } from '@/lib/validation/fields';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from '@/lib/toast';
import { ArrowLeft, MoreVertical, Send, Smile, Trash2, Loader2, MessageCircle, IndianRupee, Eraser, Flag } from '@/components/ui/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import dynamic from 'next/dynamic';
import type { EmojiStyle, Theme } from 'emoji-picker-react';
import { useMessageThread, useSendMessage, useMarkAsRead, useClearThread, useDeleteMessage } from '@/hooks/useMessages';
import { useAuthContext } from '@/hooks/useAuth';
import { useCreatorByIdentifier } from '@/hooks/useFeed';
import { useTheme } from '@/hooks/useTheme';
import { Watermark } from '@/components/SecurityShield';
import { getMediaUrl, cn } from '@/lib/utils';
import { messageService, Message } from '@/services/messages';
import { ReportDialog } from '@/components/report-dialog';
import { ReplyQuote } from '@/components/messages/reply-quote';
import { fromUserCode } from '@/lib/userCode';
import { PAYMENTS_ENABLED } from '@/lib/features';

const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false });
const VideoPlayer = dynamic(() => import('@/components/content/video-player').then((mod) => mod.VideoPlayer), { ssr: false });
const AudioPlayer = dynamic(() => import('@/components/content/audio-player').then((mod) => mod.AudioPlayer), { ssr: false });
const ImageViewer = dynamic(() => import('@/components/content/image-viewer').then((mod) => mod.ImageViewer), { ssr: false });

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

function MediaBubble({ msg, onImageClick }: { msg: Message; onImageClick: (url: string) => void }) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const fetchUrl = async () => {
      if (!msg.media_url) return;
      
      // If already a public/external URL, use it directly
      if (msg.media_url.startsWith('http') || msg.media_url.startsWith('/media/public/')) {
        setSignedUrl(getMediaUrl(msg.media_url));
        setLoading(false);
        return;
      }

      try {
        const { url } = await messageService.getSignedMediaUrl(msg.id);
        if (active) {
            setSignedUrl(getMediaUrl(url));
            setLoading(false);
        }
      } catch (err: unknown) {
        console.error('Failed to fetch signed URL:', err);
        if (active) setLoading(false);
      }
    };

    fetchUrl();
    return () => { active = false; };
  }, [msg.id, msg.media_url]);

  if (loading) {
    return (
      <div className="flex h-32 w-full items-center justify-center bg-muted rounded-xl">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!signedUrl) {
    return (
      <div className="flex h-32 w-full items-center justify-center bg-muted rounded-xl border border-dashed border-border text-muted-foreground text-xs">
        Failed to load media
      </div>
    );
  }

  if (msg.message_type === 'image') {
    return (
      <div className="mb-1 aspect-square w-full overflow-hidden rounded-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img 
          src={signedUrl} 
          alt="Shared photo" 
          className="h-full w-full object-cover cursor-pointer hover:opacity-90" 
          onClick={() => onImageClick(signedUrl)}
        />
      </div>
    );
  }

  if (msg.message_type === 'video') {
    return (
      <div className="mb-1 px-1 pt-1 aspect-square w-full">
        <VideoPlayer 
          src={signedUrl} 
          poster={getMediaUrl(msg.media_thumbnail_url) || undefined}
          className="h-full w-full rounded-xl shadow-lg aspect-square"
          autoPlay={false}
          variant="basic"
        />
      </div>
    );
  }

  if (msg.message_type === 'audio') {
    return (
      <div className="px-1 pt-1 mb-1">
        <AudioPlayer src={signedUrl} className="w-full shadow-md" />
      </div>
    );
  }

  return null;
}

export default function MessageThreadPage() {
  const { push } = useRouter();
  const params = useParams();
  const rawId = url.userRef(params.id) ?? '';
  // Empty (invalid) must stay NaN: Number('') is 0, which would look like a real user id.
  const id = rawId ? (fromUserCode(rawId) ?? Number(rawId)) : NaN;
  const { user: me } = useAuthContext();
  const { resolvedTheme } = useTheme();

  const { data: allMessages, isLoading: messagesLoading } = useMessageThread(id);
  // Fans can't pay tips yet, so requests for one are left out
  const messages = useMemo(
    () => (PAYMENTS_ENABLED ? allMessages : allMessages?.filter((m) => m.message_type !== 'tip_demand')),
    [allMessages]
  );
  const { data: creator, isLoading: creatorLoading } = useCreatorByIdentifier(rawId);
  const sendMessageMutation = useSendMessage();
  const markAsReadMutation = useMarkAsRead();
  const clearThreadMutation = useClearThread();
  const deleteMessageMutation = useDeleteMessage();

  const [draft, setDraft] = useState('');
  const [hoveredMessageId, setHoveredMessageId] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [confirming, setConfirming] = useState<'clear' | 'delete' | null>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const messageInputRef = useRef<HTMLInputElement | null>(null);

  const focusMessageInput = () => {
    requestAnimationFrame(() => {
      messageInputRef.current?.focus({ preventScroll: true });
    });
  };

  const handleMessageInputBlur = () => {
    window.setTimeout(() => {
      messageInputRef.current?.focus({ preventScroll: true });
    }, 0);
  };
  const [creatorTipBannerVisible, setCreatorTipBannerVisible] = useState(true);

  const creatorTipRequest = useMemo(() => {
    const tipDemand = messages?.find(m => m.message_type === 'tip_demand' && !m.tip_paid);
    if (!tipDemand) return null;
    return {
        id: tipDemand.id,
        amount: tipDemand.tip_amount || 0,
        message: tipDemand.body || 'Creator requested a tip'
    };
  }, [messages]);

  useEffect(() => {
    if (!creatorTipRequest) {
      setCreatorTipBannerVisible(false);
      return;
    }
    setCreatorTipBannerVisible(true);
    const timer = window.setTimeout(() => setCreatorTipBannerVisible(false), 30_000);
    return () => window.clearTimeout(timer);
  }, [creatorTipRequest]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  // mutate is stable (the mutation object is not), and each message is marked once — depending on the whole
  // mutation object re-ran this every render and re-sent the mark-read request until the thread refetched.
  const markAsRead = markAsReadMutation.mutate;
  const markedReadRef = useRef<number | null>(null);
  useEffect(() => {
    if (messages && messages.length > 0) {
        const lastMsg = messages[messages.length - 1];
        if (lastMsg.receiver_uid === me?.id && !lastMsg.read_at && markedReadRef.current !== lastMsg.id) {
            markedReadRef.current = lastMsg.id;
            markAsRead(lastMsg.id);
        }
    }
  }, [messages, me?.id, markAsRead]);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const node = menuContainerRef.current;
      if (node && !node.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [menuOpen]);

  const handleSend = () => {
    const text = draft.trim();
    if (!text || sendMessageMutation.isPending) return;

    sendMessageMutation.mutate({ creatorId: id, body: text }, {
      // e.g. blocked or subscription ended: say why, and give the text back unless a new one was started
      onError: (e: unknown) => {
        const err = e as { response?: { data?: { error?: { message?: string } } } };
        toast.error(err.response?.data?.error?.message || 'Could not send message');
        setDraft((current) => current || text);
      },
    });
    setDraft('');
    focusMessageInput();
  };

  const handleAddEmoji = () => {
    setShowEmoji((prev) => !prev);
  };

  const askToConfirm = (action: 'clear' | 'delete') => {
    setMenuOpen(false);
    setConfirming(action);
  };

  // Both remove every message; "delete" also leaves the now empty thread
  const handleConfirm = () => {
    const leave = confirming === 'delete';
    clearThreadMutation.mutate({ creatorId: id }, {
      onSuccess: () => {
        setConfirming(null);
        toast.success(leave ? 'Deleted from Messages' : 'Messages cleared');
        if (leave) push('/messages');
      },
      onError: () => {
        setConfirming(null);
        toast.error(leave ? 'Could not delete. Please try again.' : 'Could not clear messages. Please try again.');
      },
    });
  };

  const handleDeleteMessage = (msgId: number) => {
    deleteMessageMutation.mutate({ messageId: msgId });
  };

  const showTipsComingSoon = () => toast.message('Tips are coming soon.');

  // Malformed /messages/<id>: nothing was requested (hooks are disabled for NaN) — say so instead of a blank screen.
  if (!Number.isFinite(id)) {
    return (
      <div className="fixed inset-0 z-[80] h-dvh bg-background flex flex-col items-center justify-center gap-4 px-6 text-center text-foreground">
        <p className="text-sm text-muted-foreground">Messages not found.</p>
        <button
          type="button"
          onClick={() => push('/messages')}
          className="rounded-full border border-border px-5 py-2 text-sm font-medium hover:bg-accent"
        >
          Back to Messages
        </button>
      </div>
    );
  }

  if (messagesLoading || creatorLoading) {
    return (
      <div className="fixed inset-0 z-[80] h-dvh bg-background flex items-center justify-center text-foreground">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  const partner = messages && messages.length > 0 ? 
                 (messages[0].sender_uid === me?.id ? 
                  { name: messages[0].receiver_name, username: messages[0].receiver_username } : 
                  { name: messages[0].sender_name, username: messages[0].sender_username }) :
                 { name: creator?.name, username: creator?.username };

  const partnerDisplayName = partner.name || partner.username || 'User';

  return (
    <div className="fixed inset-0 z-[80] h-dvh bg-background flex flex-col overflow-hidden text-foreground">
      <Watermark creator={rawId} />
      {/* Top bar */}
      <div className="border-b border-border bg-card">
        <div className="flex items-center gap-3 px-3 py-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => push('/messages')}
            aria-label="Back"
            className="shrink-0 text-foreground hover:bg-muted"
          >
            <ArrowLeft className="size-5" />
          </Button>

          <button
            type="button"
            onClick={() => partner.username && push(`/creator/${encodeURIComponent(partner.username)}`)}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left hover:bg-muted active:bg-accent sm:-ml-1 sm:px-1"
            aria-label={`Open ${partnerDisplayName}'s profile`}
          >
            <div className="size-9 shrink-0 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white flex items-center justify-center font-semibold overflow-hidden border border-white/5">
              {creator?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={getMediaUrl(creator.avatar) || ''} 
                  alt={partnerDisplayName} 
                  className="h-full w-full object-cover" 
                />
              ) : (
                partnerDisplayName[0]
              )}
            </div>

            <div className="min-w-0">
              <p className="font-semibold leading-tight truncate text-foreground">{partnerDisplayName}</p>
              <p className="text-xs text-muted-foreground truncate">
                {partner.username ? `@${partner.username}` : ''}
              </p>
            </div>
          </button>

          <div className="relative shrink-0" ref={menuContainerRef}>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Message options"
              onClick={() => setMenuOpen((v) => !v)}
              className="text-foreground hover:bg-muted"
            >
              <MoreVertical className="size-5" />
            </Button>

            {menuOpen && (
              <div className="absolute right-0 top-10 z-30 min-w-[210px] rounded-2xl border border-border bg-popover p-1 shadow-lg">
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-sm text-foreground hover:bg-muted disabled:opacity-40"
                  onClick={() => askToConfirm('clear')}
                  disabled={!messages?.length}
                >
                  <Eraser className="size-4 shrink-0" aria-hidden />
                  Clear messages
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-sm text-action-delete hover:bg-muted"
                  onClick={() => askToConfirm('delete')}
                >
                  <Trash2 className="size-4 shrink-0" aria-hidden />
                  Delete from Messages
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-left text-sm text-foreground hover:bg-muted"
                  onClick={() => {
                    setMenuOpen(false);
                    setReporting(true);
                  }}
                >
                  <Flag className="size-4 shrink-0" aria-hidden />
                  Report account
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Message list */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-background p-3 space-y-4 pb-10">
        {messages && messages.length > 0 ? messages.map((msg) => {
          const isMe = msg.sender_uid === me?.id;
          const isTipDemand = msg.message_type === 'tip_demand';
          const isImage = msg.message_type === 'image';
          const isVideo = msg.message_type === 'video';
          const isAudio = msg.message_type === 'audio';
          const hasMedia = isImage || isVideo || isAudio;

          return (
            <div 
              key={msg.id} 
              className={`flex group ${isMe ? 'justify-end' : 'justify-start'}`}
              onMouseEnter={() => setHoveredMessageId(msg.id)}
              onMouseLeave={() => setHoveredMessageId(null)}
            >
              {isMe && hoveredMessageId === msg.id && (
                <button
                  type="button"
                  onClick={() => handleDeleteMessage(msg.id)}
                  className="mr-2 self-center rounded-full p-1.5 action-gradient-delete"
                  aria-label="Delete message"
                >
                  <Trash2 className="size-4" />
                </button>
              )}
              <div
                className={cn(
                  'max-w-[85%] rounded-2xl px-1 py-1 overflow-hidden',
                  isMe
                    ? 'bg-[#9e00c7]/[0.16] dark:bg-[#e789ff]/[0.16] text-foreground rounded-br-md'
                    : isTipDemand ? 'bg-amber-500/15 border border-amber-500/30 text-foreground rounded-bl-md' : 'bg-card border border-border text-foreground rounded-bl-md shadow-sm',
                  hasMedia && 'w-full max-w-[280px]'
                )}
              >
                {/* Media Content */}
                {hasMedia && <MediaBubble msg={msg} onImageClick={(url) => setPreviewImageUrl(url)} />}

                <div className="px-3 py-2">
                    <ReplyQuote message={msg} myId={me?.id} />
                    {isTipDemand && (
                        <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-500 dark:text-amber-300">
                            <Smile className="size-3" />
                            Tip Request
                        </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap break-words">
                        {isTipDemand ? `${msg.body || 'Requested a tip'} - ₹${msg.tip_amount}` : msg.body}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between gap-4">
                    <p className={`text-[10px] uppercase font-bold tracking-tighter ${isMe ? 'text-foreground/70' : 'text-muted-foreground'}`}>
                        {msg.edited_at ? 'Edited · ' : ''}{formatTime(msg.created_at)}
                    </p>
                    {isMe && msg.read_at && (
                        <div className="flex items-center gap-1">
                            <span className="text-[9px] font-bold text-pink-700 dark:text-pink-400 uppercase">Read</span>
                            <div className="size-1 rounded-full bg-pink-700 dark:bg-pink-400" />
                        </div>
                    )}
                    </div>
                </div>
              </div>
            </div>
          );
        }) : (
            <div className="flex-1 flex flex-col items-center justify-center py-20 opacity-40">
                <MessageCircle className="size-12 mb-4" />
                <p className="text-sm">Send the first message to {partnerDisplayName}</p>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Bottom input bar */}
      <div className="shrink-0 border-t border-border bg-card p-2 pb-6">
        {PAYMENTS_ENABLED && (
        <div
        className={`mb-2 flex w-full items-center gap-2 ${
          creatorTipRequest && creatorTipBannerVisible ? 'justify-between' : 'justify-end'
        }`}
      >
        {creatorTipRequest && creatorTipBannerVisible && (
          <button
            type="button"
            onClick={showTipsComingSoon}
            className="rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-left text-xs font-medium text-amber-700 dark:text-amber-200 whitespace-nowrap sm:text-sm"
          >
            {creatorTipRequest.message}
            <span className="text-amber-600 dark:text-amber-200/80"> · Coming soon</span>
          </button>
        )}
  
        <button
          type="button"
          onClick={showTipsComingSoon}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20"
        >
          <IndianRupee className="size-3.5" aria-hidden />
          Send Tip
        </button>
      </div>
        )}

          {showEmoji && (
          <div className="absolute bottom-[4.5rem] left-2 z-50">
            <EmojiPicker emojiStyle={'native' as EmojiStyle} onEmojiClick={(e) => setDraft(prev => clean.text(prev + e.emoji))} theme={(resolvedTheme === 'dark' ? 'dark' : 'light') as unknown as Theme} />
          </div>
          )}
        <div className="relative flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Emoji"
            onClick={handleAddEmoji}
            className="shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Smile className="size-5" />
          </Button>
          {/* Media sending disabled for fans in this version */}
          <Input
            ref={messageInputRef}
            placeholder="Type a message"
            autoFocus
            spellCheck={false}
            className="h-12 flex-1 rounded-full px-4 text-[16px] md:text-[16px] border-input bg-muted text-foreground placeholder:text-muted-foreground selection:bg-pink-500/40"
            value={draft}
            onChange={(e) => setDraft(clean.text(e.target.value))}
            maxLength={LIMITS.message.max}
            onBlur={handleMessageInputBlur}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <Button
            size="icon"
            aria-label="Send"
            onClick={handleSend}
            disabled={!draft.trim() || sendMessageMutation.isPending}
            className="size-12 shrink-0 rounded-full bg-pink-600 text-white hover:bg-pink-500 disabled:opacity-40"
          >
            {sendMessageMutation.isPending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
          </Button>
        </div>
      </div>

      {reporting && (
        <ReportDialog
          target={{ target_type: 'user', target_id: id }}
          onClose={() => setReporting(false)}
        />
      )}

      {confirming && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onClose={() => setConfirming(null)}
          aria-labelledby="confirm-title"
          className="w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-2xl backdrop:bg-black/60"
        >
          <h2 id="confirm-title" className="text-base font-semibold">
            {confirming === 'clear' ? 'Clear messages?' : 'Delete from Messages?'}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {confirming === 'clear'
              ? `This deletes all messages with ${partnerDisplayName} for both of you. This cannot be undone.`
              : `This deletes all messages with ${partnerDisplayName} for both of you and removes them from your Messages list. This cannot be undone.`}
          </p>
          <div className="mt-6 flex gap-3">
            <Button
              variant="outline"
              className="flex-1 rounded-full"
              onClick={() => setConfirming(null)}
              disabled={clearThreadMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              className="flex-1 rounded-full bg-red-600 text-white hover:bg-red-700"
              onClick={handleConfirm}
              disabled={clearThreadMutation.isPending}
            >
              {clearThreadMutation.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : confirming === 'clear' ? (
                'Clear'
              ) : (
                'Delete'
              )}
            </Button>
          </div>
        </dialog>
      )}

      <ImageViewer 
        open={!!previewImageUrl} 
        src={previewImageUrl || ''} 
        alt="Message image"
        onClose={() => setPreviewImageUrl(null)}
      />
    </div>
  );
}
