import type { CardSize, FriendItem, LabelDisplayMode, TierList } from '../types/tierlist';
import { getFallbackAvatar } from './demoFriends';

const CARD_PX: Record<CardSize, number> = {
  sm: 72,
  md: 88,
  lg: 108,
};

function slugifyFilename(title: string): string {
  const cleaned = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'discord-tierlist';
}

function loadImageElement(src: string, timeoutMs = 4500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    img.onload = () => done(img);
    img.onerror = () => done(null);
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.src = src;
  });
}

async function loadCorsSafeAvatar(friend: FriendItem): Promise<HTMLImageElement | null> {
  const url = friend.avatarUrl;
  if (url) {
    if (url.startsWith('data:')) {
      const img = await loadImageElement(url);
      if (img) return img;
    } else {
      // Fetch as blob with CORS to avoid browser cache tainting from non-CORS <img> requests
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        const res = await fetch(url, { mode: 'cors', signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) {
          const blob = await res.blob();
          const objectUrl = URL.createObjectURL(blob);
          const img = await loadImageElement(objectUrl);
          URL.revokeObjectURL(objectUrl);
          if (img) return img;
        }
      } catch {
        // Fallback below if CORS or network fails
      }
    }
  }

  // Always-safe local SVG fallback avatar (never taints canvas)
  const fallbackDataUrl = getFallbackAvatar(friend.displayName, friend.id);
  return loadImageElement(fallbackDataUrl);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = (text || ' ').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Break overly long single word if needed
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  return lines.length > 0 ? lines : [' '];
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return `${out}…`;
}

export async function exportTierListToPng(
  list: TierList,
  labelMode: LabelDisplayMode,
  cardSize: CardSize,
): Promise<void> {
  const scale = 2;
  const boardWidth = 1120;
  const labelColWidth = 144;
  const contentWidth = boardWidth - labelColWidth;
  const headerHeight = 48;
  const cardPx = CARD_PX[cardSize];
  const cardGap = 10;
  const rowPadding = 12;
  const minRowHeight = Math.max(104, cardPx + rowPadding * 2);

  // Preload all avatars used in tiers in parallel
  const rankedFriendIds = Array.from(new Set(list.tiers.flatMap((t) => t.itemIds)));
  const avatarMap = new Map<string, HTMLImageElement | null>();
  await Promise.all(
    rankedFriendIds.map(async (id) => {
      const friend = list.items[id];
      if (!friend) return;
      const img = await loadCorsSafeAvatar(friend);
      avatarMap.set(id, img);
    }),
  );

  // Measure layout using a scratch canvas context
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) {
    throw new Error('Canvas 2D indisponible dans ce navigateur.');
  }

  const cardsPerRow = Math.max(
    1,
    Math.floor((contentWidth - rowPadding * 2 + cardGap) / (cardPx + cardGap)),
  );

  interface RowLayout {
    labelLines: string[];
    fontSize: number;
    lineHeight: number;
    height: number;
    friends: FriendItem[];
  }

  const rowLayouts: RowLayout[] = list.tiers.map((tier) => {
    const friends = tier.itemIds
      .map((id) => list.items[id])
      .filter((f): f is FriendItem => Boolean(f));

    const fontSize = tier.label.length > 24 ? 13 : tier.label.length > 10 ? 16 : 22;
    const lineHeight = Math.round(fontSize * 1.25);
    mctx.font = `800 ${fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    const labelLines = wrapTextLines(mctx, tier.label || ' ', labelColWidth - 20);
    const labelBlockHeight = labelLines.length * lineHeight + 24;

    const numCardRows = Math.max(1, Math.ceil(friends.length / cardsPerRow));
    const cardsBlockHeight =
      numCardRows * cardPx + Math.max(0, numCardRows - 1) * cardGap + rowPadding * 2;

    return {
      labelLines,
      fontSize,
      lineHeight,
      height: Math.max(minRowHeight, labelBlockHeight, cardsBlockHeight),
      friends,
    };
  });

  const totalHeight = headerHeight + rowLayouts.reduce((sum, r) => sum + r.height, 0);

  const canvas = document.createElement('canvas');
  canvas.width = boardWidth * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Impossible d’initialiser le contexte Canvas.');
  }

  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = '#1e1f22';
  ctx.fillRect(0, 0, boardWidth, totalHeight);

  // Header bar
  ctx.fillStyle = '#232428';
  ctx.fillRect(0, 0, boardWidth, headerHeight);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(
    truncateText(ctx, list.title || 'Ma Tierlist Discord', boardWidth - 200),
    18,
    headerHeight / 2,
  );

  const totalFriends = Object.keys(list.items).length;
  const rankedCount = totalFriends - list.poolIds.length;
  ctx.fillStyle = '#949ba4';
  ctx.font = '600 12px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${rankedCount} / ${totalFriends} classés`, boardWidth - 18, headerHeight / 2);

  // Header bottom border
  ctx.fillStyle = '#1e1f22';
  ctx.fillRect(0, headerHeight - 1, boardWidth, 1);

  // Render each tier row
  let y = headerHeight;
  for (let i = 0; i < list.tiers.length; i++) {
    const tier = list.tiers[i];
    const layout = rowLayouts[i];

    // Row content background
    ctx.fillStyle = '#2b2d31';
    ctx.fillRect(labelColWidth, y, contentWidth, layout.height);

    // Colored label cell
    ctx.fillStyle = tier.color || '#FF7F7F';
    ctx.fillRect(0, y, labelColWidth, layout.height);

    // Label text (centered vertically & horizontally, full multi-line)
    ctx.fillStyle = '#111214';
    ctx.font = `800 ${layout.fontSize}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textTotalHeight = layout.labelLines.length * layout.lineHeight;
    let textY = y + (layout.height - textTotalHeight) / 2 + layout.lineHeight / 2;
    for (const line of layout.labelLines) {
      ctx.fillText(line, labelColWidth / 2, textY);
      textY += layout.lineHeight;
    }

    // Vertical divider between label and cards
    ctx.fillStyle = '#1e1f22';
    ctx.fillRect(labelColWidth - 1, y, 1, layout.height);

    // Friend cards
    for (let idx = 0; idx < layout.friends.length; idx++) {
      const friend = layout.friends[idx];
      const col = idx % cardsPerRow;
      const row = Math.floor(idx / cardsPerRow);
      const cardX = labelColWidth + rowPadding + col * (cardPx + cardGap);
      const cardY = y + rowPadding + row * (cardPx + cardGap);

      ctx.save();
      drawRoundedRectPath(ctx, cardX, cardY, cardPx, cardPx, 8);
      ctx.clip();

      // Card base background
      ctx.fillStyle = '#1e1f22';
      ctx.fillRect(cardX, cardY, cardPx, cardPx);

      const img = avatarMap.get(friend.id);
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        // Object-cover center crop
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - side) / 2;
        const sy = (img.naturalHeight - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, cardX, cardY, cardPx, cardPx);
      } else {
        // Zero-fail initial fallback directly on canvas
        ctx.fillStyle = '#5865f2';
        ctx.fillRect(cardX, cardY, cardPx, cardPx);
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.round(cardPx * 0.36)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          (friend.displayName.slice(0, 2) || '?').toUpperCase(),
          cardX + cardPx / 2,
          cardY + cardPx / 2,
        );
      }

      // Username overlay if labelMode === 'always'
      if (labelMode === 'always') {
        const gradHeight = Math.round(cardPx * 0.38);
        const grad = ctx.createLinearGradient(0, cardY + cardPx - gradHeight, 0, cardY + cardPx);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.45, 'rgba(0,0,0,0.68)');
        grad.addColorStop(1, 'rgba(0,0,0,0.92)');
        ctx.fillStyle = grad;
        ctx.fillRect(cardX, cardY + cardPx - gradHeight, cardPx, gradHeight);

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 11px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(
          truncateText(ctx, friend.displayName, cardPx - 8),
          cardX + cardPx / 2,
          cardY + cardPx - 4,
        );
      }

      ctx.restore();

      // Subtle card border
      ctx.save();
      drawRoundedRectPath(ctx, cardX + 0.5, cardY + 0.5, cardPx - 1, cardPx - 1, 8);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    // Horizontal divider between rows
    ctx.fillStyle = '#1e1f22';
    ctx.fillRect(0, y + layout.height - 1, boardWidth, 1);

    y += layout.height;
  }

  // Export via Blob (more reliable than huge data URLs, especially on mobile)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) {
    throw new Error('La génération du PNG a échoué.');
  }

  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = `${slugifyFilename(list.title)}.png`;
  link.href = blobUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
}
