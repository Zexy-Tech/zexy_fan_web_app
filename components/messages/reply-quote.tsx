import type { Message } from '@/services/messages';

const MEDIA_LABEL: Partial<Record<Message['message_type'], string>> = {
  image: 'Photo',
  audio: 'Audio',
  video: 'Video',
};

/** The message being replied to, shown inside the reply's bubble. */
export function ReplyQuote({ message, myId }: { message: Message; myId?: number }) {
  if (!message.reply_to_id) return null;
  const original = message.reply_to;
  const partner = message.sender_uid === myId ? message.receiver_username : message.sender_username;

  return (
    <div className="mb-1.5 rounded-md border-l-[3px] border-primary bg-foreground/5 px-2 py-1 text-xs">
      {original ? (
        <>
          <p className="font-bold text-primary">{original.sender_uid === myId ? 'You' : partner}</p>
          <p className="line-clamp-2 break-words text-foreground/75">
            {original.body || MEDIA_LABEL[original.message_type]}
          </p>
        </>
      ) : (
        <p className="italic text-foreground/75">Original message was deleted</p>
      )}
    </div>
  );
}
