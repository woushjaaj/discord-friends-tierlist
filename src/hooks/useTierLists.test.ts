import { describe, expect, it } from 'vitest';
import {
  createDefaultTierList,
  mergeFriendsIntoTierList,
  moveItemInTierList,
  resetTierListPlacements,
  validateImportedTierList,
} from './useTierLists';
import type { FriendItem } from '../types/tierlist';

const sampleFriends: FriendItem[] = [
  { id: 'f1', displayName: 'Alice', avatarUrl: null, source: 'manual' },
  { id: 'f2', displayName: 'Bob', avatarUrl: null, source: 'manual' },
  { id: 'f3', displayName: 'Charlie', avatarUrl: null, source: 'manual' },
];

describe('tierlist state helpers', () => {
  it('merges friends without duplicating or losing existing tier placements', () => {
    const base = createDefaultTierList('Test');
    const { updated: withFriends, addedCount } = mergeFriendsIntoTierList(base, sampleFriends);
    expect(addedCount).toBe(3);
    expect(withFriends.poolIds).toEqual(['f1', 'f2', 'f3']);

    // Move f1 into tier S
    const tierS = withFriends.tiers[0].id;
    const ranked = moveItemInTierList(withFriends, 'f1', tierS);
    expect(ranked.tiers[0].itemIds).toEqual(['f1']);
    expect(ranked.poolIds).toEqual(['f2', 'f3']);

    // Re-import f1 with updated displayName + new friend f4
    const reimport = mergeFriendsIntoTierList(ranked, [
      { id: 'f1', displayName: 'Alice Updated', avatarUrl: null, source: 'discord-web' },
      { id: 'f4', displayName: 'Dana', avatarUrl: null, source: 'discord-web' },
    ]);
    expect(reimport.addedCount).toBe(1);
    expect(reimport.updatedCount).toBe(1);
    expect(reimport.updated.tiers[0].itemIds).toEqual(['f1']);
    expect(reimport.updated.items['f1'].displayName).toBe('Alice Updated');
    expect(reimport.updated.poolIds).toEqual(['f2', 'f3', 'f4']);
  });

  it('reorders items within the same tier and resets placements back to pool', () => {
    const base = createDefaultTierList('Test');
    const { updated } = mergeFriendsIntoTierList(base, sampleFriends);
    const tierS = updated.tiers[0].id;

    let state = moveItemInTierList(updated, 'f1', tierS);
    state = moveItemInTierList(state, 'f2', tierS);
    state = moveItemInTierList(state, 'f2', tierS, 0);
    expect(state.tiers[0].itemIds).toEqual(['f2', 'f1']);

    const reset = resetTierListPlacements(state);
    expect(reset.tiers[0].itemIds).toEqual([]);
    expect(reset.poolIds).toHaveLength(3);
    expect(new Set(reset.poolIds)).toEqual(new Set(['f1', 'f2', 'f3']));
  });

  it('validates imported tierlist JSON and recovers orphan items into pool', () => {
    const raw = {
      title: 'Saved List',
      tiers: [{ id: 't1', label: 'GOAT', color: '#FF7F7F', itemIds: ['f1'] }],
      poolIds: [],
      items: {
        f1: { id: 'f1', displayName: 'Alice', avatarUrl: null, source: 'manual' },
        f2: { id: 'f2', displayName: 'Orphan Bob', avatarUrl: null, source: 'manual' },
      },
    };
    const validated = validateImportedTierList(raw);
    expect(validated.title).toBe('Saved List');
    expect(validated.tiers[0].itemIds).toEqual(['f1']);
    expect(validated.poolIds).toEqual(['f2']);
  });
});
