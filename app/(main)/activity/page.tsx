'use client';

import React from 'react';
import { useActivity } from '@/hooks/useActivity';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  AlertCircle, Bell, Bookmark, CheckCircle2, Coins, CreditCard, Crown, Eraser, Eye, Flag,
  Heart, Image, Loader2, Lock, LogIn, LogOut, MessageSquare, Package, Pause, Pencil,
  PlayCircle, Radio, RefreshCw, Send, Settings, Shield, Sparkles, Trash2, User, Video,
  Volume2, VolumeX, XCircle,
} from '@/components/ui/icons';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { PAYMENTS_ENABLED } from '@/lib/features';

const EVENT_CONFIG: Record<string, { icon: React.ElementType, label: string, color: string }> = {
  subscription_purchased: { icon: CreditCard, label: 'Joined a creator', color: 'text-purple-400' },
  content_unlocked: { icon: Lock, label: 'Content Unlock', color: 'text-pink-400' },
  product_purchased: { icon: Package, label: 'Product', color: 'text-yellow-400' },
  message_paid: { icon: MessageSquare, label: 'Paid DM', color: 'text-blue-400' },
  tip_received: { icon: Heart, label: 'Tip Sent', color: 'text-red-400' },
  content_posted: { icon: Send, label: 'Content Posted', color: 'text-green-400' },
  content_updated: { icon: Pencil, label: 'Content Updated', color: 'text-blue-400' },
  content_deleted: { icon: Trash2, label: 'Content Deleted', color: 'text-red-400' },
  profile_updated: { icon: User, label: 'Profile Updated', color: 'text-blue-400' },
  settings_changed: { icon: Settings, label: 'Settings Changed', color: 'text-zinc-400' },
  login_success: { icon: LogIn, label: 'Logged In', color: 'text-green-400' },
  login_failed: { icon: AlertCircle, label: 'Login Refused', color: 'text-red-400' },
  session_revoked: { icon: LogOut, label: 'Logged Out a Device', color: 'text-zinc-400' },
  account_created: { icon: Sparkles, label: 'Account Created', color: 'text-purple-400' },
  onboarding_completed: { icon: CheckCircle2, label: 'Sign-up Completed', color: 'text-green-400' },
  logout: { icon: LogOut, label: 'Logged Out', color: 'text-zinc-400' },
  avatar_updated: { icon: Image, label: 'Profile Photo Changed', color: 'text-blue-400' },
  social_stats_refreshed: { icon: RefreshCw, label: 'Follower Counts Refreshed', color: 'text-blue-400' },
  account_deactivated: { icon: Pause, label: 'Account Deactivated', color: 'text-red-400' },
  account_reactivated: { icon: PlayCircle, label: 'Account Reactivated', color: 'text-green-400' },
  account_deleted: { icon: Trash2, label: 'Account Deletion Requested', color: 'text-red-400' },
  role_switched: { icon: RefreshCw, label: 'Account Type Switched', color: 'text-purple-400' },
  product_created: { icon: Package, label: 'Product Added', color: 'text-green-400' },
  product_updated: { icon: Pencil, label: 'Product Updated', color: 'text-blue-400' },
  product_deleted: { icon: Trash2, label: 'Product Deleted', color: 'text-red-400' },
  plan_created: { icon: Crown, label: 'Plan Created', color: 'text-green-400' },
  plan_updated: { icon: Pencil, label: 'Plan Updated', color: 'text-blue-400' },
  plan_deleted: { icon: Trash2, label: 'Plan Deleted', color: 'text-red-400' },
  live_started: { icon: Radio, label: 'Went Live', color: 'text-green-400' },
  live_ended: { icon: Radio, label: 'Live Ended', color: 'text-zinc-400' },
  live_joined: { icon: Radio, label: 'Joined a Live', color: 'text-pink-400' },
  video_call_started: { icon: Video, label: 'Video Call Started', color: 'text-green-400' },
  video_call_ended: { icon: Video, label: 'Video Call Ended', color: 'text-zinc-400' },
  fan_blocked: { icon: XCircle, label: 'Fan Blocked', color: 'text-red-400' },
  fan_unblocked: { icon: CheckCircle2, label: 'Fan Unblocked', color: 'text-green-400' },
  message_sent: { icon: Send, label: 'Message Sent', color: 'text-blue-400' },
  message_edited: { icon: Pencil, label: 'Message Edited', color: 'text-blue-400' },
  message_deleted: { icon: Trash2, label: 'Message Deleted', color: 'text-red-400' },
  thread_cleared: { icon: Eraser, label: 'Messages Cleared', color: 'text-red-400' },
  thread_muted: { icon: VolumeX, label: 'Messages Muted', color: 'text-zinc-400' },
  thread_unmuted: { icon: Volume2, label: 'Messages Unmuted', color: 'text-blue-400' },
  thread_pinned: { icon: Bookmark, label: 'Messages Pinned', color: 'text-blue-400' },
  thread_unpinned: { icon: Bookmark, label: 'Messages Unpinned', color: 'text-zinc-400' },
  tip_requested: { icon: Coins, label: 'Tip Requested', color: 'text-yellow-400' },
  payout_requested: { icon: Coins, label: 'Payout Requested', color: 'text-yellow-400' },
  content_opened: { icon: Eye, label: 'Post Opened', color: 'text-zinc-400' },
  content_liked: { icon: Heart, label: 'Post Liked', color: 'text-red-400' },
  content_unliked: { icon: Heart, label: 'Post Unliked', color: 'text-zinc-400' },
  content_saved: { icon: Bookmark, label: 'Post Saved', color: 'text-yellow-400' },
  content_unsaved: { icon: Bookmark, label: 'Post Unsaved', color: 'text-zinc-400' },
  product_liked: { icon: Heart, label: 'Product Liked', color: 'text-red-400' },
  product_unliked: { icon: Heart, label: 'Product Unliked', color: 'text-zinc-400' },
  product_saved: { icon: Bookmark, label: 'Product Saved', color: 'text-yellow-400' },
  product_unsaved: { icon: Bookmark, label: 'Product Unsaved', color: 'text-zinc-400' },
  report_sent: { icon: Flag, label: 'Report Sent', color: 'text-red-400' },
  notification_deleted: { icon: Bell, label: 'Notification Removed', color: 'text-zinc-400' },
};

export default function ActivityPage() {
  const { data, isLoading, isError, hasNextPage, isFetchingNextPage, fetchNextPage } = useActivity();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="size-8 animate-spin text-purple-500" />
      </div>
    );
  }

  const items = data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      <div className="space-y-1">
        <h1 className="text-lg font-bold">Activity History</h1>
        <p className="text-muted-foreground text-sm">Everything you have done on Zexy, newest first</p>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <Card className="bg-card border-border shadow-sm">
            <CardContent className="py-10 text-center text-muted-foreground">
              {isError ? 'Could not load your activity. Please try again.' : 'No activity recorded yet'}
            </CardContent>
          </Card>
        ) : (
          items.map((item) => {
            const config = EVENT_CONFIG[item.event_type] || { icon: Shield, label: item.event_type, color: 'text-muted-foreground' };
            const Icon = config.icon;

            return (
              <Card key={item.id} className="bg-card border-border hover:bg-muted/60 shadow-sm">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={cn("p-2 rounded-xl bg-muted", config.color)}>
                    <Icon className="size-5" />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate first-letter:uppercase text-foreground">
                      {config.label.replace(/_/g, ' ')}
                      {item.metadata?.title && (
                        <span className="font-normal text-muted-foreground"> · {item.metadata.title}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(item.created_at), 'dd MMM yyyy, hh:mm a')}
                    </p>
                  </div>

                  {PAYMENTS_ENABLED && item.amount && (
                    <div className="text-right">
                      <p className="text-sm font-bold text-foreground">₹{item.amount}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
        {hasNextPage && (
          <Button variant="outline" className="w-full" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
            {isFetchingNextPage ? 'Loading…' : 'Show more'}
          </Button>
        )}
      </div>
    </div>
  );
}
