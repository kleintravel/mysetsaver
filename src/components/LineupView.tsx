import { useMemo, useState } from 'react';
import { Clock, Heart, MapPin, Music, Pencil, Search, Sparkles } from 'lucide-react';
import { formatTimeRange, toFestivalMinutes } from '../lib/time';
import type { FestivalCatalog, ScheduleEvent, TimeOverride } from '../types/schedule';

interface LineupViewProps {
  catalog: FestivalCatalog;
  selectedDay: string;
  onSelectDay: (day: string) => void;
  savedEventIds: string[];
  timeOverrides: Record<string, TimeOverride>;
  onToggleSave: (eventId: string) => void;
  onEditTime: (event: ScheduleEvent) => void;
}

export function LineupView({
  catalog,
  selectedDay,
  onSelectDay,
  savedEventIds,
  timeOverrides,
  onToggleSave,
  onEditTime,
}: LineupViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'music' | 'non-music'>('all');
  const [venueFilter, setVenueFilter] = useState<string>('all');

  const activeDayObj = catalog.days.find((d) => d.date === selectedDay) ?? catalog.days[0];

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.events
      .map((evt) => {
        const override = timeOverrides[evt.id];
        return {
          event: evt,
          effectiveDay: override?.day ?? evt.day,
          effectiveStart: override?.startTime ?? evt.startTime,
          effectiveEnd: override?.endTime ?? evt.endTime,
          effectiveVenue: override?.venue ?? evt.venue,
          isEdited: Boolean(override),
        };
      })
      .filter((item) => {
        if (item.effectiveDay !== selectedDay) return false;
        if (kindFilter !== 'all' && item.event.kind !== kindFilter) return false;
        if (venueFilter !== 'all' && item.effectiveVenue !== venueFilter) return false;
        if (q) {
          const hay = `${item.event.title} ${item.event.subtitle ?? ''} ${item.effectiveVenue}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          toFestivalMinutes(a.effectiveStart) - toFestivalMinutes(b.effectiveStart),
      );
  }, [catalog.events, timeOverrides, selectedDay, kindFilter, venueFilter, searchQuery]);

  return (
    <section aria-label="Festival lineup" className="space-y-4">
      {/* Day Selector */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Festival days">
        {catalog.days.map((day) => {
          const active = day.date === selectedDay;
          return (
            <button
              key={day.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectDay(day.date)}
              className={`shrink-0 px-4 py-2 rounded-2xl text-left border transition-all ${
                active
                  ? 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white shadow-lg'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
              }`}
            >
              <div className="text-xs font-black tracking-wide uppercase">{day.shortLabel}</div>
              <div className="text-[11px] opacity-90 truncate max-w-[140px]">
                {day.themeNight || day.portStatus}
              </div>
            </button>
          );
        })}
      </div>

      {/* Day Header Banner */}
      {activeDayObj && (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-white">{activeDayObj.label}</h2>
            <p className="text-xs text-[var(--text-muted)]">{activeDayObj.portStatus}</p>
          </div>
          {activeDayObj.themeNight && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#291731] border border-[var(--accent-pink)]/50 text-[var(--accent-pink-hover)]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {activeDayObj.themeNight}
            </span>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="relative sm:col-span-1">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bands or events…"
            aria-label="Search bands or events"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white placeholder:text-[var(--text-muted)] focus:border-[var(--accent-mint)]"
          />
        </div>

        <div className="flex rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-1 gap-1">
          {(['all', 'music', 'non-music'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-bold capitalize transition-colors ${
                kindFilter === k
                  ? 'bg-[var(--accent-mint)] text-[var(--bg-void)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
              }`}
            >
              {k === 'all' ? 'All' : k === 'music' ? 'Bands' : 'Events'}
            </button>
          ))}
        </div>

        <select
          value={venueFilter}
          onChange={(e) => setVenueFilter(e.target.value)}
          aria-label="Filter by venue"
          className="px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
        >
          <option value="all">All Venues</option>
          {catalog.venues.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </div>

      {/* Event Cards */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-secondary)]">
            No matching sets or events for this day.
          </p>
        </div>
      ) : (
        <ul className="space-y-3" role="list">
          {filteredEvents.map(
            ({ event, effectiveStart, effectiveEnd, effectiveVenue, isEdited }) => {
              const saved = savedEventIds.includes(event.id);
              return (
                <li
                  key={event.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    saved
                      ? 'bg-[#154b44] border-[var(--accent-pink)] shadow-md'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            event.kind === 'music'
                              ? 'bg-[#2c1934] text-[var(--accent-pink-hover)]'
                              : 'bg-[#103846] text-[var(--accent-mint)]'
                          }`}
                        >
                          {event.kind === 'music' ? (
                            <Music className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                          )}
                          {event.kind === 'music' ? 'Music' : 'Event'}
                        </span>

                        {isEdited && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#382d12] text-[var(--accent-gold)]">
                            Edited locally
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-extrabold text-white leading-snug">
                        {event.title}
                      </h3>

                      {event.subtitle && (
                        <p className="text-xs text-[var(--text-secondary)]">{event.subtitle}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--accent-mint)]">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          {formatTimeRange(effectiveStart, effectiveEnd)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                          {effectiveVenue}
                          {event.venueLocation ? ` (${event.venueLocation})` : ''}
                        </span>
                      </div>

                      {isEdited && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Original time: {formatTimeRange(event.startTime, event.endTime)} • {event.venue}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <button
                        type="button"
                        aria-pressed={saved}
                        aria-label={saved ? `Remove ${event.title} from My Sets` : `Save ${event.title} to My Sets`}
                        onClick={() => onToggleSave(event.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-extrabold transition-colors ${
                          saved
                            ? 'bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]'
                            : 'bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent-pink)] hover:text-white'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{saved ? 'Saved' : 'Save'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditTime(event)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[var(--text-muted)] hover:text-white hover:bg-[var(--bg-page)] transition-colors"
                      >
                        <Pencil className="w-3 h-3" aria-hidden="true" />
                        <span>{isEdited ? 'Edit / Revert' : 'Edit Time'}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            },
          )}
        </ul>
      )}
    </section>
  );
}
