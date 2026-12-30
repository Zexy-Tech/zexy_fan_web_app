'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Flag } from '@/components/ui/icons';
import { ReportDialog } from '@/components/report-dialog';
import { useAuthContext } from '@/hooks/useAuth';
import type { ReportTarget } from '@/services/reports';

/** Opens the report form; guests are sent to log in first. */
export function ReportButton({ target, label, className }: { target: ReportTarget; label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuthContext();
  const { push } = useRouter();
  const pathname = usePathname();

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => (isAuthenticated ? setOpen(true) : push(`/login?next=${encodeURIComponent(pathname)}`))}
      >
        <Flag className="size-3.5" aria-hidden />
        {label}
      </button>
      {open && <ReportDialog target={target} onClose={() => setOpen(false)} />}
    </>
  );
}
