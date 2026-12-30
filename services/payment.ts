import { apiClient } from '@/lib/axios';

// ============================================================================
// TYPES
// ============================================================================

export interface Transaction {
  id: number;
  amount: number;
  gross_amount?: number;
  currency: string;
  purpose: string;
  reference_id: number | null;
  status: string;
  gateway_payment_id: string;
  created_at: string;
  creator_name?: string;
  creator_username?: string;
}

// ============================================================================
// API FUNCTIONS
// ============================================================================

export const paymentService = {
  /**
   * Get payment history
   */
  getHistory: async (skip: number = 0, limit: number = 50): Promise<Transaction[]> => {
    const response = await apiClient.get('/api/v1/fan/payments', {
      params: { skip, limit }
    });
    return response.data.data;
  },

  /**
   * Get transaction details
   */
  getDetail: async (transactionId: number): Promise<Transaction> => {
    const response = await apiClient.get(`/api/v1/fan/payments/${transactionId}`);
    return response.data.data;
  },

  /**
   * Download PDF invoice
   */
  downloadInvoice: async (transactionId: number): Promise<void> => {
    try {
      const response = await apiClient.get(`/api/v1/fan/payments/transactions/${transactionId}/invoice`, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Zexy_Invoice_${transactionId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Invoice download failed:', error);
      throw error;
    }
  }
};
