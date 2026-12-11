import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, Compass, MapPin, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { formatTimeRange, getNowAndNextStatus } from '../lib/time';
import type { FestivalDay, TimelineEntry } from '../types/schedule';

interface RightNowBannerProps {
  days: FestivalDay[];
  items: TimelineEntry[];
  priorityOrder: string[];
  shipTimeOffsetHours: number;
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
  onChangeShipTimeOffset,
  onOpenVenueOnMap,
}: RightNowBannerProps) {
  const [liveNow, setLiveNow] = useState(() => new Date());
  const [simOpen, setSimOpen] = useState(false);
  const [simDay, setSimDay] = useState(days[0]?.date ?? '2026-01-22');
  const [simTime, setSimTime] = useState('21:30');
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setLiveNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const effectiveNow = useMemo(() => {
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
      getNowAndNextStatus(
        items,
        priorityOrder,
        effectiveNow,
        isSimulating ? 0 : shipTimeOffsetHours,
      ),
    [items, priorityOrder, effectiveNow, isSimulating, shipTimeOffsetHours],
  );

  const primaryNow = status.nowItems[0];
  const backupNow = status.nowItems.slice(1);
  const primaryNext = status.nextItems[0];

  return (
    <section
      aria-label="Where should I be right now"
      className="mb-5 rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[var(--bg-card)] to-[#0a2926] p-4 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]/70">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent-pink)] text-white">
            <Compass className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xs font-black uppercase tracking-wider text-[var(--accent-mint)]">
              Where Should I Be Right Now?
            </h2>
            <p className="text-[11px] font-mono text-[var(--text-secondary)]">
              {isSimulating ? 'Previewing' : 'Ship Time (Miami)'}: {status.clock.displayTime} ({status.clock.festivalDate})
              {!isSimulating && shipTimeOffsetHours !== 0 && ` • ${shipTimeOffsetHours > 0 ? `+${shipTimeOffsetHours}h` : `${shipTimeOffsetHours}h`}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSimOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
        >
          <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
          <span>{isSimulating ? 'Simulating' : 'Test Time'}</span>
        </button>
      </div>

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

          {isSimulating && (
            <button
              type="button"
              onClick={() => setIsSimulating(false)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--accent-mint)] text-[var(--bg-void)]"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Use Live Clock</span>
            </button>
          )}

          <div className="space-y-1 ml-auto">
            <label htmlFor="ship-offset" className="block text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Ship Time Offset
            </label>
            <select
              id="ship-offset"
              value={shipTimeOffsetHours}
              onChange={(e) => onChangeShipTimeOffset(Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-white"
            >
              <option value={-1}>-1 hour</option>
              <option value={0}>0h (Phone = Ship)</option>
              <option value={1}>+1 hour</option>
            </select>
          </div>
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
                  Also on now ({backupNow.length} backup): {backupNow.map((b) => `${b.item.title} @ ${b.item.venue}`).join(', ')}
                </p>
              )}
            </>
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
                  : `Next on ${primaryNext.item.day}`}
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
    </section>
  );
}
