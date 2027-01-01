import type { Unsubscribe } from 'firebase/firestore';
import { getFirestoreDb } from '@/lib/firebase';

/**
 * Firestore is a relay only — it never holds messages. The API bumps `message_relay/{uid}` = { ts } on every
 * message change for both participants; we listen to our own doc and the caller refetches from the API (MySQL).
 *
 * Loads Firestore on first use (keeps the SDK out of page bundles) and returns a cleanup function right
 * away, so callers' effects can unsubscribe whether or not the listener has attached yet.
 */
export function subscribeToMessageRelay(
  currentUid: number,
  onPing: () => void,
  onConnected?: (connected: boolean) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  let unsub: Unsubscribe | null = null;
  let cancelled = false;
  Promise.all([import('firebase/firestore'), getFirestoreDb()])
    .then(([fs, db]) => {
      if (cancelled || !db) return;
      let first = true;
      unsub = fs.onSnapshot(
        fs.doc(db, 'message_relay', String(currentUid)),
        () => {
          // The first snapshot is the current state, not a change — the queries already loaded from the API.
          if (first) {
            first = false;
            onConnected?.(true);
            return;
          }
          onPing();
        },
        (error) => {
          onConnected?.(false);
          if (onError) onError(error);
          else console.warn('[MessageRelay] listener error:', error);
        }
      );
    })
    .catch((err) => {
      if (onError && err instanceof Error) onError(err);
    });
  return () => {
    cancelled = true;
    unsub?.();
  };
}
