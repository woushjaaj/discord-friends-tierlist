export type FriendSource = 'discord-web' | 'data-package' | 'manual' | 'demo';

export type LabelDisplayMode = 'always' | 'hover' | 'hidden';
export type CardSize = 'sm' | 'md' | 'lg';

export interface FriendItem {
  id: string;
  displayName: string;
  username?: string;
  avatarUrl: string | null;
  source: FriendSource;
}

export interface TierRow {
  id: string;
  label: string;
  color: string;
  itemIds: string[];
}

export interface TierList {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  tiers: TierRow[];
  poolIds: string[];
  items: Record<string, FriendItem>;
}

export interface TierListAppState {
  activeId: string;
  lists: TierList[];
  labelMode: LabelDisplayMode;
  cardSize: CardSize;
}

export const TIER_COLOR_PALETTE = [
  '#FF7F7F', // Classic S (Coral Red)
  '#FFBF7F', // Classic A (Peach Orange)
  '#FFDF7F', // Classic B (Warm Yellow)
  '#FFFF7F', // Classic C (Lemon Yellow)
  '#BFFF7F', // Classic D (Lime Green)
  '#7FFF7F', // Mint Green
  '#7FFFFF', // Cyan
  '#7FBFFF', // Sky Blue
  '#7F7FFF', // Periwinkle
  '#BF7FFF', // Lavender
  '#FF7FFF', // Magenta
  '#5865F2', // Discord Blurple
  '#ED4245', // Discord Red
  '#57F287', // Discord Green
  '#FEE75C', // Discord Yellow
  '#99AAB5', // Discord Grey
] as const;

export const DEFAULT_TIERS: Array<{ label: string; color: string }> = [
  { label: 'S', color: '#FF7F7F' },
  { label: 'A', color: '#FFBF7F' },
  { label: 'B', color: '#FFDF7F' },
  { label: 'C', color: '#BFFF7F' },
  { label: 'D', color: '#7FBFFF' },
];
