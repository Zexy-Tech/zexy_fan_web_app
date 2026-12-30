'use client';

import type { Message } from '@/services/messages';
import { cn, formatCurrency } from '@/lib/utils';
import { CheckCircle2, Coins } from '@/components/ui/icons';

interface TipDemandMessageProps {
  message: Message;
  creatorDisplayName: string;
  /** True when the current user sent this message (fan app: tip demands are always from the creator). */
  mine: boolean;
}

export function TipDemandMessage({
  message: m,
  creatorDisplayName,
  mine,
}: TipDemandMessageProps) {
  const amount = m.tip_amount != null ? Number(m.tip_amount) : 0;
  const paid = !!m.tip_paid;
  const note = m.body?.trim();

  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[90%] rounded-2xl px-4 py-3 text-sm shadow-md border',
          paid
            ? 'bg-muted/80 border-emerald-500/30'
            : 'bg-gradient-to-br from-amber-950/40 via-background to-violet-950/30 border-amber-500/20'
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="size-9 rounded-full bg-amber-500/15 flex items-center justify-center shrink-0">
              <Coins className="size-4 text-amber-400" aria-hidden />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-foreground leading-tight">
                {paid && !mine
                  ? 'You sent this tip'
                  : paid
                    ? 'Tip recorded'
                    : `${creatorDisplayName} requested a tip`}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {paid && !mine
                  ? 'Thanks for supporting your creator.'
                  : paid
                    ? 'Payment is logged on this chat.'
                    : 'Tips are coming soon.'}
              </p>
            </div>
          </div>
          {paid ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold uppercase tracking-wide px-2 py-1 shrink-0">
              <CheckCircle2 className="size-3" />
              Paid
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-semibold uppercase tracking-wide px-2 py-1 shrink-0">
              Coming soon
            </span>
          )}
        </div>

        <p className="text-lg font-bold tabular-nums mt-3 text-foreground">
          {formatCurrency(amount)}
        </p>

        {note ? (
          <p className="mt-2 text-muted-foreground whitespace-pre-wrap break-words border-t border-border/50 pt-2 text-xs">
            {note}
          </p>
        ) : null}

        <p className="text-[10px] mt-2 opacity-70 text-muted-foreground">
          {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}
