import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CopyPlus,
  Download,
  Eye,
  EyeOff,
  FileDown,
  FileUp,
  FolderPlus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { CardSize, LabelDisplayMode, TierList } from '../types/tierlist';

interface HeaderBarProps {
  lists: TierList[];
  activeList: TierList;
  labelMode: LabelDisplayMode;
  cardSize: CardSize;
  isExporting: boolean;
  onSelectList: (id: string) => void;
  onCreateList: () => void;
  onDuplicateList: () => void;
  onDeleteList: () => void;
  onRenameList: (title: string) => void;
  onChangeLabelMode: (mode: LabelDisplayMode) => void;
  onChangeCardSize: (size: CardSize) => void;
  onOpenImport: () => void;
  onExportPng: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onResetPlacements: () => void;
}

const LABEL_MODE_CYCLE: Record<LabelDisplayMode, { next: LabelDisplayMode; label: string }> = {
  always: { next: 'hover', label: 'Pseudos : Toujours' },
  hover: { next: 'hidden', label: 'Pseudos : Au survol' },
  hidden: { next: 'always', label: 'Pseudos : Masqués' },
};

export function HeaderBar({
  lists,
  activeList,
  labelMode,
  cardSize,
  isExporting,
  onSelectList,
  onCreateList,
  onDuplicateList,
  onDeleteList,
  onRenameList,
  onChangeLabelMode,
  onChangeCardSize,
  onOpenImport,
  onExportPng,
  onExportJson,
  onImportJsonFile,
  onResetPlacements,
}: HeaderBarProps) {
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [collapsed, setCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  return (
    <header className="sticky top-0 z-30 border-b border-[#3f4147] bg-[#1e1f22]/95 backdrop-blur">
      {collapsed ? (
        /* Compact retracted bar (ideal for mobile) */
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-1.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5865f2] text-xs font-black text-white">
              TL
            </div>
            <span className="truncate text-xs font-bold text-[#f2f3f5] sm:text-sm">
              {activeList.title || 'Discord Tierlist Maker'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenImport}
              title="Importer des amis"
              aria-label="Importer des amis"
              className="inline-flex items-center gap-1 rounded-lg bg-[#5865f2] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#4752c4]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Importer</span>
            </button>
            <button
              type="button"
              onClick={onExportPng}
              disabled={isExporting}
              title="Exporter PNG"
              aria-label="Exporter PNG"
              className="inline-flex items-center gap-1 rounded-lg bg-[#248046] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1a6334] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">PNG</span>
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-expanded={false}
              className="inline-flex items-center gap-1 rounded-lg border border-[#3f4147] bg-[#2b2d31] px-2.5 py-1.5 text-xs font-semibold text-[#f2f3f5] transition hover:bg-[#35373c]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#b5bac1]" />
              <span>Menus</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#b5bac1]" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl px-4 py-3">
          {/* Top Row: Brand, List selector & Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5865f2] font-black text-white shadow-md">
                  TL
                </div>
                <div>
                  <h1 className="text-sm font-extrabold tracking-tight text-white sm:text-base">
                    Discord Tierlist Maker
                  </h1>
                  <p className="text-[11px] text-[#949ba4]">100 % local • Privé</p>
                </div>
              </div>

              <div className="hidden h-6 w-px bg-[#3f4147] sm:block" />

              {/* Multi-tierlist selector */}
              <div className="flex items-center gap-1.5">
                <select
                  value={activeList.id}
                  onChange={(e) => onSelectList(e.target.value)}
                  aria-label="Choisir une tierlist"
                  className="max-w-[240px] rounded-lg border border-[#3f4147] bg-[#2b2d31] px-2.5 py-1.5 text-xs font-semibold text-[#f2f3f5] outline-none focus:border-[#5865f2]"
                >
                  {lists.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title || 'Sans titre'}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={onCreateList}
                  title="Nouvelle tierlist"
                  aria-label="Nouvelle tierlist"
                  className="rounded-lg bg-[#2b2d31] p-1.5 text-[#b5bac1] transition hover:bg-[#35373c] hover:text-white"
                >
                  <FolderPlus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onDuplicateList}
                  title="Dupliquer cette tierlist"
                  aria-label="Dupliquer cette tierlist"
                  className="rounded-lg bg-[#2b2d31] p-1.5 text-[#b5bac1] transition hover:bg-[#35373c] hover:text-white"
                >
                  <CopyPlus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onDeleteList}
                  title="Supprimer cette tierlist"
                  aria-label="Supprimer cette tierlist"
                  className="rounded-lg bg-[#2b2d31] p-1.5 text-[#b5bac1] transition hover:bg-[#ed4245]/20 hover:text-[#ff7c7e]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865f2] px-3.5 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#4752c4] sm:text-sm"
              >
                <UserPlus className="h-4 w-4" />
                Importer des amis
              </button>

              <button
                type="button"
                onClick={onExportPng}
                disabled={isExporting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#248046] px-3.5 py-2 text-xs font-semibold text-white shadow transition hover:bg-[#1a6334] disabled:opacity-50 sm:text-sm"
              >
                <Download className="h-4 w-4" />
                {isExporting ? 'Export...' : 'Exporter PNG'}
              </button>

              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-expanded={true}
                title="Réduire la barre de menus"
                className="inline-flex items-center gap-1 rounded-lg border border-[#3f4147] bg-[#2b2d31] px-2.5 py-2 text-xs font-semibold text-[#b5bac1] transition hover:bg-[#35373c] hover:text-white"
              >
                <ChevronUp className="h-4 w-4" />
                <span>Réduire</span>
              </button>
            </div>
          </div>

          {/* Second Row: Title input & View / JSON Controls */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#2b2d31] pt-2.5">
            <input
              type="text"
              value={activeList.title}
              onChange={(e) => onRenameList(e.target.value)}
              placeholder="Titre de la tierlist..."
              aria-label="Titre de la tierlist"
              className="min-w-[200px] flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-base font-bold text-white outline-none transition hover:border-[#3f4147] focus:border-[#5865f2] focus:bg-[#2b2d31]"
            />

            <div className="flex flex-wrap items-center gap-1.5">
            {/* Label visibility toggle */}
            <button
              type="button"
              onClick={() => onChangeLabelMode(LABEL_MODE_CYCLE[labelMode].next)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2b2d31] px-2.5 py-1.5 text-xs font-medium text-[#dbdee1] transition hover:bg-[#35373c]"
            >
              {labelMode === 'hidden' ? (
                <EyeOff className="h-3.5 w-3.5 text-[#949ba4]" />
              ) : (
                <Eye className="h-3.5 w-3.5 text-[#5865f2]" />
              )}
              {LABEL_MODE_CYCLE[labelMode].label}
            </button>

            {/* Card Size Segmented Control */}
            <div className="flex items-center rounded-lg bg-[#2b2d31] p-0.5 text-xs">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onChangeCardSize(sz)}
                  className={`rounded-md px-2 py-1 font-semibold uppercase transition ${
                    cardSize === sz
                      ? 'bg-[#5865f2] text-white'
                      : 'text-[#949ba4] hover:text-white'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            {/* Save / Load JSON */}
            <button
              type="button"
              onClick={onExportJson}
              title="Exporter la tierlist en JSON"
              className="inline-flex items-center gap-1 rounded-lg bg-[#2b2d31] px-2.5 py-1.5 text-xs font-medium text-[#dbdee1] transition hover:bg-[#35373c]"
            >
              <FileDown className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">JSON</span>
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              title="Charger une sauvegarde JSON"
              className="inline-flex items-center gap-1 rounded-lg bg-[#2b2d31] px-2.5 py-1.5 text-xs font-medium text-[#dbdee1] transition hover:bg-[#35373c]"
            >
              <FileUp className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Charger</span>
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJsonFile(file);
                e.target.value = '';
              }}
            />

            {/* Reset placements */}
            <button
              type="button"
              onClick={onResetPlacements}
              title="Remettre tous les amis dans la réserve"
              className="inline-flex items-center gap-1 rounded-lg bg-[#2b2d31] px-2.5 py-1.5 text-xs font-medium text-[#dbdee1] transition hover:bg-[#ed4245]/20 hover:text-[#ff7c7e]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Réinitialiser</span>
            </button>
          </div>
        </div>
      </div>
      )}
    </header>
  );
}
