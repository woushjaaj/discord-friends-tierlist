import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy } from '@dnd-kit/sortable';
import { ChevronDown, ChevronUp, RotateCcw, Settings, Trash2 } from 'lucide-react';
import {
  TIER_COLOR_PALETTE,
  type CardSize,
  type FriendItem,
  type LabelDisplayMode,
  type TierRow,
} from '../types/tierlist';
import { FriendCard } from './FriendCard';
import { AppDialog } from './AppDialog';

interface TierRowViewProps {
  tier: TierRow;
  allTiers: TierRow[];
  items: Record<string, FriendItem>;
  labelMode: LabelDisplayMode;
  cardSize: CardSize;
  isFirst: boolean;
  isLast: boolean;
  canDelete: boolean;
  onUpdateTier: (tierId: string, patch: Partial<Pick<TierRow, 'label' | 'color'>>) => void;
  onMoveOrder: (tierId: string, direction: 'up' | 'down') => void;
  onClearTier: (tierId: string) => void;
  onDeleteTier: (tierId: string) => void;
  onQuickMove: (friendId: string, targetContainerId: string) => void;
}

export function TierRowView({
  tier,
  allTiers,
  items,
  labelMode,
  cardSize,
  isFirst,
  isLast,
  canDelete,
  onUpdateTier,
  onMoveOrder,
  onClearTier,
  onDeleteTier,
  onQuickMove,
}: TierRowViewProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { setNodeRef, isOver } = useDroppable({ id: tier.id });

  const tierFriends = tier.itemIds
    .map((id) => items[id])
    .filter((f): f is FriendItem => Boolean(f));

  const labelSizeClass =
    tier.label.length > 24
      ? 'text-xs leading-snug'
      : tier.label.length > 10
        ? 'text-sm leading-snug sm:text-base'
        : 'text-lg leading-tight sm:text-xl';

  return (
    <>
      <div className="flex min-h-[100px] border-b border-[#1e1f22] bg-[#2b2d31] last:border-b-0">
        {/* Colored Tier Label */}
        <div
          style={{ backgroundColor: tier.color }}
          className="flex w-24 shrink-0 flex-col items-center justify-center border-r border-[#1e1f22] p-2 text-center sm:w-32"
        >
          <div className="grid w-full">
            <div
              aria-hidden="true"
              className={`invisible col-start-1 row-start-1 whitespace-pre-wrap break-words px-0.5 py-0.5 text-center font-extrabold ${labelSizeClass}`}
            >
              {tier.label || ' '}
              {tier.label.endsWith('\n') ? ' ' : '\u200b'}
            </div>
            <textarea
              value={tier.label}
              onChange={(e) => onUpdateTier(tier.id, { label: e.target.value })}
              rows={1}
              spellCheck={false}
              aria-label={`Nom du tier ${tier.label}`}
              className={`col-start-1 row-start-1 h-full w-full resize-none overflow-hidden whitespace-pre-wrap break-words bg-transparent px-0.5 py-0.5 text-center font-extrabold text-[#111214] outline-none placeholder:text-black/40 focus:rounded focus:bg-black/10 ${labelSizeClass}`}
            />
          </div>
        </div>

        {/* Droppable Items Area */}
        <div
          ref={setNodeRef}
          className={`flex flex-1 flex-wrap content-start items-start gap-2 p-2.5 transition-colors ${
            isOver ? 'bg-[#5865f2]/15 ring-2 ring-inset ring-[#5865f2]/60' : 'bg-[#2b2d31]'
          }`}
        >
          <SortableContext items={tier.itemIds} strategy={rectSortingStrategy}>
            {tierFriends.map((friend) => (
              <FriendCard
                key={friend.id}
                friend={friend}
                labelMode={labelMode}
                cardSize={cardSize}
                tiers={allTiers}
                onQuickMove={onQuickMove}
              />
            ))}
          </SortableContext>
        </div>

        {/* Row Controls (excluded from PNG export) */}
        <div
          data-export-ignore="true"
          className="flex w-11 shrink-0 flex-col items-center justify-center gap-1 border-l border-[#1e1f22] bg-[#232428] py-1.5"
        >
          <button
            type="button"
            onClick={() => onMoveOrder(tier.id, 'up')}
            disabled={isFirst}
            title="Monter ce tier"
            aria-label="Monter ce tier"
            className="rounded p-1 text-[#b5bac1] transition hover:bg-[#35373c] hover:text-white disabled:opacity-25"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Personnaliser ce tier"
            aria-label="Personnaliser ce tier"
            className="rounded p-1 text-[#b5bac1] transition hover:bg-[#35373c] hover:text-white"
          >
            <Settings className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onMoveOrder(tier.id, 'down')}
            disabled={isLast}
            title="Descendre ce tier"
            aria-label="Descendre ce tier"
            className="rounded p-1 text-[#b5bac1] transition hover:bg-[#35373c] hover:text-white disabled:opacity-25"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tier Settings Dialog */}
      <AppDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title={`Personnaliser le tier « ${tier.label || 'Sans nom'} »`}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
              Nom du tier
            </label>
            <input
              type="text"
              value={tier.label}
              onChange={(e) => onUpdateTier(tier.id, { label: e.target.value })}
              className="w-full rounded-lg border border-[#3f4147] bg-[#1e1f22] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
              placeholder="Ex: S, Goat, Mid..."
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
              Couleur
            </label>
            <div className="grid grid-cols-8 gap-2">
              {TIER_COLOR_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onUpdateTier(tier.id, { color: hex })}
                  style={{ backgroundColor: hex }}
                  aria-label={`Couleur ${hex}`}
                  className={`h-8 w-8 rounded-md transition hover:scale-110 ${
                    tier.color.toLowerCase() === hex.toLowerCase()
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#2b2d31]'
                      : ''
                  }`}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <input
                type="color"
                value={tier.color}
                onChange={(e) => onUpdateTier(tier.id, { color: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded border border-[#3f4147] bg-transparent"
              />
              <span className="font-mono text-xs text-[#b5bac1]">{tier.color.toUpperCase()}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#3f4147] pt-4">
            <button
              type="button"
              onClick={() => {
                onClearTier(tier.id);
                setSettingsOpen(false);
              }}
              disabled={tier.itemIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#35373c] px-3 py-2 text-xs font-semibold text-[#f2f3f5] transition hover:bg-[#404249] disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Vider la ligne ({tier.itemIds.length})
            </button>

            <button
              type="button"
              onClick={() => {
                onDeleteTier(tier.id);
                setSettingsOpen(false);
              }}
              disabled={!canDelete}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ed4245]/20 px-3 py-2 text-xs font-semibold text-[#ff7c7e] transition hover:bg-[#ed4245] hover:text-white disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer ce tier
            </button>
          </div>
        </div>
      </AppDialog>
    </>
  );
}
