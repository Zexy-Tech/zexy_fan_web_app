/** Live-stream chat, sent over LiveKit data messages. Keep in step with the copy in the other app. */
export const CHAT_TOPIC = 'chat';
const MAX_COMMENTS = 200;
const MAX_TEXT = 300;

/** One-tap comments; they show in the chat like any other. */
export const QUICK_REACTIONS = [
  { emoji: '❤️', label: 'heart' },
  { emoji: '👍', label: 'like' },
  { emoji: '🔥', label: 'fire' },
  { emoji: '👏', label: 'clap' },
  { emoji: '😂', label: 'laugh' },
];

export type LiveComment = {
  id: string;
  username: string;
  text: string;
  pinned?: boolean;
  /** How many times in a row the sender sent this same text */
  count?: number;
};
export type ChatEvent =
  | { type: 'chat'; text: string }
  | { type: 'pin'; id: string; pinned: boolean }
  | { type: 'remove'; id: string };

export const encodeChat = (event: ChatEvent) =>
  new TextEncoder().encode(
    JSON.stringify({ ...event, key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` })
  );

/**
 * Adds, pins or removes a comment. `sender` comes from the LiveKit token the API issued, so names can't be
 * faked and only the creator (identity "creator-…") can pin or remove. Anything malformed is ignored.
 */
export function applyChat(
  comments: LiveComment[],
  payload: Uint8Array,
  sender: { identity: string; name?: string }
): LiveComment[] {
  let event: { type?: string; text?: unknown; key?: string; id?: string; pinned?: boolean } | null;
  try {
    event = JSON.parse(new TextDecoder().decode(payload));
  } catch {
    return comments;
  }

  if (event?.type === 'chat' && typeof event.text === 'string' && event.text.trim()) {
    const id = `${sender.identity}:${event.key}`;
    if (comments.some((c) => c.id === id)) return comments;
    const text = event.text.trim().slice(0, MAX_TEXT);
    // Repeats (e.g. tapping a heart) add up on one line instead of pushing other comments away
    const last = comments[comments.length - 1];
    if (last?.text === text && last.id.startsWith(`${sender.identity}:`)) {
      return [...comments.slice(0, -1), { ...last, count: (last.count ?? 1) + 1 }];
    }
    const next = [...comments, { id, username: sender.name || 'fan', text }];
    return next.length > MAX_COMMENTS ? next.slice(-MAX_COMMENTS) : next;
  }
  if (!sender.identity.startsWith('creator-')) return comments;
  if (event?.type === 'pin') {
    return comments.map((c) => (c.id === event.id ? { ...c, pinned: event.pinned === true } : c));
  }
  if (event?.type === 'remove') return comments.filter((c) => c.id !== event.id);
  return comments;
}
