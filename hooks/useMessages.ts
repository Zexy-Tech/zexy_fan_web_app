import { useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { messageService } from '@/services/messages';
import { queryClient } from '@/lib/queryClient';
import { useAuthContext } from '@/hooks/useAuth';
import { mapMessageToConversationPreview } from '@/lib/message-conversations';
import { subscribeToChatRelay } from '@/services/firebase-chat';

export function useConversations() {
  const { user } = useAuthContext();

  const query = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      const rows = await messageService.getConversations();
      if (!user) return [];
      return rows.map((m) => mapMessageToConversationPreview(m, user.id));
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (!user?.id) return;
    const unsub = subscribeToChatRelay(user.id, () => {
      queryClient.invalidateQueries({ queryKey: ['conversations', user.id] });
    });

    return () => {
      if (unsub) unsub();
    };
  }, [user?.id]);

  return query;
}

export function useMessageThread(creatorId: number) {
  const { user } = useAuthContext();

  const query = useQuery({
    queryKey: ['messages', 'thread', creatorId],
    queryFn: () => messageService.getThread(creatorId),
    enabled: !!creatorId,
    refetchInterval: 10000,
  });

  useEffect(() => {
    if (!user?.id || !creatorId) return;
    const unsub = subscribeToChatRelay(user.id, () => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread', creatorId] });
    });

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
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useClearChat() {
  return useMutation({
    mutationFn: ({ creatorId }: { creatorId: number }) => messageService.clearChat(creatorId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread', variables.creatorId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useSendMessage() {
  return useMutation({
    mutationFn: ({ creatorId, body }: { creatorId: number; body: string }) =>
      messageService.sendMessage(creatorId, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['messages', 'thread', variables.creatorId] });
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useMarkAsRead() {
  return useMutation({
    mutationFn: (messageId: number) => messageService.markAsRead(messageId),
  });
}
