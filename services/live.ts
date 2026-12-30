import { apiClient } from '@/lib/axios';

export interface LiveSession {
  id: number;
  room_id: string;
  creator_uid: number;
  creator_username: string;
  creator_name: string;
  creator_avatar: string | null;
  status: 'active' | 'ended';
  viewer_count: number;
  subscribers_only: boolean;
}

/** Permission to watch, issued by the API only to fans who may enter this live. */
export interface LiveAccess {
  livekit_url: string;
  token: string;
}

export const liveService = {
  /**
   * List all currently active live sessions.
   */
  getActiveLives: async (): Promise<LiveSession[]> => {
    const response = await apiClient.get('/api/v1/common/live');
    const payload = response.data;
    // Handle the standard wrapper: { success: true, data: [...] }
    return payload.data ?? payload;
  },

  getLive: async (roomId: string): Promise<LiveSession> =>
    (await apiClient.get(`/api/v1/common/live/${roomId}`)).data.data,

  join: async (roomId: string): Promise<LiveAccess> =>
    (await apiClient.post(`/api/v1/common/live/${roomId}/join`)).data.data,
};
