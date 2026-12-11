import {
  Anchor,
  BedDouble,
  Database,
  HelpCircle,
  ImageDown,
  Moon,
  Share2,
  ShieldCheck,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';

interface HeaderProps {
  festivalName: string;
  shipName: string;
  cabinNumber: string;
  isOnline: boolean;
  isAdminRoute: boolean;
  sunlightMode: boolean;
  onToggleSunlight: () => void;
  onOpenHelp: () => void;
  onOpenCabin: () => void;
  onOpenShare: () => void;
  onOpenWallpaper: () => void;
  onOpenPrivacy: () => void;
  onNavigateAdmin: () => void;
  onNavigateHome: () => void;
}

export function Header({
  festivalName,
  shipName,
  cabinNumber,
  isOnline,
  isAdminRoute,
  sunlightMode,
  onToggleSunlight,
  onOpenHelp,
  onOpenCabin,
  onOpenShare,
  onOpenWallpaper,
  onOpenPrivacy,
  onNavigateAdmin,
  onNavigateHome,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/95 backdrop-blur-md">
      <div className="max-w-4xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 text-left group"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--accent-mint)] text-[var(--bg-void)] shadow-md">
              <Anchor className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-white group-hover:text-[var(--accent-mint)] transition-colors">
                  My Set Saver
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                    isOnline
                      ? 'bg-[#0e3f35] border-[var(--accent-mint)]/50 text-[var(--accent-mint)]'
                      : 'bg-[#3d2314] border-[var(--accent-gold)]/60 text-[var(--accent-gold)]'
                  }`}
                  title={isOnline ? 'Online — schedule synced' : 'Offline — using local phone cache'}
                >
                  {isOnline ? (
                    <Wifi className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <WifiOff className="w-3 h-3" aria-hidden="true" />
                  )}
                  {isOnline ? 'Synced' : 'Offline'}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {festivalName} • {shipName}
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCabin}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              cabinNumber.trim()
                ? 'bg-[var(--bg-card)] border-[var(--accent-mint)]/60 text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
                : 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]'
            }`}
          >
            <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{cabinNumber.trim() ? `Cabin ${cabinNumber.trim()}` : 'Set Cabin'}</span>
          </button>

          {!isAdminRoute && (
            <>
              <button
                type="button"
                onClick={onOpenWallpaper}
                title="Export phone lock screen wallpaper"
                aria-label="Export phone wallpaper"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors"
              >
                <ImageDown className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" />
                <span className="hidden sm:inline">Wallpaper</span>
              </button>

              <button
                type="button"
                onClick={onOpenShare}
                title="Share schedule via QR code or link"
                aria-label="Share schedule"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors"
              >
                <Share2 className="w-4 h-4 text-[var(--accent-pink)]" aria-hidden="true" />
                <span className="hidden sm:inline">Share</span>
              </button>

              <button
                type="button"
                onClick={onOpenPrivacy}
                title="View local storage & purge data"
                aria-label="My local data and privacy"
                className="inline-flex items-center justify-center p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors"
              >
                <Database className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onToggleSunlight}
                aria-pressed={sunlightMode}
                title={sunlightMode ? 'Switch to Dark Mode' : 'Switch to Pool Deck Sunlight Mode'}
                aria-label={sunlightMode ? 'Switch to dark mode' : 'Switch to sunlight mode'}
                className="inline-flex items-center justify-center p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-gold)] hover:bg-[var(--bg-card-hover)] transition-colors"
              >
                {sunlightMode ? (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenHelp}
                title="Quick Cruise Guide"
                aria-label="Quick cruise guide"
                className="inline-flex items-center justify-center p-2 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-white transition-colors"
              >
                <HelpCircle className="w-4 h-4" aria-hidden="true" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={isAdminRoute ? onNavigateHome : onNavigateAdmin}
            title={isAdminRoute ? 'Back to schedule' : 'Admin schedule builder'}
            aria-label={isAdminRoute ? 'Back to schedule' : 'Admin'}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              isAdminRoute
                ? 'bg-[var(--accent-mint)] border-[var(--accent-mint)] text-[var(--bg-void)]'
                : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isAdminRoute ? 'App' : 'Admin'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
