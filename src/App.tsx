import { useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { findItemContainer, useTierLists } from './hooks/useTierLists';
import { HeaderBar } from './components/HeaderBar';
import { TierRowView } from './components/TierRowView';
import { FriendPool } from './components/FriendPool';
import { FriendCard } from './components/FriendCard';
import { ImportModal } from './components/ImportModal';
import { DEMO_FRIENDS } from './utils/demoFriends';
import { exportTierListToPng } from './utils/exportPng';

export default function App() {
  const {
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
  } = useTierLists();

  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const boardRef = useRef<HTMLDivElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3500);
  };

  const resolveContainerId = (overId: string): string | null => {
    if (overId === 'pool') return 'pool';
    if (activeList.tiers.some((t) => t.id === overId)) return overId;
    return findItemContainer(activeList, overId);
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeContainer = findItemContainer(activeList, activeId);
    const overContainer = resolveContainerId(overId);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    const targetIds =
      overContainer === 'pool'
        ? activeList.poolIds
        : (activeList.tiers.find((t) => t.id === overContainer)?.itemIds ?? []);
    const overIndex = targetIds.indexOf(overId);

    moveItem(activeId, overContainer, overIndex >= 0 ? overIndex : undefined);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const overContainer = resolveContainerId(overId);
    if (!overContainer) return;

    const targetIds =
      overContainer === 'pool'
        ? activeList.poolIds
        : (activeList.tiers.find((t) => t.id === overContainer)?.itemIds ?? []);
    const overIndex = targetIds.indexOf(overId);

    moveItem(activeId, overContainer, overIndex >= 0 ? overIndex : undefined);
  };

  const handleExportPng = async () => {
    setIsExporting(true);
    try {
      await exportTierListToPng(activeList, state.labelMode, state.cardSize);
      showToast('Image PNG téléchargée ! Prête à être partagée sur Discord.');
    } catch (err) {
      showToast(
        err instanceof Error
          ? `Erreur lors de l'export PNG : ${err.message}`
          : "Erreur lors de l'export PNG.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(activeList, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeList.title || 'tierlist').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sauvegarde JSON téléchargée.');
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const imported = importFullTierListJson(parsed);
      showToast(`Tierlist « ${imported.title} » chargée !`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Fichier JSON de tierlist invalide.');
    }
  };

  const handleLoadDemo = () => {
    const { addedCount } = importFriends(DEMO_FRIENDS);
    showToast(
      addedCount > 0
        ? `${addedCount} amis de démo ajoutés !`
        : 'Les amis de démo sont déjà présents.',
    );
  };

  const activeDragFriend = activeDragId ? activeList.items[activeDragId] : null;
  const totalFriendsCount = Object.keys(activeList.items).length;

  return (
    <div className="min-h-screen bg-[#1e1f22] pb-16 text-[#f2f3f5]">
      <HeaderBar
        lists={state.lists}
        activeList={activeList}
        labelMode={state.labelMode}
        cardSize={state.cardSize}
        isExporting={isExporting}
        onSelectList={setActiveListId}
        onCreateList={() => {
          createNewList();
          showToast('Nouvelle tierlist créée.');
        }}
        onDuplicateList={() => {
          duplicateActiveList();
          showToast('Tierlist dupliquée.');
        }}
        onDeleteList={() => {
          deleteActiveList();
          showToast('Tierlist supprimée.');
        }}
        onRenameList={renameActiveList}
        onChangeLabelMode={setLabelMode}
        onChangeCardSize={setCardSize}
        onOpenImport={() => setImportOpen(true)}
        onExportPng={handleExportPng}
        onExportJson={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
        onResetPlacements={() => {
          resetPlacements();
          showToast('Classement réinitialisé : tous les amis sont revenus dans la réserve.');
        }}
      />

      {storageWarning && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-7xl px-4"
        >
          <div className="rounded-lg border border-[#fee75c]/40 bg-[#fee75c]/15 px-4 py-2 text-xs font-medium text-[#fee75c]">
            {storageWarning}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 pt-5">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          {/* Exportable Tierlist Board */}
          <div
            ref={boardRef}
            className="overflow-hidden rounded-xl border border-[#3f4147] bg-[#1e1f22] shadow-2xl"
          >
            {/* Title banner inside exported PNG */}
            <div className="flex items-center justify-between border-b border-[#1e1f22] bg-[#232428] px-4 py-2.5">
              <h2 className="text-base font-extrabold tracking-tight text-white">
                {activeList.title || 'Ma Tierlist Discord'}
              </h2>
              <span className="text-[11px] font-medium text-[#949ba4]">
                {totalFriendsCount - activeList.poolIds.length} / {totalFriendsCount} classés
              </span>
            </div>

            <div>
              {activeList.tiers.map((tier, index) => (
                <TierRowView
                  key={tier.id}
                  tier={tier}
                  allTiers={activeList.tiers}
                  items={activeList.items}
                  labelMode={state.labelMode}
                  cardSize={state.cardSize}
                  isFirst={index === 0}
                  isLast={index === activeList.tiers.length - 1}
                  canDelete={activeList.tiers.length > 1}
                  onUpdateTier={updateTier}
                  onMoveOrder={moveTierOrder}
                  onClearTier={clearTier}
                  onDeleteTier={deleteTier}
                  onQuickMove={(friendId, targetId) => moveItem(friendId, targetId)}
                />
              ))}
            </div>
          </div>

          {/* Add Tier Button */}
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={addTier}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#4e5058] bg-[#2b2d31]/60 px-4 py-2 text-xs font-semibold text-[#b5bac1] transition hover:border-[#5865f2] hover:bg-[#2b2d31] hover:text-white"
            >
              <Plus className="h-4 w-4" />
              Ajouter un tier
            </button>
          </div>

          {/* Unranked Friends Pool */}
          <FriendPool
            poolIds={activeList.poolIds}
            totalFriendsCount={totalFriendsCount}
            items={activeList.items}
            tiers={activeList.tiers}
            labelMode={state.labelMode}
            cardSize={state.cardSize}
            onQuickMove={(friendId, targetId) => moveItem(friendId, targetId)}
            onRemoveFriend={removeFriend}
            onOpenImport={() => setImportOpen(true)}
            onLoadDemo={handleLoadDemo}
          />

          <DragOverlay dropAnimation={null}>
            {activeDragFriend ? (
              <FriendCard
                friend={activeDragFriend}
                labelMode={state.labelMode}
                cardSize={state.cardSize}
                isOverlay
              />
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={importFriends}
        onNotify={showToast}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#5865f2]/40 bg-[#232428] px-4 py-3 text-sm font-medium text-white shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
