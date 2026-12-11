import { formatTimeRange, type ConflictRank } from './time';
import type { ClashInfo, FestivalDay, TimelineEntry } from '../types/schedule';

export interface WallpaperOptions {
  festivalName: string;
  day: FestivalDay | null;
  items: TimelineEntry[];
  clashes: Record<string, ClashInfo[]>;
  conflictRanks: Record<string, ConflictRank>;
  cabinNumber: string;
  showCabin: boolean;
  includePersonal: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (truncated.length > 0 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  return `${truncated}…`;
}

export function renderWallpaperCanvas(
  canvas: HTMLCanvasElement,
  options: WallpaperOptions,
): void {
  const width = 1170;
  const height = 2532;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient matching E.N.D. Cruise aesthetic
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#051614');
  grad.addColorStop(0.4, '#0d332f');
  grad.addColorStop(1, '#051614');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative glow orbs
  const mintGlow = ctx.createRadialGradient(220, 420, 20, 220, 420, 500);
  mintGlow.addColorStop(0, 'rgba(84, 202, 159, 0.16)');
  mintGlow.addColorStop(1, 'rgba(84, 202, 159, 0)');
  ctx.fillStyle = mintGlow;
  ctx.fillRect(0, 0, width, 1000);

  const pinkGlow = ctx.createRadialGradient(950, 2000, 20, 950, 2000, 560);
  pinkGlow.addColorStop(0, 'rgba(238, 96, 170, 0.14)');
  pinkGlow.addColorStop(1, 'rgba(238, 96, 170, 0)');
  ctx.fillStyle = pinkGlow;
  ctx.fillRect(0, 1400, width, 1132);

  // Top safe zone for phone lock screen clock (~560px)
  const padX = 72;
  let cursorY = 580;

  // Header bar
  ctx.fillStyle = '#54ca9f';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(options.festivalName.toUpperCase(), padX, cursorY);

  if (options.showCabin && options.cabinNumber.trim()) {
    const cabinLabel = `CABIN ${options.cabinNumber.trim().toUpperCase()}`;
    ctx.font = '800 32px ui-monospace, SFMono-Regular, monospace';
    const textW = ctx.measureText(cabinLabel).width;
    const pillW = textW + 52;
    const pillH = 62;
    const pillX = width - padX - pillW;
    const pillY = cursorY - 46;

    drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 31);
    ctx.fillStyle = '#ee60aa';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillText(cabinLabel, pillX + 26, cursorY - 3);
  }

  cursorY += 68;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px system-ui, -apple-system, sans-serif';
  const dayTitle = options.day ? options.day.label : 'My Saved Schedule';
  ctx.fillText(truncateText(ctx, dayTitle, width - padX * 2), padX, cursorY);

  if (options.day?.themeNight) {
    cursorY += 46;
    ctx.fillStyle = '#ddf4ec';
    ctx.font = '600 30px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `Theme: ${options.day.themeNight} • ${options.day.portStatus}`,
      padX,
      cursorY,
    );
  }

  cursorY += 40;
  ctx.strokeStyle = 'rgba(84, 202, 159, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(padX, cursorY);
  ctx.lineTo(width - padX, cursorY);
  ctx.stroke();

  cursorY += 44;

  const filtered = options.includePersonal
    ? options.items
    : options.items.filter((i) => i.source === 'catalog');

  const bottomSafeY = height - 150;
  const availableHeight = bottomSafeY - cursorY;
  const maxItems = Math.min(filtered.length, 14);
  const rowGap = 18;
  const rowHeight =
    maxItems > 0
      ? Math.min(132, Math.max(88, Math.floor((availableHeight - rowGap * maxItems) / maxItems)))
      : 120;

  if (filtered.length === 0) {
    ctx.fillStyle = '#9fd0c4';
    ctx.font = '600 36px system-ui, -apple-system, sans-serif';
    ctx.fillText('No sets or events saved for this day yet.', padX, cursorY + 80);
  } else {
    for (let i = 0; i < maxItems; i++) {
      const item = filtered[i];
      const hasClash = (options.clashes[item.id]?.length ?? 0) > 0;
      const cRank = options.conflictRanks[item.id];
      const cardW = width - padX * 2;

      drawRoundedRect(ctx, padX, cursorY, cardW, rowHeight, 22);
      ctx.fillStyle =
        item.kind === 'dining' || item.kind === 'break' || item.kind === 'custom'
          ? 'rgba(23, 155, 145, 0.22)'
          : 'rgba(18, 63, 58, 0.92)';
      ctx.fill();

      ctx.lineWidth = hasClash ? 3 : 2;
      ctx.strokeStyle = hasClash ? '#f1693a' : 'rgba(84, 202, 159, 0.35)';
      ctx.stroke();

      // Left accent bar
      drawRoundedRect(ctx, padX, cursorY, 12, rowHeight, 6);
      ctx.fillStyle =
        item.kind === 'music'
          ? '#ee60aa'
          : item.kind === 'non-music'
            ? '#54ca9f'
            : item.kind === 'dining'
              ? '#ffc33d'
              : item.kind === 'custom'
                ? '#c084fc'
                : '#179b91';
      ctx.fill();

      const textX = padX + 34;
      const timeStr = formatTimeRange(item.startTime, item.endTime);

      ctx.fillStyle = '#54ca9f';
      ctx.font = '700 26px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(timeStr, textX, cursorY + 40);

      if (hasClash && cRank) {
        const badge = cRank.rank === 1 ? '#1 PICK' : `#${cRank.rank} BACKUP`;
        ctx.font = '800 22px system-ui, -apple-system, sans-serif';
        const bw = ctx.measureText(badge).width + 28;
        drawRoundedRect(ctx, padX + cardW - bw - 22, cursorY + 14, bw, 36, 18);
        ctx.fillStyle = cRank.rank === 1 ? '#ffc33d' : '#f1693a';
        ctx.fill();
        ctx.fillStyle = '#051614';
        ctx.fillText(badge, padX + cardW - bw - 8, cursorY + 39);
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        truncateText(ctx, item.title, cardW - 64),
        textX,
        cursorY + (rowHeight >= 110 ? 82 : 76),
      );

      if (rowHeight >= 112) {
        ctx.fillStyle = '#ddf4ec';
        ctx.font = '500 24px system-ui, -apple-system, sans-serif';
        const meta = item.venueLocation ? `${item.venue} (${item.venueLocation})` : item.venue;
        ctx.fillText(truncateText(ctx, meta, cardW - 64), textX, cursorY + 114);
      }

      cursorY += rowHeight + rowGap;
    }

    if (filtered.length > maxItems) {
      ctx.fillStyle = '#9fd0c4';
      ctx.font = '600 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(`+ ${filtered.length - maxItems} more in My Set Saver`, padX, cursorY + 26);
    }
  }

  // Footer
  ctx.fillStyle = 'rgba(221, 244, 236, 0.7)';
  ctx.font = '600 24px system-ui, -apple-system, sans-serif';
  ctx.fillText('MySetSaver.com • Offline Ready', padX, height - 68);
}
