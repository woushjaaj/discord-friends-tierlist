import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { X } from 'lucide-react';
import type { CardSize, FriendItem, LabelDisplayMode, TierRow } from '../types/tierlist';
import { getFallbackAvatar } from '../utils/demoFriends';

const SIZE_CLASSES: Record<CardSize, string> = {
  sm: 'h-[68px] w-[68px]',
  md: 'h-[86px] w-[86px]',
  lg: 'h-[106px] w-[106px]',
};

interface FriendCardProps {
  friend: FriendItem;
  labelMode: LabelDisplayMode;
  cardSize: CardSize;
  isOverlay?: boolean;
  inPool?: boolean;
  tiers?: TierRow[];
  onQuickMove?: (friendId: string, targetContainerId: string) => void;
  onRemove?: (friendId: string) => void;
}

export function FriendCard({
  friend,
  labelMode,
  cardSize,
  isOverlay = false,
  inPool = false,
  tiers,
  onQuickMove,
  onRemove,
}: FriendCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: friend.id,
    disabled: isOverlay,
  });

  const style = isOverlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  const avatarSrc =
    !imgFailed && friend.avatarUrl
      ? friend.avatarUrl
      : getFallbackAvatar(friend.displayName, friend.id);

  const tooltip = friend.username
    ? `${friend.displayName} (@${friend.username})`
    : friend.displayName;

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : attributes)}
      {...(isOverlay ? {} : listeners)}
      title={tooltip}
      onContextMenu={(e) => {
        if (!onQuickMove || !tiers) return;
        e.preventDefault();
        setMenuOpen((prev) => !prev);
      }}
      className={`group relative shrink-0 select-none overflow-visible rounded-lg bg-[#1e1f22] ring-1 ring-white/10 transition-shadow ${
        SIZE_CLASSES[cardSize]
      } ${
        isOverlay
          ? 'scale-105 cursor-grabbing shadow-2xl ring-2 ring-[#5865f2]'
          : isDragging
            ? 'opacity-30'
            : 'cursor-grab hover:ring-2 hover:ring-[#5865f2]/80'
      }`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-lg">
        <img
          src={avatarSrc}
          alt={friend.displayName}
          crossOrigin="anonymous"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />

        {labelMode !== 'hidden' && (
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-1 pb-1 pt-3 text-center transition-opacity ${
              labelMode === 'hover' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
            }`}
          >
            <span className="block truncate text-[11px] font-semibold leading-tight text-white drop-shadow">
              {friend.displayName}
            </span>
          </div>
        )}
      </div>

      {/* Delete button in unranked pool */}
      {inPool && onRemove && !isOverlay && (
        <button
          type="button"
          data-export-ignore="true"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(friend.id);
          }}
          title="Retirer de la liste"
          aria-label={`Retirer ${friend.displayName}`}
          className="absolute -right-1.5 -top-1.5 z-10 hidden h-5 w-5 items-center justify-center rounded-full bg-[#ed4245] text-white shadow-md transition hover:bg-[#c03537] group-hover:flex"
        >
          <X className="h-3 w-3" />
        </button>
      )}

      {/* Quick-move context menu (right-click) */}
      {menuOpen && tiers && onQuickMove && (
        <div
          data-export-ignore="true"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseLeave={() => setMenuOpen(false)}
          className={`absolute left-0 z-40 w-36 rounded-lg border border-[#3f4147] bg-[#1e1f22] p-1 shadow-xl ${
            inPool ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#949ba4]">
            Déplacer vers
          </div>
          {tiers.map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => {
                onQuickMove(friend.id, tier.id);
                setMenuOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs text-[#f2f3f5] hover:bg-[#35373c]"
            >
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: tier.color }}
              />
              <span className="truncate">{tier.label}</span>
            </button>
          ))}
          {!inPool && (
            <button
              type="button"
              onClick={() => {
                onQuickMove(friend.id, 'pool');
                setMenuOpen(false);
              }}
              className="mt-1 flex w-full items-center gap-2 border-t border-[#3f4147] px-2 pt-1.5 pb-1 text-left text-xs text-[#b5bac1] hover:bg-[#35373c] hover:text-white"
            >
              Réserve
            </button>
          )}
        </div>
      )}
    </div>
  );
}
