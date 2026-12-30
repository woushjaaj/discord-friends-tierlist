import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_TIERS,
  TIER_COLOR_PALETTE,
  type CardSize,
  type FriendItem,
  type LabelDisplayMode,
  type TierList,
  type TierListAppState,
  type TierRow,
} from '../types/tierlist';

export const STORAGE_KEY = 'discord-friends-tierlist:v1';

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createDefaultTierList(title = 'Ma Tierlist d’Amis Discord'): TierList {
  const now = Date.now();
  return {
    id: createId('list'),
    title,
    createdAt: now,
    updatedAt: now,
    tiers: DEFAULT_TIERS.map((t) => ({
      id: createId('tier'),
      label: t.label,
      color: t.color,
      itemIds: [],
    })),
    poolIds: [],
    items: {},
  };
}

export function findItemContainer(list: TierList, itemId: string): string | null {
  if (list.poolIds.includes(itemId)) return 'pool';
  const tier = list.tiers.find((t) => t.itemIds.includes(itemId));
  return tier ? tier.id : null;
}

/**
 * Pure helper: moves an item between containers (tier or 'pool') or reorders within the same container.
 */
export function moveItemInTierList(
  list: TierList,
  itemId: string,
  targetContainerId: string,
  targetIndex?: number,
): TierList {
  const sourceContainerId = findItemContainer(list, itemId);
  if (!sourceContainerId) return list;

  const removeFrom = (ids: string[]) => ids.filter((id) => id !== itemId);
  const insertInto = (ids: string[], idx?: number) => {
    const clean = removeFrom(ids);
    if (idx === undefined || idx < 0 || idx >= clean.length) {
      return [...clean, itemId];
    }
    const copy = [...clean];
    copy.splice(idx, 0, itemId);
    return copy;
  };

  let poolIds = list.poolIds;
  let tiers = list.tiers;

  if (sourceContainerId === 'pool') {
    poolIds = removeFrom(poolIds);
  } else {
    tiers = tiers.map((t) =>
      t.id === sourceContainerId ? { ...t, itemIds: removeFrom(t.itemIds) } : t,
    );
  }

  if (targetContainerId === 'pool') {
    poolIds = insertInto(poolIds, targetIndex);
  } else {
    tiers = tiers.map((t) =>
      t.id === targetContainerId ? { ...t, itemIds: insertInto(t.itemIds, targetIndex) } : t,
    );
  }

  return {
    ...list,
    tiers,
    poolIds,
    updatedAt: Date.now(),
  };
}

/**
 * Pure helper: merges new friends into a tierlist without disturbing existing placements.
 */
export function mergeFriendsIntoTierList(
  list: TierList,
  incoming: FriendItem[],
): { updated: TierList; addedCount: number; updatedCount: number } {
  const nextItems = { ...list.items };
  const nextPoolIds = [...list.poolIds];
  let addedCount = 0;
  let updatedCount = 0;

  for (const friend of incoming) {
    const existing = nextItems[friend.id];
    if (existing) {
      nextItems[friend.id] = {
        ...existing,
        displayName: friend.displayName || existing.displayName,
        username: friend.username ?? existing.username,
        avatarUrl: friend.avatarUrl ?? existing.avatarUrl,
      };
      updatedCount++;
    } else {
      nextItems[friend.id] = friend;
      nextPoolIds.push(friend.id);
      addedCount++;
    }
  }

  return {
    updated: {
      ...list,
      items: nextItems,
      poolIds: nextPoolIds,
      updatedAt: Date.now(),
    },
    addedCount,
    updatedCount,
  };
}

/**
 * Pure helper: resets all ranked friends back into the unranked pool.
 */
export function resetTierListPlacements(list: TierList): TierList {
  const returnedIds: string[] = [];
  const tiers = list.tiers.map((t) => {
    returnedIds.push(...t.itemIds);
    return { ...t, itemIds: [] };
  });
  const poolSet = new Set([...list.poolIds, ...returnedIds]);
  return {
    ...list,
    tiers,
    poolIds: Array.from(poolSet),
    updatedAt: Date.now(),
  };
}

export function validateImportedTierList(raw: unknown): TierList {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Fichier de tierlist invalide.');
  }
  const obj = raw as Partial<TierList>;
  if (!Array.isArray(obj.tiers) || !obj.items || typeof obj.items !== 'object') {
    throw new Error('Ce fichier JSON ne ressemble pas à une sauvegarde de tierlist.');
  }

  const cleanItems: Record<string, FriendItem> = {};
  for (const [key, val] of Object.entries(obj.items)) {
    if (val && typeof val === 'object' && typeof val.displayName === 'string') {
      cleanItems[key] = {
        id: String(val.id || key),
        displayName: val.displayName,
        username: val.username,
        avatarUrl: val.avatarUrl ?? null,
        source: val.source ?? 'manual',
      };
    }
  }

  const usedIds = new Set<string>();
  const cleanTiers: TierRow[] = obj.tiers.map((t, index) => {
    const validIds = Array.isArray(t.itemIds)
      ? t.itemIds.filter((id) => cleanItems[id] && !usedIds.has(id))
      : [];
    validIds.forEach((id) => usedIds.add(id));
    return {
      id: typeof t.id === 'string' && t.id ? t.id : createId('tier'),
      label: typeof t.label === 'string' && t.label.trim() ? t.label : `Tier ${index + 1}`,
      color: typeof t.color === 'string' && t.color ? t.color : TIER_COLOR_PALETTE[index % TIER_COLOR_PALETTE.length],
      itemIds: validIds,
    };
  });

  const cleanPool = Array.isArray(obj.poolIds)
    ? obj.poolIds.filter((id) => cleanItems[id] && !usedIds.has(id))
    : [];
  cleanPool.forEach((id) => usedIds.add(id));

  // Ensure no orphan items exist
  for (const id of Object.keys(cleanItems)) {
    if (!usedIds.has(id)) {
      cleanPool.push(id);
    }
  }

  const now = Date.now();
  return {
    id: createId('list'),
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : 'Tierlist importée',
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : now,
    updatedAt: now,
    tiers: cleanTiers,
    poolIds: cleanPool,
    items: cleanItems,
  };
}

function loadInitialState(): TierListAppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TierListAppState>;
      if (Array.isArray(parsed.lists) && parsed.lists.length > 0) {
        const activeId = parsed.lists.some((l) => l.id === parsed.activeId)
          ? (parsed.activeId as string)
          : parsed.lists[0].id;
        return {
          activeId,
          lists: parsed.lists,
          labelMode: parsed.labelMode ?? 'always',
          cardSize: parsed.cardSize ?? 'md',
        };
      }
    }
  } catch {
    // Ignore corrupt localStorage and start fresh
  }
  const initial = createDefaultTierList();
  return {
    activeId: initial.id,
    lists: [initial],
    labelMode: 'always',
    cardSize: 'md',
  };
}

export function useTierLists() {
  const [state, setState] = useState<TierListAppState>(loadInitialState);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageWarning(null);
    } catch {
      setStorageWarning(
        'Espace localStorage saturé : pense à exporter ta tierlist en JSON pour ne rien perdre.',
      );
    }
  }, [state]);

  const activeList = useMemo(
    () => state.lists.find((l) => l.id === state.activeId) ?? state.lists[0],
    [state.lists, state.activeId],
  );

  const updateActiveList = useCallback((updater: (list: TierList) => TierList) => {
    setState((prev) => ({
      ...prev,
      lists: prev.lists.map((l) => (l.id === prev.activeId ? updater(l) : l)),
    }));
  }, []);

  const setActiveListId = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeId: id }));
  }, []);

  const setLabelMode = useCallback((labelMode: LabelDisplayMode) => {
    setState((prev) => ({ ...prev, labelMode }));
  }, []);

  const setCardSize = useCallback((cardSize: CardSize) => {
    setState((prev) => ({ ...prev, cardSize }));
  }, []);

  const createNewList = useCallback((title?: string) => {
    const newList = createDefaultTierList(title || `Tierlist #${Date.now().toString().slice(-3)}`);
    setState((prev) => ({
      ...prev,
      activeId: newList.id,
      lists: [newList, ...prev.lists],
    }));
  }, []);

  const duplicateActiveList = useCallback(() => {
    setState((prev) => {
      const current = prev.lists.find((l) => l.id === prev.activeId);
      if (!current) return prev;
      const now = Date.now();
      const clone: TierList = {
        ...current,
        id: createId('list'),
        title: `${current.title} (copie)`,
        createdAt: now,
        updatedAt: now,
        tiers: current.tiers.map((t) => ({ ...t, id: createId('tier'), itemIds: [...t.itemIds] })),
        poolIds: [...current.poolIds],
        items: { ...current.items },
      };
      return {
        ...prev,
        activeId: clone.id,
        lists: [clone, ...prev.lists],
      };
    });
  }, []);

  const deleteActiveList = useCallback(() => {
    setState((prev) => {
      if (prev.lists.length <= 1) {
        const fresh = createDefaultTierList();
        return { ...prev, activeId: fresh.id, lists: [fresh] };
      }
      const remaining = prev.lists.filter((l) => l.id !== prev.activeId);
      return {
        ...prev,
        activeId: remaining[0].id,
        lists: remaining,
      };
    });
  }, []);

  const renameActiveList = useCallback(
    (title: string) => {
      updateActiveList((list) => ({ ...list, title, updatedAt: Date.now() }));
    },
    [updateActiveList],
  );

  const importFriends = useCallback(
    (friends: FriendItem[]) => {
      let summary = { addedCount: 0, updatedCount: 0 };
      updateActiveList((list) => {
        const res = mergeFriendsIntoTierList(list, friends);
        summary = { addedCount: res.addedCount, updatedCount: res.updatedCount };
        return res.updated;
      });
      return summary;
    },
    [updateActiveList],
  );

  const removeFriend = useCallback(
    (friendId: string) => {
      updateActiveList((list) => {
        const nextItems = { ...list.items };
        delete nextItems[friendId];
        return {
          ...list,
          items: nextItems,
          poolIds: list.poolIds.filter((id) => id !== friendId),
          tiers: list.tiers.map((t) => ({
            ...t,
            itemIds: t.itemIds.filter((id) => id !== friendId),
          })),
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveList],
  );

  const moveItem = useCallback(
    (itemId: string, targetContainerId: string, targetIndex?: number) => {
      updateActiveList((list) => moveItemInTierList(list, itemId, targetContainerId, targetIndex));
    },
    [updateActiveList],
  );

  const addTier = useCallback(() => {
    updateActiveList((list) => {
      const color = TIER_COLOR_PALETTE[list.tiers.length % TIER_COLOR_PALETTE.length];
      const nextTier: TierRow = {
        id: createId('tier'),
        label: 'Nouveau',
        color,
        itemIds: [],
      };
      return {
        ...list,
        tiers: [...list.tiers, nextTier],
        updatedAt: Date.now(),
      };
    });
  }, [updateActiveList]);

  const updateTier = useCallback(
    (tierId: string, patch: Partial<Pick<TierRow, 'label' | 'color'>>) => {
      updateActiveList((list) => ({
        ...list,
        tiers: list.tiers.map((t) => (t.id === tierId ? { ...t, ...patch } : t)),
        updatedAt: Date.now(),
      }));
    },
    [updateActiveList],
  );

  const moveTierOrder = useCallback(
    (tierId: string, direction: 'up' | 'down') => {
      updateActiveList((list) => {
        const idx = list.tiers.findIndex((t) => t.id === tierId);
        if (idx === -1) return list;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= list.tiers.length) return list;
        const nextTiers = [...list.tiers];
        [nextTiers[idx], nextTiers[swapIdx]] = [nextTiers[swapIdx], nextTiers[idx]];
        return { ...list, tiers: nextTiers, updatedAt: Date.now() };
      });
    },
    [updateActiveList],
  );

  const clearTier = useCallback(
    (tierId: string) => {
      updateActiveList((list) => {
        const tier = list.tiers.find((t) => t.id === tierId);
        if (!tier || tier.itemIds.length === 0) return list;
        return {
          ...list,
          tiers: list.tiers.map((t) => (t.id === tierId ? { ...t, itemIds: [] } : t)),
          poolIds: [...list.poolIds, ...tier.itemIds],
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveList],
  );

  const deleteTier = useCallback(
    (tierId: string) => {
      updateActiveList((list) => {
        if (list.tiers.length <= 1) return list;
        const tier = list.tiers.find((t) => t.id === tierId);
        if (!tier) return list;
        return {
          ...list,
          tiers: list.tiers.filter((t) => t.id !== tierId),
          poolIds: [...list.poolIds, ...tier.itemIds],
          updatedAt: Date.now(),
        };
      });
    },
    [updateActiveList],
  );

  const resetPlacements = useCallback(() => {
    updateActiveList(resetTierListPlacements);
  }, [updateActiveList]);

  const importFullTierListJson = useCallback((raw: unknown) => {
    const validated = validateImportedTierList(raw);
    setState((prev) => ({
      ...prev,
      activeId: validated.id,
      lists: [validated, ...prev.lists],
    }));
    return validated;
  }, []);

  return {
    state,
    activeList,
    storageWarning,
    setActiveListId,
    setLabelMode,
    setCardSize,
    createNewList,
    duplicateActiveList,
    deleteActiveList,
    renameActiveList,
    importFriends,
    removeFriend,
    moveItem,
    addTier,
    updateTier,
    moveTierOrder,
    clearTier,
    deleteTier,
    resetPlacements,
    importFullTierListJson,
  };
}
