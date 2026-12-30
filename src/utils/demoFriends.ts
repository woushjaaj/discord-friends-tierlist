import type { FriendItem } from '../types/tierlist';

function createInitialAvatarSvg(initials: string, bg: string, accent: string): string {
  const safe = initials.replace(/[<>&"']/g, '').slice(0, 2).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="${accent}"/>
      </linearGradient>
    </defs>
    <rect width="256" height="256" fill="url(#g)"/>
    <circle cx="128" cy="128" r="96" fill="rgba(255,255,255,0.12)"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="96">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getFallbackAvatar(displayName: string, id: string): string {
  const palettes: Array<[string, string]> = [
    ['#5865F2', '#4752C4'],
    ['#EB459E', '#C026D3'],
    ['#57F287', '#16A34A'],
    ['#FEE75C', '#EA580C'],
    ['#ED4245', '#B91C1C'],
    ['#3BA55C', '#0D9488'],
    ['#00A8FC', '#2563EB'],
    ['#F0B232', '#D97706'],
  ];
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const [bg, accent] = palettes[Math.abs(hash) % palettes.length];
  const words = displayName.trim().split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`
      : displayName.trim().slice(0, 2) || '?';
  return createInitialAvatarSvg(initials, bg, accent);
}

export const DEMO_FRIENDS: FriendItem[] = [
  {
    id: 'demo-1',
    displayName: 'Noxis',
    username: 'noxis_gg',
    avatarUrl: createInitialAvatarSvg('NX', '#5865F2', '#3B82F6'),
    source: 'demo',
  },
  {
    id: 'demo-2',
    displayName: 'Milo',
    username: 'milo.wav',
    avatarUrl: createInitialAvatarSvg('ML', '#EB459E', '#9333EA'),
    source: 'demo',
  },
  {
    id: 'demo-3',
    displayName: 'Kira',
    username: 'kira_san',
    avatarUrl: createInitialAvatarSvg('KR', '#10B981', '#059669'),
    source: 'demo',
  },
  {
    id: 'demo-4',
    displayName: 'Zéphyr',
    username: 'zephyr99',
    avatarUrl: createInitialAvatarSvg('ZP', '#F59E0B', '#D97706'),
    source: 'demo',
  },
  {
    id: 'demo-5',
    displayName: 'Sora',
    username: 'sora_fps',
    avatarUrl: createInitialAvatarSvg('SR', '#EF4444', '#B91C1C'),
    source: 'demo',
  },
  {
    id: 'demo-6',
    displayName: 'Léo',
    username: 'leo.dev',
    avatarUrl: createInitialAvatarSvg('LO', '#06B6D4', '#2563EB'),
    source: 'demo',
  },
  {
    id: 'demo-7',
    displayName: 'Chloé',
    username: 'chloe_art',
    avatarUrl: createInitialAvatarSvg('CH', '#EC4899', '#F43F5E'),
    source: 'demo',
  },
  {
    id: 'demo-8',
    displayName: 'Baguette',
    username: 'baguette_prime',
    avatarUrl: createInitialAvatarSvg('BG', '#8B5CF6', '#6D28D9'),
    source: 'demo',
  },
  {
    id: 'demo-9',
    displayName: 'Tomo',
    username: 'tomo_afk',
    avatarUrl: createInitialAvatarSvg('TM', '#14B8A6', '#0F766E'),
    source: 'demo',
  },
  {
    id: 'demo-10',
    displayName: 'Valky',
    username: 'valkyrie_fr',
    avatarUrl: createInitialAvatarSvg('VK', '#F97316', '#EA580C'),
    source: 'demo',
  },
];
