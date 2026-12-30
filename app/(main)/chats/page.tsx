'use client';

import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { MessageCircle, MessagePlus, Loader2 } from '@/components/ui/icons';
import { formatDate, getMediaUrl } from '@/lib/utils';
import { useConversations } from '@/hooks/useMessages';
import { toUserCode } from '@/lib/userCode';

function formatChatTimestamp(value: string) {
  const date = new Date(value);
  const now = new Date();

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }

  return formatDate(value);
}

function ChatList() {
  const { data: conversations, isLoading } = useConversations();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!conversations || conversations.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <MessageCircle className="size-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground">No conversations yet</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mb-20 divide-y border-b">
      {conversations.map((chat) => (
        <Link
          key={chat.other_user_id}
          href={`/chats/${chat.other_user_code || toUserCode(chat.other_user_id, 'creator')}`}
          className="block cursor-pointer px-4 py-3 hover:bg-accent/40"
        >
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold flex-shrink-0 overflow-hidden border border-white/5 shadow-sm">
              {chat.other_user_avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={getMediaUrl(chat.other_user_avatar) || ''} 
                  alt={chat.other_user_username || ''} 
                  className="h-full w-full object-cover" 
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                chat.other_user_name?.[0] || chat.other_user_username?.[0] || 'U'
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <p className="font-semibold truncate">
                  {chat.other_user_name || (chat.other_user_username ? `@${chat.other_user_username}` : 'Creator')}
                </p>
                <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                  {formatChatTimestamp(chat.last_message_at)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <p className={chat.unread_count > 0 ? "text-sm font-medium text-foreground truncate" : "text-sm text-muted-foreground truncate"}>
                  {chat.last_message}
                </p>
                {chat.unread_count > 0 && (
                  <span className="ml-2 flex-shrink-0 bg-primary text-primary-foreground text-[10px] font-bold rounded-full size-2 flex items-center justify-center" />
                )}
              </div>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function ChatsPage() {
  return (
    <>
      <ChatList />
      {/* Fans can only message creators they subscribe to, so "New" opens that list. */}
      <Link
        href="/subscriptions"
        aria-label="New message"
        className="fab-collapse fixed bottom-20 right-4 z-40 flex h-[60px] items-center overflow-hidden rounded-full border border-primary/25 bg-background bg-gradient-to-br from-primary/30 to-pink-500/10 shadow-lg shadow-primary/20 md:bottom-6"
      >
        <span className="grid w-[58px] shrink-0 place-items-center text-primary">
          <MessagePlus className="size-6" aria-hidden />
        </span>
        <span className="fab-collapse-label -ml-1.5 shrink-0 whitespace-nowrap pr-5 text-base font-normal text-foreground">
          New
        </span>
      </Link>
    </>
  );
}
