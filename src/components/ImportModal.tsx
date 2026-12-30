import { useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  FileArchive,
  ImagePlus,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
} from 'lucide-react';
import type { FriendItem } from '../types/tierlist';
import {
  DISCORD_WEB_SCRAPER_SCRIPT,
  parseDiscordDataPackageFile,
  parseDiscordFriendsJson,
  resizeImageFileToDataUrl,
} from '../utils/discordImporter';
import { DEMO_FRIENDS } from '../utils/demoFriends';
import { createId } from '../hooks/useTierLists';
import { AppDialog } from './AppDialog';

type ImportTab = 'discord-web' | 'data-package' | 'manual';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (friends: FriendItem[]) => { addedCount: number; updatedCount: number };
  onNotify: (message: string) => void;
}

export function ImportModal({ open, onClose, onImport, onNotify }: ImportModalProps) {
  const [tab, setTab] = useState<ImportTab>('discord-web');
  const [copied, setCopied] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Manual form state
  const [manualName, setManualName] = useState('');
  const [manualUsername, setManualUsername] = useState('');
  const [manualAvatarUrl, setManualAvatarUrl] = useState('');
  const [manualPreview, setManualPreview] = useState<string | null>(null);

  const packageInputRef = useRef<HTMLInputElement>(null);
  const bulkImagesRef = useRef<HTMLInputElement>(null);
  const singleImageRef = useRef<HTMLInputElement>(null);

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(DISCORD_WEB_SCRAPER_SCRIPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Impossible de copier automatiquement. Sélectionne le script manuellement.');
    }
  };

  const handleImportWebJson = () => {
    setError(null);
    try {
      const friends = parseDiscordFriendsJson(jsonInput);
      const { addedCount, updatedCount } = onImport(friends);
      onNotify(
        `${addedCount} ami(s) ajouté(s)${updatedCount > 0 ? `, ${updatedCount} mis à jour` : ''}.`,
      );
      setJsonInput('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la lecture du JSON.');
    }
  };

  const handlePackageFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const friends = await parseDiscordDataPackageFile(file);
      const { addedCount, updatedCount } = onImport(friends);
      onNotify(
        `Pack Discord importé : ${addedCount} ami(s) ajouté(s)${
          updatedCount > 0 ? `, ${updatedCount} mis à jour` : ''
        }.`,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de lire ce fichier.');
    } finally {
      setBusy(false);
    }
  };

  const handleManualSingleImage = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await resizeImageFileToDataUrl(file);
      setManualPreview(dataUrl);
      setManualAvatarUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image invalide.');
    }
  };

  const handleAddManualFriend = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = manualName.trim();
    if (!trimmedName) {
      setError('Entre un nom ou pseudo pour cet ami.');
      return;
    }
    const friend: FriendItem = {
      id: createId('friend'),
      displayName: trimmedName,
      username: manualUsername.trim() || undefined,
      avatarUrl: manualPreview || manualAvatarUrl.trim() || null,
      source: 'manual',
    };
    onImport([friend]);
    onNotify(`« ${trimmedName} » ajouté à la réserve.`);
    setManualName('');
    setManualUsername('');
    setManualAvatarUrl('');
    setManualPreview(null);
  };

  const handleBulkImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setBusy(true);
    try {
      const friends: FriendItem[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await resizeImageFileToDataUrl(file);
        const name = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Ami';
        friends.push({
          id: createId('img'),
          displayName: name,
          avatarUrl: dataUrl,
          source: 'manual',
        });
      }
      if (friends.length === 0) {
        setError('Aucune image valide sélectionnée.');
      } else {
        onImport(friends);
        onNotify(`${friends.length} image(s) ajoutée(s) à la réserve.`);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors du traitement des images.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoadDemo = () => {
    const { addedCount } = onImport(DEMO_FRIENDS);
    onNotify(
      addedCount > 0
        ? `${addedCount} amis de démo chargés dans la réserve !`
        : 'Les amis de démo sont déjà présents.',
    );
    onClose();
  };

  return (
    <AppDialog
      open={open}
      onClose={onClose}
      title="Importer des amis Discord"
      subtitle="100 % local : tes données restent uniquement dans ton navigateur."
    >
      {/* Privacy Badge */}
      <div className="mb-4 flex items-center gap-2 rounded-lg border border-[#57f287]/25 bg-[#57f287]/10 px-3 py-2 text-xs text-[#b7f7c9]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#57f287]" />
        <span>
          Aucun token Discord requis, aucun serveur externe. Tout est traité localement sur ton PC.
        </span>
      </div>

      {/* Tabs */}
      <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-lg bg-[#1e1f22] p-1">
        <button
          type="button"
          onClick={() => {
            setTab('discord-web');
            setError(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition sm:text-sm ${
            tab === 'discord-web'
              ? 'bg-[#5865f2] text-white shadow'
              : 'text-[#b5bac1] hover:text-white'
          }`}
        >
          <Code2 className="h-4 w-4 shrink-0" />
          <span className="truncate">Discord Web</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('data-package');
            setError(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition sm:text-sm ${
            tab === 'data-package'
              ? 'bg-[#5865f2] text-white shadow'
              : 'text-[#b5bac1] hover:text-white'
          }`}
        >
          <FileArchive className="h-4 w-4 shrink-0" />
          <span className="truncate">Pack RGPD</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('manual');
            setError(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-2 text-xs font-semibold transition sm:text-sm ${
            tab === 'manual'
              ? 'bg-[#5865f2] text-white shadow'
              : 'text-[#b5bac1] hover:text-white'
          }`}
        >
          <UserPlus className="h-4 w-4 shrink-0" />
          <span className="truncate">Manuel / Démo</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-[#ed4245]/50 bg-[#ed4245]/15 px-3 py-2 text-xs font-medium text-[#ff9ea0]"
        >
          {error}
        </div>
      )}

      {/* TAB 1: Discord Web Instant DOM Script */}
      {tab === 'discord-web' && (
        <div className="space-y-4">
          <ol className="space-y-2 text-sm text-[#dbdee1]">
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5865f2] text-xs font-bold text-white">
                1
              </span>
              <span>
                Ouvre{' '}
                <a
                  href="https://discord.com/channels/@me"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-[#7984f5] underline hover:text-[#a2aaf8]"
                >
                  discord.com/channels/@me
                </a>{' '}
                et clique sur l’onglet <strong>Amis → Tous</strong>.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5865f2] text-xs font-bold text-white">
                2
              </span>
              <span>
                Ouvre la console du navigateur (<kbd className="rounded bg-[#1e1f22] px-1.5 py-0.5 font-mono text-xs">F12</kbd>{' '}
                → onglet <strong>Console</strong>).
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5865f2] text-xs font-bold text-white">
                3
              </span>
              <span>
                Copie le script ci-dessous (il fait défiler ta liste d’amis et lit uniquement les noms
                et avatars affichés, sans toucher à ton token), colle-le et appuie sur{' '}
                <strong>Entrée</strong>.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#5865f2] text-xs font-bold text-white">
                4
              </span>
              <span>
                Une fois terminé, la liste est copiée automatiquement dans ton presse-papier :
                colle-la ci-dessous !
              </span>
            </li>
          </ol>

          <div className="relative rounded-lg border border-[#3f4147] bg-[#1e1f22] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#949ba4]">
                Script de lecture DOM (sans token)
              </span>
              <button
                type="button"
                onClick={handleCopyScript}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#5865f2] px-3 py-1 text-xs font-semibold text-white transition hover:bg-[#4752c4]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copié !' : 'Copier le script'}
              </button>
            </div>
            <pre className="max-h-28 overflow-auto font-mono text-[11px] leading-relaxed text-[#b5bac1]">
              {DISCORD_WEB_SCRAPER_SCRIPT}
            </pre>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#b5bac1]">
              Colle ici le JSON généré
            </label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              rows={4}
              placeholder='[{"id": "123...", "displayName": "Noxis", "avatarUrl": "https://cdn.discordapp.com/..."}]'
              className="w-full rounded-lg border border-[#3f4147] bg-[#1e1f22] p-3 font-mono text-xs text-[#f2f3f5] placeholder-[#6d6f78] outline-none focus:border-[#5865f2]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleImportWebJson}
              disabled={!jsonInput.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5865f2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4752c4] disabled:opacity-40"
            >
              <Upload className="h-4 w-4" />
              Importer ces amis
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Official Discord Data Package */}
      {tab === 'data-package' && (
        <div className="space-y-4">
          <p className="text-sm text-[#dbdee1]">
            Dans Discord : <strong>Paramètres → Données et confidentialité → Demander toutes mes données</strong>.
            Une fois l’archive reçue par e-mail, dépose directement le fichier{' '}
            <code className="rounded bg-[#1e1f22] px-1.5 py-0.5 text-xs text-[#f2f3f5]">.zip</code>{' '}
            complet ou le fichier{' '}
            <code className="rounded bg-[#1e1f22] px-1.5 py-0.5 text-xs text-[#f2f3f5]">
              account/user.json
            </code>{' '}
            ci-dessous.
          </p>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handlePackageFile(e.dataTransfer.files[0]);
            }}
            onClick={() => packageInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#4e5058] bg-[#1e1f22]/70 px-6 py-10 text-center transition hover:border-[#5865f2] hover:bg-[#1e1f22]"
          >
            <FileArchive className="mb-3 h-10 w-10 text-[#5865f2]" />
            <p className="text-sm font-semibold text-[#f2f3f5]">
              {busy ? 'Lecture du fichier en cours...' : 'Clique ou glisse ton user.json / package.zip ici'}
            </p>
            <p className="mt-1 text-xs text-[#949ba4]">
              Seuls tes amis confirmés (type 1) sont importés — les utilisateurs bloqués sont ignorés.
            </p>
            <input
              ref={packageInputRef}
              type="file"
              accept=".json,.zip"
              className="hidden"
              onChange={(e) => void handlePackageFile(e.target.files?.[0])}
            />
          </div>
        </div>
      )}

      {/* TAB 3: Manual Add / Bulk Images / Demo */}
      {tab === 'manual' && (
        <div className="space-y-5">
          <form onSubmit={handleAddManualFriend} className="space-y-3 rounded-xl bg-[#1e1f22] p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#b5bac1]">
              Ajouter un ami manuellement
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Nom affiché (requis)"
                className="rounded-lg border border-[#3f4147] bg-[#2b2d31] px-3 py-2 text-sm text-white placeholder-[#949ba4] outline-none focus:border-[#5865f2]"
              />
              <input
                type="text"
                value={manualUsername}
                onChange={(e) => setManualUsername(e.target.value)}
                placeholder="@pseudo (optionnel)"
                className="rounded-lg border border-[#3f4147] bg-[#2b2d31] px-3 py-2 text-sm text-white placeholder-[#949ba4] outline-none focus:border-[#5865f2]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                type="url"
                value={manualAvatarUrl}
                onChange={(e) => {
                  setManualAvatarUrl(e.target.value);
                  setManualPreview(null);
                }}
                placeholder="URL de l'avatar (ou choisis un fichier →)"
                className="min-w-[200px] flex-1 rounded-lg border border-[#3f4147] bg-[#2b2d31] px-3 py-2 text-sm text-white placeholder-[#949ba4] outline-none focus:border-[#5865f2]"
              />
              <button
                type="button"
                onClick={() => singleImageRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#35373c] px-3 py-2 text-xs font-semibold text-[#f2f3f5] hover:bg-[#404249]"
              >
                <ImagePlus className="h-4 w-4" />
                Fichier
              </button>
              <input
                ref={singleImageRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleManualSingleImage(e.target.files?.[0])}
              />
            </div>

            {manualPreview && (
              <div className="flex items-center gap-2 text-xs text-[#57f287]">
                <img
                  src={manualPreview}
                  alt="Aperçu"
                  className="h-10 w-10 rounded-md object-cover ring-1 ring-white/20"
                />
                <span>Image prête (redimensionnée en 256×256)</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4752c4]"
              >
                <UserPlus className="h-4 w-4" />
                Ajouter cet ami
              </button>
            </div>
          </form>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => bulkImagesRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#3f4147] bg-[#1e1f22] px-4 py-3 text-sm font-semibold text-[#f2f3f5] transition hover:border-[#5865f2] hover:bg-[#232428]"
            >
              <ImagePlus className="h-4 w-4 text-[#5865f2]" />
              Importer plusieurs images
            </button>
            <input
              ref={bulkImagesRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => void handleBulkImages(e.target.files)}
            />

            <button
              type="button"
              onClick={handleLoadDemo}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#fee75c]/30 bg-[#fee75c]/10 px-4 py-3 text-sm font-semibold text-[#fee75c] transition hover:bg-[#fee75c]/20"
            >
              <Sparkles className="h-4 w-4" />
              Charger la liste de démo (10)
            </button>
          </div>
        </div>
      )}
    </AppDialog>
  );
}
