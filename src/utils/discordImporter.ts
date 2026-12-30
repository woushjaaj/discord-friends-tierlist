import JSZip from 'jszip';
import type { FriendItem } from '../types/tierlist';

/**
 * Safe DOM-only script to run in DevTools Console on https://discord.com/channels/@me
 * (Friends -> All tab). It scrolls the virtualized friends list, collects only visible
 * names and avatar <img> URLs, and copies a clean JSON array to the clipboard.
 * It NEVER accesses tokens, cookies, localStorage, or private Discord APIs.
 */
export const DISCORD_WEB_SCRAPER_SCRIPT = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const collected = new Map();

  const findScrollContainer = () => {
    const candidates = Array.from(document.querySelectorAll('[role="list"], [class*="peopleList"]'))
      .map((el) => el.closest('[class*="scroller"]') || el)
      .filter((el) => el && el.scrollHeight > el.clientHeight);
    return candidates[0] || document.querySelector('[class*="peopleList"] [class*="scroller"]') || document.scrollingElement;
  };

  const scanVisible = () => {
    const rows = document.querySelectorAll('[role="listitem"], [class*="peopleListItem"]');
    rows.forEach((row) => {
      const img = row.querySelector('img[src*="cdn.discordapp.com"], img[src*="media.discordapp.net"]');
      const textEls = Array.from(row.querySelectorAll('span, div'))
        .filter((el) => el.children.length === 0 && el.textContent && el.textContent.trim().length > 0)
        .map((el) => el.textContent.trim());

      const uniqueTexts = [...new Set(textEls)].filter(
        (t) => !['En ligne', 'Hors ligne', 'Inactif', 'Ne pas déranger', 'Online', 'Offline', 'Idle', 'Do Not Disturb', 'Invisible', 'Mobile'].includes(t)
      );

      if (uniqueTexts.length === 0 && !img) return;

      const displayName = uniqueTexts[0] || 'Ami Discord';
      const username = uniqueTexts[1] && uniqueTexts[1] !== displayName ? uniqueTexts[1] : undefined;
      let avatarUrl = img ? img.getAttribute('src') : null;
      let id = '';

      if (avatarUrl) {
        const match = avatarUrl.match(/avatars\\/(\\d+)\\//);
        if (match) id = match[1];
        avatarUrl = avatarUrl.replace(/\\?size=\\d+/, '?size=256').replace(/\\.webp(\\?|$)/, '.png$1');
      }

      const key = id || (username ? username.toLowerCase() : displayName.toLowerCase());
      if (!key) return;
      collected.set(key, {
        id: id || 'web-' + key,
        displayName,
        username,
        avatarUrl,
      });
    });
  };

  const scroller = findScrollContainer();
  if (scroller) {
    scroller.scrollTop = 0;
    await sleep(250);
    let lastTop = -1;
    let stagnant = 0;
    while (stagnant < 4) {
      scanVisible();
      const nextTop = Math.min(scroller.scrollTop + Math.max(scroller.clientHeight * 0.75, 300), scroller.scrollHeight);
      if (nextTop === lastTop) {
        stagnant++;
      } else {
        stagnant = 0;
        lastTop = nextTop;
        scroller.scrollTop = nextTop;
      }
      await sleep(180);
    }
    scanVisible();
  } else {
    scanVisible();
  }

  const result = Array.from(collected.values());
  const json = JSON.stringify(result, null, 2);
  try {
    await navigator.clipboard.writeText(json);
    console.log('%c✅ ' + result.length + ' amis copiés dans le presse-papier ! Colle-les dans Tierlist Maker.', 'color: #57F287; font-weight: bold; font-size: 14px;');
  } catch {
    console.log('%c✅ ' + result.length + ' amis trouvés ! Copie le JSON ci-dessous :', 'color: #57F287; font-weight: bold; font-size: 14px;');
    console.log(json);
  }
})();`;

export function buildDiscordAvatarUrl(userId: string, avatarHash?: string | null): string {
  if (avatarHash && typeof avatarHash === 'string' && avatarHash.trim().length > 0) {
    const cleanHash = avatarHash.trim();
    return `https://cdn.discordapp.com/avatars/${userId}/${cleanHash}.png?size=256`;
  }
  try {
    const index = Number((BigInt(userId) >> 22n) % 6n);
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  } catch {
    return `https://cdn.discordapp.com/embed/avatars/0.png`;
  }
}

interface RawDiscordRelationship {
  id?: string;
  type?: number | string;
  nickname?: string | null;
  user?: {
    id?: string;
    username?: string;
    global_name?: string | null;
    avatar?: string | null;
    discriminator?: string;
  };
}

interface RawDiscordUserJson {
  relationships?: RawDiscordRelationship[];
}

function isConfirmedFriendType(type: number | string | undefined): boolean {
  if (type === 1 || type === '1') return true;
  if (typeof type === 'string') {
    const normalized = type.trim().toUpperCase();
    return normalized === 'FRIEND';
  }
  return false;
}

interface RawWebFriend {
  id?: string;
  displayName?: string;
  name?: string;
  username?: string;
  avatarUrl?: string | null;
  avatar?: string | null;
}

/**
 * Parses either:
 * 1) Discord Data Package `account/user.json` (object with `relationships` array, filtering FRIEND / type 1)
 * 2) JSON array exported by the Discord Web DOM scraper
 */
export function parseDiscordFriendsJson(rawText: string): FriendItem[] {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Le contenu JSON est vide.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('JSON invalide. Vérifie que tu as bien copié tout le texte ou choisi le bon fichier.');
  }

  // Case 1: Discord Data Package user.json object
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const obj = parsed as RawDiscordUserJson;
    if (Array.isArray(obj.relationships)) {
      const friends: FriendItem[] = [];
      for (const rel of obj.relationships) {
        // Newer Discord Data Packages use "FRIEND", older ones use 1
        if (!isConfirmedFriendType(rel.type)) continue;
        const user = rel.user;
        const id = String(user?.id || rel.id || '').trim();
        if (!id) continue;

        const username = user?.username?.trim() || undefined;
        const displayName =
          rel.nickname?.trim() ||
          user?.global_name?.trim() ||
          username ||
          `Utilisateur ${id.slice(-4)}`;

        friends.push({
          id,
          displayName,
          username,
          avatarUrl: buildDiscordAvatarUrl(id, user?.avatar),
          source: 'data-package',
        });
      }
      if (friends.length === 0) {
        throw new Error(
          'Aucun ami confirmé ("FRIEND" / type 1) trouvé dans le champ "relationships" de ce fichier.',
        );
      }
      return deduplicateFriends(friends);
    }
    throw new Error('Ce fichier JSON ne contient pas de champ "relationships" (attendu : account/user.json).');
  }

  // Case 2: Array from Discord Web scraper or simple JSON list
  if (Array.isArray(parsed)) {
    const friends: FriendItem[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const entry = parsed[i] as RawWebFriend;
      if (!entry || typeof entry !== 'object') continue;
      const displayName = (entry.displayName || entry.name || entry.username || '').trim();
      if (!displayName) continue;
      const username = entry.username?.trim() || undefined;
      const id = String(entry.id || `web-${displayName.toLowerCase()}-${i}`).trim();
      const rawAvatar = entry.avatarUrl ?? entry.avatar ?? null;
      const avatarUrl =
        typeof rawAvatar === 'string' && rawAvatar.trim().length > 0 ? rawAvatar.trim() : null;

      friends.push({
        id,
        displayName,
        username,
        avatarUrl,
        source: 'discord-web',
      });
    }
    if (friends.length === 0) {
      throw new Error('Aucun ami valide trouvé dans ce JSON.');
    }
    return deduplicateFriends(friends);
  }

  throw new Error('Format JSON non reconnu.');
}

export function deduplicateFriends(items: FriendItem[]): FriendItem[] {
  const seen = new Map<string, FriendItem>();
  for (const item of items) {
    const key = item.id.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, item);
    }
  }
  return Array.from(seen.values());
}

/**
 * Reads either a `user.json` file or the full Discord Data Package `.zip` archive locally in memory.
 */
export async function parseDiscordDataPackageFile(file: File): Promise<FriendItem[]> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.json')) {
    const text = await file.text();
    return parseDiscordFriendsJson(text);
  }

  if (lowerName.endsWith('.zip')) {
    const zip = await JSZip.loadAsync(file);
    // Look for account/user.json (case-insensitive, possibly nested in a root folder)
    const entry = Object.values(zip.files).find(
      (f) => !f.dir && /(^|\/)account\/user\.json$/i.test(f.name),
    );
    if (!entry) {
      throw new Error(
        'Impossible de trouver "account/user.json" dans cette archive ZIP. Vérifie qu’il s’agit bien de ton Pack de données Discord.',
      );
    }
    const text = await entry.async('string');
    return parseDiscordFriendsJson(text);
  }

  throw new Error('Format non supporté. Sélectionne un fichier .json (user.json) ou .zip (Pack de données Discord).');
}

/**
 * Resizes an uploaded image File to a square 256x256 Data URL so localStorage stays fast and small.
 */
export function resizeImageFileToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image invalide ou corrompue.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        // Center-crop square
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
