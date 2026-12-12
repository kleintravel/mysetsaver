import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { formatTime12h, formatTimeRange, getNowAndNextStatus } from '../lib/time';
import type { FestivalDay, TimelineEntry } from '../types/schedule';

interface RightNowBannerProps {
  days: FestivalDay[];
  items: TimelineEntry[];
  priorityOrder: string[];
  shipTimeOffsetHours: number;
  liveNow: Date;
  liveStatus: ReturnType<typeof getNowAndNextStatus>;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onChangeShipTimeOffset: (offset: number) => void;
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
  items,
  priorityOrder,
  shipTimeOffsetHours,
  liveNow,
  liveStatus,
  collapsed = false,
  onToggleCollapsed,
  onChangeShipTimeOffset,
  onOpenVenueOnMap,
}: RightNowBannerProps) {
  const firstDayDate = days[0]?.date ?? '2027-01-22';
  const lastDayDate = days[days.length - 1]?.date ?? '2027-01-26';

  const [simOpen, setSimOpen] = useState(false);
  const [simDay, setSimDay] = useState(firstDayDate);
  const [simTime, setSimTime] = useState('21:30');
  const [isSimulating, setIsSimulating] = useState(false);

  const dayLabelMap = useMemo(
    () => new Map(days.map((d) => [d.date, d.shortLabel])),
    [days],
  );

  const simulatedNow = useMemo(() => {
    if (!isSimulating) return liveNow;
    const [y, m, d] = simDay.split('-').map(Number);
    const [hh, mm] = simTime.split(':').map(Number);
    if (!y || !m || !d || !Number.isFinite(hh) || !Number.isFinite(mm)) return liveNow;
    const simulated = new Date(y, m - 1, d, hh, mm, 0);
    if (hh < 5) simulated.setDate(simulated.getDate() + 1);
    return simulated;
  }, [isSimulating, liveNow, simDay, simTime]);

  const status = useMemo(
    () =>
      isSimulating
        ? getNowAndNextStatus(items, priorityOrder, simulatedNow, shipTimeOffsetHours)
        : liveStatus,
    [isSimulating, items, priorityOrder, simulatedNow, shipTimeOffsetHours, liveStatus],
  );

  const primaryNow = status.nowItems[0];
  const backupNow = status.nowItems.slice(1);
  const primaryNext = status.nextItems[0];

  const isPreCruise = status.clock.festivalDate < firstDayDate;
  const isPostCruise = status.clock.festivalDate > lastDayDate;

  const handleToggleSimulator = () => {
    if (!simOpen) {
      setSimOpen(true);
      setIsSimulating(true);
    } else {
      setSimOpen(false);
    }
  };

  const handlePreviewDay1 = () => {
    setSimDay(firstDayDate);
    setSimTime('19:15');
    setIsSimulating(true);
    setSimOpen(true);
  };

  const offsetText =
    shipTimeOffsetHours !== 0
      ? ` • ${shipTimeOffsetHours > 0 ? `+${shipTimeOffsetHours}h` : `${shipTimeOffsetHours}h`} offset`
      : '';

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
              {isSimulating ? 'Previewing' : 'Ship Time (Miami)'}: {status.clock.displayTime} (
              {dayLabelMap.get(status.clock.festivalDate) ?? status.clock.festivalDate})
              {offsetText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleSimulator}
            aria-expanded={simOpen}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors ${
              isSimulating
                ? 'bg-[#2c1934] border-[var(--accent-pink)] text-[var(--accent-pink-hover)]'
                : 'bg-[var(--bg-page)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
            <span>{isSimulating ? 'Preview Mode' : 'Test Time'}</span>
          </button>

          {onToggleCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapsed}
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expand right now banner' : 'Collapse right now banner'}
              title={collapsed ? 'Expand banner' : 'Minimize banner'}
              className="inline-flex items-center justify-center p-1.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
            >
              {collapsed ? (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>

      {collapsed ? (
        <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white truncate">
            {primaryNow
              ? `Now: ${primaryNow.item.title} @ ${primaryNow.item.venue}`
              : isPreCruise
                ? `Before Sail-Away • Starts ${days[0]?.shortLabel ?? firstDayDate}`
                : 'Nothing saved right now'}
          </span>
          {primaryNext && (
            <span className="text-[11px] font-mono text-[var(--accent-gold)] shrink-0">
              Next: {primaryNext.item.title} ({formatTime12h(primaryNext.item.startTime)})
            </span>
          )}
        </div>
      ) : (
        <>
          {simOpen && (
            <div className="mt-3 p-3 rounded-xl bg-[var(--bg-void)]/70 border border-[var(--border-subtle)] flex flex-wrap items-end gap-2.5">
              <div className="space-y-1">
                <label htmlFor="sim-day" className="block text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Cruise Day
                </label>
                <select
                  id="sim-day"
                  value={simDay}
                  onChange={(e) => {
                    setSimDay(e.target.value);
                    setIsSimulating(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-white"
                >
                  {days.map((d) => (
                    <option key={d.id} value={d.date}>
                      {d.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="sim-time" className="block text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Phone Time
                </label>
                <input
                  id="sim-time"
                  type="time"
                  value={simTime}
                  onChange={(e) => {
                    setSimTime(e.target.value);
                    setIsSimulating(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-white"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ship-offset" className="block text-[10px] font-bold uppercase text-[var(--text-muted)]">
                  Ship Time Offset
                </label>
                <select
                  id="ship-offset"
                  value={shipTimeOffsetHours}
                  onChange={(e) => onChangeShipTimeOffset(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-white"
                >
                  <option value={-3}>-3h (Pacific)</option>
                  <option value={-2}>-2h (Mountain)</option>
                  <option value={-1}>-1h (Central)</option>
                  <option value={0}>0h (Phone = Ship)</option>
                  <option value={1}>+1h</option>
                  <option value={2}>+2h</option>
                  <option value={3}>+3h</option>
                </select>
              </div>

              {isSimulating && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSimulating(false);
                    setSimOpen(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-mint)] text-[var(--bg-void)] ml-auto"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Use Live Clock</span>
                </button>
              )}
            </div>
          )}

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

              {items.length === 0 ? (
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
                <div className="space-y-2">
                  <p className="text-xs text-[var(--text-secondary)]">
                    Before Sail-Away • Cruise starts {days[0]?.shortLabel ?? firstDayDate}.
                  </p>
                  <button
                    type="button"
                    onClick={handlePreviewDay1}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[var(--accent-mint)] hover:underline"
                  >
                    <span>Preview Cruise Day 1</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              ) : isPostCruise ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  Cruise wrapped up — use Test Time above to replay any festival day.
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
                  {status.nextItems.length > 1 && (
                    <p className="text-[11px] text-[var(--text-muted)]">
                      + {status.nextItems.length - 1} other saved item at this time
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
        </>
      )}
    </section>
  );
}
