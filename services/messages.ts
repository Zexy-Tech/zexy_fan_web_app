import { apiClient } from '@/lib/axios';

// ============================================================================
// TYPES
// ============================================================================

export interface Message {
  id: number;
  sender_uid: number;
  receiver_uid: number;
  sender_name: string | null;
  sender_username: string | null;
  sender_avatar: string | null;
  receiver_name: string | null;
  receiver_username: string | null;
  receiver_avatar: string | null;
  body: string;
  message_type: 'text' | 'image' | 'video' | 'audio' | 'tip_demand';
  media_url: string | null;
  media_thumbnail_url?: string | null;
  is_paid: boolean;
  price: number;
  is_unlocked: boolean;
  tip_amount: number | null;
  tip_paid: boolean;
  tip_transaction_id?: number | null;
  created_at: string;
  read_at: string | null;
  edited_at?: string | null;
  reply_to_id?: number | null;
  /** null while reply_to_id is set = the original was deleted */
  reply_to?: Pick<Message, 'id' | 'sender_uid' | 'body' | 'message_type'> | null;
  is_deleted?: boolean;
}

export interface Thread {
  other_user_id: number;
  other_user_code?: string;
  other_user_name: string | null;
  other_user_username: string | null;
  other_user_avatar: string | null;
  last_message: string;
  last_message_at: string;
  unread_count: number;
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

export const messageService = {
  /** Latest Message per thread (API: GET common/messages/threads). */
  getThreads: async (): Promise<Message[]> => {
    const response = await apiClient.get('/api/v1/common/messages/threads');
    return response.data.data;
  },

  /**
   * Get message thread with a creator
   */
  getThread: async (creatorId: number): Promise<Message[]> => {
    const response = await apiClient.get(`/api/v1/common/messages/thread/${creatorId}`);
    return response.data.data;
  },

  /**
   * Send text message
   */
  sendMessage: async (creatorId: number, body: string): Promise<Message> => {
    const response = await apiClient.post('/api/v1/common/messages', {
      receiver_uid: creatorId,
      body,
    });
    return response.data.data;
  },

  /**
   * Mark message as read
   */
  markAsRead: async (messageId: number): Promise<void> => {
    await apiClient.post(`/api/v1/common/messages/${messageId}/read`);
  },

  /**
   * Delete specific message
   */
  deleteMessage: async (messageId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/common/messages/${messageId}`);
  },

  /**
   * Clear all messages with a creator
   */
  clearThread: async (creatorId: number): Promise<void> => {
    await apiClient.delete(`/api/v1/common/messages/thread/${creatorId}`);
  },

  /** Signed URL for rendering protected media in a message bubble. */
  getSignedMediaUrl: async (messageId: number): Promise<{ url: string }> => {
    const response = await apiClient.get(`/api/v1/common/messages/${messageId}/signed-media-url`);
    return response.data.data;
  },
};
