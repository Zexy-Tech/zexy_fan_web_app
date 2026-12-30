import { apiClient } from '@/lib/axios';

export const REPORT_REASONS = {
  minor_safety: 'Child safety',
  sexual: 'Sexual content',
  harassment: 'Harassment or hate',
  violence: 'Violence or threats',
  impersonation: 'Pretending to be someone else',
  copyright: 'Uses my work without permission',
  spam: 'Spam or scam',
  other: 'Something else',
} as const;

export type ReportReason = keyof typeof REPORT_REASONS;

export interface ReportTarget {
  target_type: 'content' | 'user';
  target_id: number;
}

export const reportsService = {
  create: async (report: ReportTarget & { reason: ReportReason; details?: string }): Promise<void> => {
    await apiClient.post('/api/v1/common/reports', report);
  },
};
