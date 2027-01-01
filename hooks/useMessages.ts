import { useEffect, useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { messageService } from '@/services/messages';
import { queryClient } from '@/lib/queryClient';
import { useAuthContext } from '@/hooks/useAuth';
import { mapMessageToThread } from '@/lib/message-threads';
import { subscribeToMessageRelay } from '@/services/message-relay';

export function useThreads() {
  const { user } = useAuthContext();

  const query = useQuery({
    queryKey: ['threads', user?.id],
    queryFn: async () => {
      const rows = await messageService.getThreads();
      if (!user) return [];
      return rows.map((m) => mapMessageToThread(m, user.id));
    },
    enabled: !!user,
    refetchInterval: 30000, // fallback only — the message relay below announces changes at once
  });

  useEffect(() => {
    if (!user?.id) return;
    const unsub = subscribeToMessageRelay(user.id, () => {
      queryClient.invalidateQueries({ queryKey: ['threads', user.id] });
    });

    return () => {
      if (unsub) unsub();
    };
  }, [user?.id]);

  return query;
}

export function useMessageThread(creatorId: number) {
  const { user } = useAuthContext();
  const [relayUp, setRelayUp] = useState(false);

  const query = useQuery({
    queryKey: ['messages', 'thread', creatorId],
    queryFn: () => messageService.getThread(creatorId),
    enabled: !!creatorId,
    // The relay below announces changes at once; poll often only while it isn't connected
    refetchInterval: relayUp ? 60000 : 10000,
  });

  useEffect(() => {
    if (!user?.id || !creatorId) return;
    const unsub = subscribeToMessageRelay(user.id, () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread', creatorId] });
    }, setRelayUp);

    return () => {
      if (unsub) unsub();
    };
  }, [user?.id, creatorId]);

  return query;
}

export function useDeleteMessage() {
  return useMutation({
    mutationFn: ({ messageId }: { messageId: number }) => messageService.deleteMessage(messageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread'] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });
}

export function useClearThread() {
  return useMutation({
    mutationFn: ({ creatorId }: { creatorId: number }) => messageService.clearThread(creatorId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread', variables.creatorId] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });
}

export function useSendMessage() {
  return useMutation({
    mutationFn: ({ creatorId, body }: { creatorId: number; body: string }) =>
      messageService.sendMessage(creatorId, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread', variables.creatorId] });
      queryClient.invalidateQueries({ queryKey: ['threads'] });
    },
  });
}

export function useMarkAsRead() {
  return useMutation({
    mutationFn: (messageId: number) => messageService.markAsRead(messageId),
  });
}
