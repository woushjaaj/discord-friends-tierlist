import { useMemo, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { Search, Sparkles, UserPlus, Users } from 'lucide-react';
import type { CardSize, FriendItem, LabelDisplayMode, TierRow } from '../types/tierlist';
import { FriendCard } from './FriendCard';

interface FriendPoolProps {
  poolIds: string[];
  totalFriendsCount: number;
  items: Record<string, FriendItem>;
  tiers: TierRow[];
  labelMode: LabelDisplayMode;
  cardSize: CardSize;
  onQuickMove: (friendId: string, targetContainerId: string) => void;
  onRemoveFriend: (friendId: string) => void;
  onOpenImport: () => void;
  onLoadDemo: () => void;
}

export function FriendPool({
  poolIds,
  totalFriendsCount,
  items,
  tiers,
  labelMode,
  cardSize,
  onQuickMove,
  onRemoveFriend,
  onOpenImport,
  onLoadDemo,
}: FriendPoolProps) {
  const [search, setSearch] = useState('');
  const { setNodeRef, isOver } = useDroppable({ id: 'pool' });

  const filteredIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return poolIds;
    return poolIds.filter((id) => {
      const friend = items[id];
      if (!friend) return false;
      return (
        friend.displayName.toLowerCase().includes(q) ||
        (friend.username && friend.username.toLowerCase().includes(q))
      );
    });
  }, [poolIds, items, search]);

  return (
    <section className="mt-6 rounded-xl border border-[#3f4147] bg-[#2b2d31] shadow-lg">
      {/* Pool Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3f4147] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Users className="h-5 w-5 text-[#5865f2]" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#f2f3f5]">
            Amis à classer
          </h2>
          <span className="rounded-full bg-[#1e1f22] px-2.5 py-0.5 text-xs font-semibold text-[#b5bac1]">
            {poolIds.length} restants / {totalFriendsCount} au total
          </span>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#949ba4]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un ami..."
              aria-label="Rechercher un ami dans la réserve"
              className="w-full rounded-lg border border-[#3f4147] bg-[#1e1f22] py-1.5 pl-9 pr-3 text-sm text-[#f2f3f5] placeholder-[#949ba4] outline-none focus:border-[#5865f2]"
            />
          </div>
        </div>
      </div>

      {/* Pool Droppable Content */}
      <div
        ref={setNodeRef}
        className={`min-h-[140px] rounded-b-xl p-4 transition-colors ${
          isOver ? 'bg-[#5865f2]/15 ring-2 ring-inset ring-[#5865f2]/60' : ''
        }`}
      >
        {totalFriendsCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-base font-semibold text-[#f2f3f5]">
              Aucun ami importé pour le moment
            </p>
            <p className="mt-1 max-w-md text-sm text-[#b5bac1]">
              Importe ta liste depuis Discord Web en 30 secondes, charge ton Pack de données Discord,
              ou teste tout de suite avec la liste de démo.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5865f2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4752c4]"
              >
                <UserPlus className="h-4 w-4" />
                Importer mes amis Discord
              </button>
              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 rounded-lg bg-[#35373c] px-4 py-2 text-sm font-semibold text-[#f2f3f5] transition hover:bg-[#404249]"
              >
                <Sparkles className="h-4 w-4 text-[#fee75c]" />
                Charger la liste de démo
              </button>
            </div>
          </div>
        ) : filteredIds.length === 0 ? (
          <div className="py-8 text-center text-sm text-[#b5bac1]">
            {poolIds.length === 0
              ? 'Tous tes amis sont classés ! Tu peux en glisser un ici pour le retirer d’un tier.'
              : `Aucun ami ne correspond à « ${search} ».`}
          </div>
        ) : (
          <>
            <SortableContext items={filteredIds} strategy={rectSortingStrategy}>
              <div className="flex flex-wrap gap-2.5">
                {filteredIds.map((id) => {
                  const friend = items[id];
                  if (!friend) return null;
                  return (
                    <FriendCard
                      key={friend.id}
                      friend={friend}
                      labelMode={labelMode}
                      cardSize={cardSize}
                      inPool
                      tiers={tiers}
                      onQuickMove={onQuickMove}
                      onRemove={onRemoveFriend}
                    />
                  );
                })}
              </div>
            </SortableContext>
            <p className="mt-4 text-xs text-[#949ba4]">
              Astuce : glisse-dépose les avatars dans les tiers, ou fais un <strong>clic droit</strong>{' '}
              sur un ami pour le placer rapidement dans un tier.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
