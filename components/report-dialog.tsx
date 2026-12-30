'use client';

import { useState, type FormEvent } from 'react';
import { Loader2 } from '@/components/ui/icons';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import { REPORT_REASONS, reportsService, type ReportReason, type ReportTarget } from '@/services/reports';

/** Asks why, then sends the report to the Zexy team. Render it only while open. */
export function ReportDialog({ target, onClose }: { target: ReportTarget; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reason || sending) return;
    setSending(true);
    try {
      await reportsService.create({ ...target, reason, details: details.trim() || undefined });
      toast.success('Report sent. Our team will review it.');
      onClose();
    } catch {
      toast.error('Could not send the report. Please try again.');
      setSending(false);
    }
  };

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onClose={onClose}
      // Escape should close this form, not the post behind it
      onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
      aria-labelledby="report-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-2xl backdrop:bg-black/60"
    >
      <form onSubmit={submit}>
        <h2 id="report-title" className="text-base font-semibold">
          {target.target_type === 'content' ? 'Report this post' : 'Report this account'}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">They won&apos;t be told who reported them.</p>
        <fieldset className="mt-4 space-y-1">
          <legend className="sr-only">Reason</legend>
          {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
            <label key={key} className="flex cursor-pointer items-center gap-3 py-1.5 text-sm">
              <input
                type="radio"
                name="reason"
                value={key}
                checked={reason === key}
                onChange={() => setReason(key)}
                className="size-4 accent-pink-500"
              />
              {REPORT_REASONS[key]}
            </label>
          ))}
        </fieldset>
        <textarea
          aria-label="More details (optional)"
          placeholder="More details (optional)"
          value={details}
          maxLength={1000}
          rows={2}
          onChange={(e) => setDetails(e.target.value)}
          className="mt-3 w-full resize-none rounded-2xl border border-border bg-background px-3 py-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
        />
        <div className="mt-4 flex gap-3">
          <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={onClose} disabled={sending}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="flex-1 rounded-full bg-red-600 text-white hover:bg-red-700"
            disabled={!reason || sending}
          >
            {sending ? <Loader2 className="size-4 animate-spin" /> : 'Report'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
