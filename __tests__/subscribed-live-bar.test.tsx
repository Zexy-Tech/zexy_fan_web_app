// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ user: { id: 1 } as object | null, lives: [] as object[] }));
vi.mock('@/hooks/useAuth', () => ({ useAuthContext: () => ({ user: state.user }) }));
vi.mock('@/hooks/useSubscriptions', () => ({ useMySubscriptions: () => ({ data: [{ creator_uid: 7, status: 'active' }, { creator_uid: 8, status: 'active' }, { creator_uid: 99, status: 'cancelled' }] }) }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: state.lives }) }));

import { SubscribedLiveBar } from '@/components/live/subscribed-live-bar';

const live = (uid: number, name: string) => ({ id: uid, creator_uid: uid, creator_name: name, room_id: `r${uid}` });
afterEach(cleanup);

it('shows only lives of subscribed creators', () => {
  state.lives = [live(99, 'Stranger')];
  const { container, rerender } = render(<SubscribedLiveBar />);
  expect(container.innerHTML).toBe('');

  state.lives = [live(99, 'Stranger'), live(7, 'Priya')];
  rerender(<SubscribedLiveBar />);
  expect(screen.getByText('Priya is live now')).toBeTruthy();
  expect(screen.getByRole('link').getAttribute('href')).toBe('/live/r7');

  state.lives = [live(7, 'Priya'), live(8, 'Asha')];
  rerender(<SubscribedLiveBar />);
  expect(screen.getByText('Priya and 1 more are live now')).toBeTruthy();
  expect(screen.getByRole('link').getAttribute('href')).toBe('/live');
});

it('shows nothing to guests', () => {
  state.user = null;
  expect(render(<SubscribedLiveBar />).container.innerHTML).toBe('');
});
