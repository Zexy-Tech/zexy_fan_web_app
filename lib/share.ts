import { toast } from '@/lib/toast';

/** Opens the phone's share sheet with a link to `path`; copies the link where there is no share sheet. */
export async function shareLink(path: string, title?: string) {
  const url = new URL(path, window.location.origin).href;
  try {
    if (navigator.share) {
      await navigator.share({ title, url });
    } else {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    }
  } catch (error) {
    if ((error as Error).name !== 'AbortError') toast.error('Could not share the link'); // AbortError: closed the sheet
  }
}
