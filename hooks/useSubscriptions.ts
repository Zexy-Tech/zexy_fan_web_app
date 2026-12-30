import { useQuery, useMutation } from '@tanstack/react-query';
import { subscriptionService } from '@/services/subscriptions';
import { useAuthContext } from '@/hooks/useAuth';
import { queryClient } from '@/lib/queryClient';

export function useCreatorPlans(creatorId: number) {
  return useQuery({
    queryKey: ['creator', creatorId, 'plans'],
    queryFn: () => subscriptionService.getCreatorPlans(creatorId),
    enabled: !!creatorId,
  });
}

export function useMySubscriptions() {
  const { isAuthenticated } = useAuthContext();

  return useQuery({
    queryKey: ['subscriptions', 'my'],
    queryFn: () => subscriptionService.getMySubscriptions(),
    enabled: isAuthenticated,
  });
}

export function useJoinPlan() {
  return useMutation({
    mutationFn: (planId: number) => subscriptionService.joinPlan(planId),
    // Membership decides what is locked, so everything showing locked state is stale.
    onSuccess: () =>
      Promise.all(
        ['subscriptions', 'creator', 'creators', 'content', 'feed', 'saved-content'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] })
        )
      ),
  });
}
