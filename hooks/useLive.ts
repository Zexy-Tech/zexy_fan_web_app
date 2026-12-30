import { useQuery } from '@tanstack/react-query';
import { useAuthContext } from '@/hooks/useAuth';
import { useMySubscriptions } from '@/hooks/useSubscriptions';
import { liveService } from '@/services/live';

export function useActiveLives() {
  return useQuery({
    queryKey: ['live', 'active'],
    queryFn: () => liveService.getActiveLives(),
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}

export function useLive(roomId: string) {
  return useQuery({
    queryKey: ['live', roomId],
    queryFn: () => liveService.getLive(roomId),
    enabled: !!roomId,
  });
}

/** The creator's live right now, if any. Refreshes by itself, unlike `is_live` on creator data. */
// ponytail: the list endpoint returns at most 100 lives; page it if more creators are ever live at once
export function useCreatorLive(creatorId: number | undefined) {
  const { data: lives } = useActiveLives();
  return lives?.find((live) => live.creator_uid === creatorId);
}

/** Lives of creators the signed-in fan subscribes to. */
export function useSubscribedLives() {
  const { user } = useAuthContext();
  const { data: lives } = useActiveLives();
  const { data: subs } = useMySubscriptions();
  if (!user || !lives || !subs) return [];
  const mine = new Set(subs.filter((s) => s.status === 'active').map((s) => s.creator_uid));
  return lives.filter((live) => mine.has(live.creator_uid));
}
