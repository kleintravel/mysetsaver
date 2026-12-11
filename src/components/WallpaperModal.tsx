import { useEffect, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { renderWallpaperCanvas } from '../lib/wallpaper';
import type { ConflictRank } from '../lib/time';
import type { ClashInfo, FestivalCatalog, TimelineEntry } from '../types/schedule';

interface WallpaperModalProps {
  open: boolean;
  onClose: () => void;
  catalog: FestivalCatalog;
  defaultDay: string;
  allTimelineItems: TimelineEntry[];
  clashes: Record<string, ClashInfo[]>;
  conflictRanks: Record<string, ConflictRank>;
  cabinNumber: string;
}

export function WallpaperModal({
  open,
  onClose,
  catalog,
  defaultDay,
  allTimelineItems,
  clashes,
  conflictRanks,
  cabinNumber,
}: WallpaperModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [day, setDay] = useState(defaultDay === 'all' ? catalog.days[0]?.date ?? '' : defaultDay);
  const [showCabin, setShowCabin] = useState(true);
  const [includePersonal, setIncludePersonal] = useState(true);

  useEffect(() => {
    if (open && defaultDay !== 'all') {
      setDay(defaultDay);
    }
  }, [open, defaultDay]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const dayObj = catalog.days.find((d) => d.date === day) ?? null;
    const dayItems = allTimelineItems.filter((item) => item.day === day);
    renderWallpaperCanvas(canvasRef.current, {
      festivalName: catalog.festivalName,
      day: dayObj,
      items: dayItems,
      clashes,
      conflictRanks,
      cabinNumber,
      showCabin,
      includePersonal,
    });
  }, [open, catalog, day, allTimelineItems, clashes, conflictRanks, cabinNumber, showCabin, includePersonal]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      const link = document.createElement('a');
      link.download = `mysetsaver-${day}.png`;
      if (blob) {
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else {
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    }, 'image/png');
  };

  const handleNativeShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.share) {
      handleDownload();
      return;
    }
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `mysetsaver-${day}.png`, { type: 'image/png' });
      try {
        await navigator.share({
          title: 'My Set Saver Wallpaper',
          files: [file],
        });
      } catch {
        handleDownload();
      }
    }, 'image/png');
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Lock Screen Wallpaper Export"
      maxWidthClass="w-full max-w-lg"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="wp-day" className="block text-xs font-bold text-[var(--text-secondary)]">
              Festival Day
            </label>
            <select
              id="wp-day"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            >
              {catalog.days.map((d) => (
                <option key={d.id} value={d.date}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-end gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showCabin}
                onChange={(e) => setShowCabin(e.target.checked)}
                className="accent-[var(--accent-pink)] w-4 h-4"
              />
              <span>Show Cabin #{cabinNumber || '—'}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includePersonal}
                onChange={(e) => setIncludePersonal(e.target.checked)}
                className="accent-[var(--accent-mint)] w-4 h-4"
              />
              <span>Include Dining, Breaks &amp; Custom Events</span>
            </label>
          </div>
        </div>

        <div className="flex justify-center bg-[var(--bg-void)] rounded-2xl p-3 border border-[var(--border-subtle)]">
          <canvas
            ref={canvasRef}
            className="w-auto max-h-[380px] rounded-xl shadow-2xl border border-[var(--border-subtle)]"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-white hover:bg-[var(--bg-card-hover)]"
            >
              <Share2 className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" />
              <span>Save / Share Image</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download PNG (1170×2532)</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
