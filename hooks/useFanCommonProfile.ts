import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthContext } from '@/hooks/useAuth';
import { commonProfileService } from '@/services/commonProfile';
import type { FanCommonProfile, UpdateCommonProfilePayload } from '@/services/commonProfile';

export function useFanCommonProfile() {
  const { isAuthenticated } = useAuthContext();

  return useQuery({
    queryKey: ['common', 'profile'],
    queryFn: () => commonProfileService.getProfile(),
    enabled: isAuthenticated,
    staleTime: 60_000,
  });
}

export function useUpdateFanCommonProfile() {
  const queryClient = useQueryClient();
  const { updateUser } = useAuthContext();

  return useMutation({
    mutationFn: (payload: UpdateCommonProfilePayload) => commonProfileService.updateProfile(payload),
    onSuccess: (data: FanCommonProfile) => {
      void queryClient.invalidateQueries({ queryKey: ['common', 'profile'] });
      updateUser({
        name: data.name,
        username: data.username,
        mobile: data.mobile,
        avatar: data.avatar,
        ...(data.has_completed_onboarding != null && { has_completed_onboarding: data.has_completed_onboarding }),
      });
    },
  });
}
