import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({ redirect: vi.fn((to: string) => { throw new Error(to); }) }));

import BillingLayout from '@/app/(main)/billing/layout';
import { mapMessageToThread } from '@/lib/message-threads';

describe('while fans cannot pay', () => {
  it('sends old billing links to the profile', () => {
    expect(() => BillingLayout({ children: null })).toThrow('/profile');
  });

  it('shows no amount in the messages list', () => {
    const tip = { sender_uid: 2, receiver_uid: 1, message_type: 'tip_demand', tip_amount: 500, body: '', created_at: '' };
    expect(mapMessageToThread(tip as never, 1).last_message).toBe('Message');
  });
});
