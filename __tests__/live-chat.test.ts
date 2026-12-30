import { describe, expect, it } from "vitest";
import { applyChat, encodeChat } from '@/lib/liveChat';

const fan = { identity: 'fan-7', name: 'asha' };
const creator = { identity: 'creator-1', name: 'priya' };

describe('applyChat', () => {
  const one = applyChat([], encodeChat({ type: 'chat', text: ' hi ' }), fan);

  it('names the sender from their token', () => {
    expect(one).toMatchObject([{ username: 'asha', text: 'hi' }]);
  });

  it('lets only the creator pin and remove', () => {
    const pin = encodeChat({ type: 'pin', id: one[0].id, pinned: true });
    const remove = encodeChat({ type: 'remove', id: one[0].id });
    expect(applyChat(one, pin, fan)).toEqual(one);
    expect(applyChat(one, remove, fan)).toEqual(one);
    expect(applyChat(one, pin, creator)[0].pinned).toBe(true);
    expect(applyChat(one, remove, creator)).toEqual([]);
  });

  it('adds up repeats in a row from the same sender only', () => {
    const heart = () => encodeChat({ type: 'chat', text: '❤️' });
    const two = applyChat(applyChat([], heart(), fan), heart(), fan);
    expect(two).toMatchObject([{ text: '❤️', count: 2 }]);
    expect(applyChat(two, heart(), { identity: 'fan-70', name: 'ravi' })).toHaveLength(2);
  });

  it('ignores malformed messages and duplicates', () => {
    const msg = encodeChat({ type: 'chat', text: 'x' });
    const list = applyChat([], msg, fan);
    expect(applyChat(list, msg, fan)).toBe(list);
    for (const bad of ['nope', 'null', '{"type":"chat","text":5}', '{"type":"chat","text":"  "}']) {
      expect(applyChat(list, new TextEncoder().encode(bad), fan)).toBe(list);
    }
  });
});
