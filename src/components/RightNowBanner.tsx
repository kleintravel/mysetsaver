import { useMemo } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  MapPin,
} from 'lucide-react';
import { formatTime12h, formatTimeRange, getNowAndNextStatus } from '../lib/time';
import type { FestivalDay } from '../types/schedule';

interface RightNowBannerProps {
  days: FestivalDay[];
  liveStatus: ReturnType<typeof getNowAndNextStatus>;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onOpenVenueOnMap: (venue: string) => void;
}

function formatCountdown(minutes: number): string {
  if (minutes < 60) return `Starts in ${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `Starts in ${h}h` : `Starts in ${h}h ${m}m`;
}

export function RightNowBanner({
  days,
  liveStatus,
  collapsed = false,
  onToggleCollapsed,
  onOpenVenueOnMap,
}: RightNowBannerProps) {
  const firstDayDate = days[0]?.date ?? '2027-01-22';
  const lastDayDate = days[days.length - 1]?.date ?? '2027-01-26';

  const dayLabelMap = useMemo(
    () => new Map(days.map((d) => [d.date, d.shortLabel])),
    [days],
  );

  const primaryNow = liveStatus.nowItems[0];
  const backupNow = liveStatus.nowItems.slice(1);
  const primaryNext = liveStatus.nextItems[0];

  const isPreCruise = liveStatus.clock.festivalDate < firstDayDate;
  const isPostCruise = liveStatus.clock.festivalDate > lastDayDate;
  const hasAnySaved = liveStatus.nowItems.length > 0 || liveStatus.nextItems.length > 0;

  return (
    <section
      aria-label="Where should I be right now"
      className="mb-5 rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--bg-card)] to-[#0a2926] p-4 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]/70">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent-pink)] text-white shrink-0">
            <Compass className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xs font-black uppercase tracking-wider text-[var(--accent-mint)]">
              Where Should I Be Right Now?
            </h2>
            <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
              Ship Time: {liveStatus.clock.displayTime} (
              {dayLabelMap.get(liveStatus.clock.festivalDate) ?? liveStatus.clock.festivalDate})
            </p>
          </div>
        </div>

        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand right now banner' : 'Collapse right now banner'}
            title={collapsed ? 'Expand banner' : 'Minimize banner'}
            className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white shrink-0"
          >
            {collapsed ? (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {collapsed ? (
        <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white truncate">
            {primaryNow
              ? `Now: ${primaryNow.item.title} @ ${primaryNow.item.venue}`
              : isPreCruise
                ? `Cruise starts ${days[0]?.shortLabel ?? firstDayDate}`
                : 'Nothing saved right now'}
          </span>
          {primaryNext && (
            <span className="text-[11px] font-mono text-[var(--accent-gold)] shrink-0">
              Next: {primaryNext.item.title} ({formatTime12h(primaryNext.item.startTime)})
            </span>
          )}
        </div>
      ) : (
        <div className="pt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* HAPPENING NOW */}
          <div className="rounded-xl bg-[var(--bg-page)]/90 border border-[var(--border-subtle)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--accent-pink-hover)]">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-pink)] animate-pulse" aria-hidden="true" />
                Happening Now
              </span>
              {primaryNow && (
                <span className="text-[11px] font-mono font-bold text-[var(--accent-mint)]">
                  {primaryNow.minutesRemaining} min left
                </span>
              )}
            </div>

            {!hasAnySaved ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Save bands, events, or dining to see where to be right now.
              </p>
            ) : primaryNow ? (
              <>
                <div className="text-base font-black text-white leading-tight">
                  Head to {primaryNow.item.venue}
                  {primaryNow.item.venueLocation ? ` • ${primaryNow.item.venueLocation}` : ''}
                </div>
                <div className="text-sm font-bold text-[var(--text-secondary)]">
                  {primaryNow.item.title}
                  <span className="ml-2 text-xs font-mono text-[var(--text-muted)]">
                    ({formatTimeRange(primaryNow.item.startTime, primaryNow.item.endTime)})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenVenueOnMap(primaryNow.item.venue)}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--accent-mint)] hover:underline"
                >
                  <span>Directions to {primaryNow.item.venue}</span>
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
                {backupNow.length > 0 && (
                  <p className="text-[11px] text-[var(--accent-gold)] pt-1">
                    Also on now ({backupNow.length} backup):{' '}
                    {backupNow.map((b) => `${b.item.title} @ ${b.item.venue}`).join(', ')}
                  </p>
                )}
              </>
            ) : isPreCruise ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Cruise starts {days[0]?.shortLabel ?? firstDayDate} — this live tracker will activate automatically on board.
              </p>
            ) : isPostCruise ? (
              <p className="text-xs text-[var(--text-secondary)]">
                Thanks for sailing! Your saved schedule stays right here for memories.
              </p>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Nothing saved for this exact minute — enjoy the ship!
              </p>
            )}
          </div>

          {/* UP NEXT */}
          <div className="rounded-xl bg-[var(--bg-page)]/65 border border-[var(--border-subtle)] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-[var(--accent-mint)]">
                <Clock className="w-3 h-3" aria-hidden="true" />
                Up Next
              </span>
              {primaryNext && (
                <span className="text-[11px] font-mono font-bold text-[var(--accent-gold)]">
                  {primaryNext.isSameDay
                    ? formatCountdown(primaryNext.minutesUntil)
                    : `${dayLabelMap.get(primaryNext.item.day) ?? primaryNext.item.day} • ${formatTime12h(primaryNext.item.startTime)}`}
                </span>
              )}
            </div>

            {primaryNext ? (
              <>
                <div className="text-base font-extrabold text-white leading-tight">
                  {primaryNext.item.title}
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--text-secondary)]">
                  <span className="font-mono font-bold text-[var(--accent-mint)]">
                    {formatTimeRange(primaryNext.item.startTime, primaryNext.item.endTime)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenVenueOnMap(primaryNext.item.venue)}
                    className="inline-flex items-center gap-1 hover:text-[var(--accent-mint)] hover:underline"
                  >
                    <MapPin className="w-3 h-3 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>
                      {primaryNext.item.venue}
                      {primaryNext.item.venueLocation ? ` (${primaryNext.item.venueLocation})` : ''}
                    </span>
                  </button>
                </div>
                {liveStatus.nextItems.length > 1 && (
                  <p className="text-[11px] text-[var(--text-muted)]">
                    + {liveStatus.nextItems.length - 1} other saved item at this time
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                No upcoming saved sets or dining on your timeline.
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
