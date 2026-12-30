// Kept apart from useLive.ts: livekit-client is large and only the live room should load it.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AxiosError } from 'axios';
import { DisconnectReason, Room, RoomEvent, Track } from 'livekit-client';
import { liveService } from '@/services/live';
import { applyChat, CHAT_TOPIC, encodeChat, type LiveComment } from '@/lib/liveChat';

export type WatchState =
  | 'connecting'
  | 'waiting' // in the room, but no video from the creator (yet, or they are reconnecting)
  | 'live'
  | 'ended'
  | 'subscribers-only'
  | 'other-tab'
  | 'error';

const isCreator = (p: { identity: string }) => p.identity.startsWith('creator-');

/** Joins a live as a viewer and plays it in the <video> given by `videoRef`. */
export function useWatchLive(roomId: string) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const roomRef = useRef<Room | null>(null);
  const [state, setState] = useState<WatchState>('connecting');
  const [viewers, setViewers] = useState(0);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!roomId) {
      setState('ended');
      return;
    }
    let left = false;
    // Video quality follows the size of the player and the fan's connection
    const room = new Room({ adaptiveStream: true });
    roomRef.current = room;
    setState('connecting');
    setComments([]);

    const refresh = () => {
      const remote = Array.from(room.remoteParticipants.values());
      setViewers(remote.filter((p) => !isCreator(p)).length + 1);
      const playing = remote.some(
        (p) => isCreator(p) && p.getTrackPublication(Track.Source.Camera)?.isSubscribed
      );
      setState(playing ? 'live' : 'waiting');
    };

    room
      .on(RoomEvent.ParticipantConnected, refresh)
      .on(RoomEvent.ParticipantDisconnected, refresh)
      .on(RoomEvent.TrackSubscribed, (track) => {
        if (videoRef.current) track.attach(videoRef.current);
        refresh();
      })
      .on(RoomEvent.TrackUnsubscribed, (track) => {
        track.detach();
        refresh();
      })
      .on(RoomEvent.AudioPlaybackStatusChanged, () => setSoundBlocked(!room.canPlaybackAudio))
      .on(RoomEvent.DataReceived, (payload, sender, _kind, topic) => {
        if (topic === CHAT_TOPIC && sender) setComments((prev) => applyChat(prev, payload, sender));
      })
      .on(RoomEvent.Disconnected, (reason) => {
        if (left) return;
        if (reason === DisconnectReason.ROOM_DELETED) setState('ended');
        else if (reason === DisconnectReason.DUPLICATE_IDENTITY) setState('other-tab');
        else setState('error');
      });

    (async () => {
      try {
        const access = await liveService.join(roomId);
        if (left) return;
        await room.connect(access.livekit_url, access.token);
        if (left) {
          room.disconnect();
          return;
        }
        refresh();
      } catch (err) {
        if (left) return;
        const message = err instanceof AxiosError ? String(err.response?.data?.message ?? '') : '';
        if (message.startsWith('LIVE_SUBSCRIBERS_ONLY')) setState('subscribers-only');
        else if (message.startsWith('LIVE_LIVE_SESSION_ACTIVE')) setState('ended'); // "not active"
        else {
          console.error('[Live] Could not join:', err);
          setState('error');
        }
      }
    })();

    return () => {
      left = true;
      roomRef.current = null;
      room.disconnect();
    };
  }, [roomId, attempt]);

  const sendComment = useCallback(async (text: string) => {
    const me = roomRef.current?.localParticipant;
    if (!me) throw new Error('Not connected');
    const payload = encodeChat({ type: 'chat', text });
    await me.publishData(payload, { reliable: true, topic: CHAT_TOPIC });
    setComments((prev) => applyChat(prev, payload, me));
  }, []);

  return {
    videoRef,
    state,
    viewers,
    comments,
    sendComment,
    soundBlocked,
    enableSound: () => roomRef.current?.startAudio(),
    retry: () => setAttempt((n) => n + 1),
  };
}
