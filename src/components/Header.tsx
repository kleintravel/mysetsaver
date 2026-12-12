import { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  Anchor,
  BedDouble,
  Database,
  HelpCircle,
  ImageDown,
  MoreVertical,
  RefreshCw,
  Share2,
  Wifi,
  WifiOff,
} from 'lucide-react';

export type SyncStatus = 'synced' | 'syncing' | 'offline-cache';

interface HeaderProps {
  festivalName: string;
  shipName: string;
  cabinNumber: string;
  syncStatus: SyncStatus;
  lastSyncedAt?: string;
  onOpenHelp: () => void;
  onOpenCabin: () => void;
  onOpenShare: () => void;
  onOpenWallpaper: () => void;
  onOpenPrivacy: () => void;
  onOpenAccessibility: () => void;
  onSyncSchedule: () => void;
  onNavigateHome: () => void;
}

export function Header({
  festivalName,
  shipName,
  cabinNumber,
  syncStatus,
  lastSyncedAt,
  onOpenHelp,
  onOpenCabin,
  onOpenShare,
  onOpenWallpaper,
  onOpenPrivacy,
  onOpenAccessibility,
  onSyncSchedule,
  onNavigateHome,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const isSyncing = syncStatus === 'syncing';
  const isSynced = syncStatus === 'synced';

  const statusLabel = isSyncing ? 'Syncing…' : isSynced ? 'Synced' : 'Offline Cache';
  const statusTitle = isSyncing
    ? 'Checking Google Sheet for updates…'
    : isSynced
      ? lastSyncedAt
        ? `Synced (${new Date(lastSyncedAt).toLocaleString()})`
        : 'Schedule synced'
      : 'Using local phone cache (offline or ship Wi-Fi captive portal)';

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-md">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center gap-2 text-left group min-w-0 flex-1"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[var(--accent-mint)] text-[var(--bg-void)] shadow-md shrink-0">
            <Anchor className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5">
              <span className="text-sm sm:text-lg font-black tracking-tight text-white group-hover:text-[var(--accent-mint)] transition-colors truncate leading-tight">
                My Set Saver
              </span>
              <span
                className={`inline-flex items-center gap-1 self-start sm:self-auto px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border shrink-0 ${
                  isSynced || isSyncing
                    ? 'bg-[#0e3f35] border-[var(--accent-mint)]/50 text-[var(--accent-mint)]'
                    : 'bg-[#3d2314] border-[var(--accent-gold)]/60 text-[var(--accent-gold)]'
                }`}
                title={statusTitle}
              >
                {isSyncing ? (
                  <RefreshCw className="w-2.5 h-2.5 sm:w-3 sm:h-3 animate-spin" aria-hidden="true" />
                ) : isSynced ? (
                  <Wifi className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                ) : (
                  <WifiOff className="w-2.5 h-2.5 sm:w-3 sm:h-3" aria-hidden="true" />
                )}
                <span>{statusLabel}</span>
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate hidden sm:block">
              {festivalName} • {shipName}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenCabin}
            aria-label={cabinNumber.trim() ? `Cabin ${cabinNumber.trim()}` : 'Set Cabin'}
            className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs font-bold border transition-colors ${
              cabinNumber.trim()
                ? 'bg-[var(--bg-card)] border-[var(--accent-mint)]/60 text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
                : 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]'
            }`}
          >
            <BedDouble className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {cabinNumber.trim() ? (
              <span>
                <span className="hidden sm:inline">Cabin </span>
                {cabinNumber.trim()}
              </span>
            ) : (
              <span>Cabin</span>
            )}
          </button>

          <button
            type="button"
            onClick={onSyncSchedule}
            disabled={isSyncing}
            title={
              lastSyncedAt
                ? `Sync latest schedule from Google Sheet (last synced ${new Date(lastSyncedAt).toLocaleString()})`
                : 'Sync latest schedule from Google Sheet'
            }
            aria-label="Sync schedule"
            className="inline-flex items-center justify-center gap-1.5 p-2 sm:px-2.5 sm:py-2 rounded-full text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw
              className={`w-4 h-4 text-[var(--accent-mint)] ${isSyncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">{isSyncing ? 'Syncing…' : 'Sync'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            title="Share schedule via QR code or link"
            aria-label="Share schedule"
            className="inline-flex items-center justify-center gap-1.5 p-2 sm:px-2.5 sm:py-2 rounded-full text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors"
          >
            <Share2 className="w-4 h-4 text-[var(--accent-pink)]" aria-hidden="true" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={onOpenAccessibility}
            title="Display & Accessibility settings"
            aria-label="Display and accessibility settings"
            className="inline-flex items-center justify-center p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-gold)] hover:bg-[var(--bg-card-hover)] transition-colors"
          >
            <Accessibility className="w-4 h-4" aria-hidden="true" />
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="More tools (Wallpaper, Local Data, Help)"
              title="More tools"
              className="inline-flex items-center justify-center p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors"
            >
              <MoreVertical className="w-4 h-4" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-2xl bg-[var(--bg-page)] border border-[var(--border-subtle)] shadow-2xl p-1.5 space-y-1 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenWallpaper();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-white text-left"
                >
                  <ImageDown className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" />
                  <span>Lock Screen Wallpaper</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenPrivacy();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-white text-left"
                >
                  <Database className="w-4 h-4 text-[var(--accent-gold)]" aria-hidden="true" />
                  <span>My Local Data &amp; Offline</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenHelp();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-white text-left"
                >
                  <HelpCircle className="w-4 h-4 text-[var(--accent-pink)]" aria-hidden="true" />
                  <span>Quick Cruise Guide</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
