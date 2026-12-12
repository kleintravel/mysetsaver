import { useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Anchor,
  ArrowUp,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Coffee,
  Footprints,
  MapPin,
  Music,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
  Utensils,
} from 'lucide-react';
import { AutographBandsPanel } from './AutographBandsPanel';
import {
  formatTimeRange,
  toFestivalMinutes,
  type ConflictRank,
  type FestivalClock,
  type TightWalkWarning,
} from '../lib/time';
import type {
  ClashInfo,
  CrewMember,
  FestivalCatalog,
  PersonalItem,
  ScheduleEvent,
  TimelineEntry,
} from '../types/schedule';

interface TimelineViewProps {
  catalog: FestivalCatalog;
  selectedDay: string;
  onSelectDay: (day: string) => void;
  items: TimelineEntry[];
  clashes: Record<string, ClashInfo[]>;
  conflictRanks: Record<string, ConflictRank>;
  tightWalks: Record<string, TightWalkWarning>;
  seenEventIds: string[];
  crewSchedules: CrewMember[];
  autographPicks: Record<string, string[]>;
  onToggleAutographBand: (eventId: string, band: string) => void;
  onOpenVenueOnMap: (venue: string) => void;
  onToggleSeen: (id: string) => void;
  onPromoteConflictPick: (id: string, peerIds: string[]) => void;
  onOpenAddPersonal: () => void;
  onExportCalendar: () => void;
  onEditPersonal: (item: PersonalItem) => void;
  onDeletePersonal: (id: string) => void;
  onEditCatalogTime: (event: ScheduleEvent) => void;
  onRevertOverride: (eventId: string) => void;
  onRemoveSavedEvent: (eventId: string) => void;
  personalItems: PersonalItem[];
  liveClock?: FestivalClock;
  autoJumpToken?: number;
  reduceMotion?: boolean;
}

export function TimelineView({
  catalog,
  selectedDay,
  onSelectDay,
  items,
  clashes,
  conflictRanks,
  tightWalks,
  seenEventIds,
  crewSchedules,
  autographPicks,
  onToggleAutographBand,
  onOpenVenueOnMap,
  onToggleSeen,
  onPromoteConflictPick,
  onOpenAddPersonal,
  onExportCalendar,
  onEditPersonal,
  onDeletePersonal,
  onEditCatalogTime,
  onRevertOverride,
  onRemoveSavedEvent,
  personalItems,
  liveClock,
  autoJumpToken = 0,
  reduceMotion = false,
}: TimelineViewProps) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (autoJumpToken <= 0 || !liveClock) return;
    if (selectedDay !== 'all' && selectedDay !== liveClock.festivalDate) return;

    const target = items.find((item) => {
      if (item.day !== liveClock.festivalDate) return false;
      const startMin = toFestivalMinutes(item.startTime);
      let endMin = toFestivalMinutes(item.endTime);
      if (endMin <= startMin) endMin += 24 * 60;
      return endMin > liveClock.festivalMinutes;
    });

    if (!target || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-timeline-id="${CSS.escape(target.id)}"]`);
    if (el instanceof HTMLElement) {
      requestAnimationFrame(() => {
        el.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'center',
        });
      });
    }
  }, [autoJumpToken, liveClock, selectedDay, items, reduceMotion]);
  const clashCount = Object.keys(clashes).length;
  const activeDayObj =
    selectedDay === 'all' ? null : catalog.days.find((d) => d.date === selectedDay) ?? null;
  const portAlert =
    selectedDay === 'all'
      ? null
      : catalog.dailyHours.find(
          (h) =>
            h.day === selectedDay &&
            h.category === 'port' &&
            Boolean(h.notes && /tender|aboard|safety/i.test(h.notes)),
        ) ?? null;

  return (
    <section aria-label="My personal timeline" className="space-y-4">
      {/* Day Selector */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter timeline by day">
        <button
          type="button"
          role="tab"
          aria-selected={selectedDay === 'all'}
          onClick={() => onSelectDay('all')}
          className={`shrink-0 px-4 py-2 rounded-2xl text-xs font-black uppercase border transition-all ${
            selectedDay === 'all'
              ? 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white shadow-lg'
              : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          All Days
        </button>
        {catalog.days.map((day) => {
          const active = day.date === selectedDay;
          return (
            <button
              key={day.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectDay(day.date)}
              className={`shrink-0 px-4 py-2 rounded-2xl text-xs font-black uppercase border transition-all ${
                active
                  ? 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white shadow-lg'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]'
              }`}
            >
              {day.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Theme Night & Port Day Alert Banners */}
      {(activeDayObj?.themeNight || portAlert) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {activeDayObj?.themeNight && (
            <div className="rounded-xl bg-[#291731] border border-[var(--accent-pink)]/50 px-3.5 py-2.5 flex items-center gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-[var(--accent-pink-hover)] shrink-0" aria-hidden="true" />
              <div>
                <span className="font-bold text-[var(--accent-pink-hover)]">Theme Night: </span>
                <span className="font-extrabold text-white">{activeDayObj.themeNight}</span>
              </div>
            </div>
          )}
          {portAlert && (
            <div className="rounded-xl bg-[#103846] border border-[#38bdf8]/50 px-3.5 py-2.5 flex items-center gap-2 text-xs">
              <Anchor className="w-4 h-4 text-[#7dd3fc] shrink-0" aria-hidden="true" />
              <div>
                <span className="font-bold text-[#7dd3fc]">{portAlert.title}: </span>
                <span className="text-white">{portAlert.notes}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold text-[var(--text-secondary)]">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>

          {clashCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#3d2015] border border-[var(--accent-coral)] text-[#ffb094]">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              {clashCount} conflicting
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              onClick={onExportCalendar}
              title="Download .ics calendar with 15-min offline lock-screen alerts"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--accent-mint)] hover:bg-[var(--bg-card-hover)]"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>Calendar (.ics)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddPersonal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)] transition-colors shadow-md"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Dining / Break / Event</span>
          </button>
        </div>
      </div>

      {/* Timeline List */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center space-y-3">
          <p className="text-base font-bold text-white">Your timeline is empty</p>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Favorite bands or events from the Lineup tab, or add Specialty Dining, Breaks/Lunch, and Custom Group Events here.
          </p>
          <button
            type="button"
            onClick={onOpenAddPersonal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-mint)] text-[var(--bg-void)]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Dining, Break, or Custom Event</span>
          </button>
        </div>
      ) : (
        <ol ref={listRef} className="space-y-3" role="list">
          {items.map((item) => {
            const itemClashes = clashes[item.id] ?? [];
            const hasClash = itemClashes.length > 0;
            const conflictRank = conflictRanks[item.id];
            const tightWalk = tightWalks[item.id];
            const isSeen = seenEventIds.includes(item.id);
            const crewGoing = crewSchedules
              .filter((m) => m.savedEventIds.includes(item.id))
              .map((m) => m.name);

            const dayObj = catalog.days.find((d) => d.date === item.day);
            const catalogEvt =
              item.source === 'catalog'
                ? catalog.events.find((e) => e.id === item.id)
                : undefined;
            const personalObj =
              item.source === 'personal'
                ? personalItems.find((p) => p.id === item.id)
                : undefined;

            return (
              <li
                key={item.id}
                data-timeline-id={item.id}
                className={`rounded-2xl border p-4 transition-all ${
                  isSeen ? 'opacity-75 ' : ''
                }${
                  hasClash
                    ? 'bg-[#2a1d1f] border-[var(--accent-coral)]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          item.kind === 'music'
                            ? 'bg-[#2c1934] text-[var(--accent-pink-hover)]'
                            : item.kind === 'non-music'
                              ? 'bg-[#103846] text-[var(--accent-mint)]'
                              : item.kind === 'dining'
                                ? 'bg-[#3b2f10] text-[var(--accent-gold)]'
                                : item.kind === 'custom'
                                  ? 'bg-[#2f1b38] text-[#e9a8ff]'
                                  : 'bg-[#113d39] text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.kind === 'music' && <Music className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'non-music' && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'dining' && <Utensils className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'break' && <Coffee className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'custom' && <Users className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'dining'
                          ? 'Specialty Dining'
                          : item.kind === 'break'
                            ? 'Break / Lunch'
                            : item.kind === 'custom'
                              ? 'Custom Event'
                              : item.kind}
                      </span>

                      {selectedDay === 'all' && dayObj && (
                        <span className="text-[11px] font-bold text-[var(--text-muted)]">
                          {dayObj.shortLabel}
                        </span>
                      )}

                      {conflictRank && (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                            conflictRank.rank === 1
                              ? 'bg-[var(--accent-gold)] text-[var(--bg-void)]'
                              : 'bg-[#3d2015] border border-[var(--accent-coral)] text-[#ffb094]'
                          }`}
                        >
                          {conflictRank.rank === 1 ? '#1 Pick' : `#${conflictRank.rank} Backup`}
                        </span>
                      )}

                      {item.isEditedLocally && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#382d12] text-[var(--accent-gold)]">
                          Edited locally
                        </span>
                      )}
                    </div>

                    <h3 className={`text-lg font-extrabold text-white ${isSeen ? 'line-through' : ''}`}>
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--accent-mint)]">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {formatTimeRange(item.startTime, item.endTime)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenVenueOnMap(item.venue)}
                        className="inline-flex items-center gap-1.5 hover:text-[var(--accent-mint)] hover:underline text-left"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                        <span>
                          {item.venue}
                          {item.venueLocation ? ` (${item.venueLocation})` : ''}
                        </span>
                      </button>
                    </div>

                    {crewGoing.length > 0 && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#103846] border border-[#67e8f9]/45 text-[#a5f3fc]">
                        <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Crew going: {crewGoing.join(', ')}</span>
                      </div>
                    )}

                    {item.notes &&
                      (catalogEvt?.category === 'Autograph Session' ||
                      /autograph/i.test(item.title) ||
                      catalogEvt?.category === 'Comedy' ||
                      /misery loves comedy/i.test(item.title) ? (
                        <AutographBandsPanel
                          mode={
                            catalogEvt?.category === 'Comedy' ||
                            /misery loves comedy/i.test(item.title)
                              ? 'comedy'
                              : 'autograph'
                          }
                          eventId={item.id}
                          notes={item.notes}
                          selectedBands={autographPicks[item.id] ?? []}
                          onToggleBand={onToggleAutographBand}
                        />
                      ) : (
                        <p className="text-xs italic text-[var(--text-muted)]">{item.notes}</p>
                      ))}

                    {item.isEditedLocally && item.originalStartTime && item.originalEndTime && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Original server time: {formatTimeRange(item.originalStartTime, item.originalEndTime)}
                      </p>
                    )}

                    {tightWalk && (
                      <div className="mt-1.5 rounded-xl bg-[#2f2812] border border-[var(--accent-gold)]/50 px-3 py-1.5 text-[11px] text-[#fde68a] flex items-center gap-1.5">
                        <Footprints className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" aria-hidden="true" />
                        <span>
                          Tight walk ({tightWalk.gapMinutes} min gap): {tightWalk.fromLocation} → {tightWalk.toLocation}
                        </span>
                      </div>
                    )}

                    {hasClash && (
                      <div className="mt-2 rounded-xl bg-[#3d2015] border border-[var(--accent-coral)]/70 px-3 py-2 text-xs text-[#ffd2c2] flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-1">
                          {itemClashes.map((c) => (
                            <div key={c.withId} className="flex items-center gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-coral)] shrink-0" aria-hidden="true" />
                              <span>
                                Overlaps <strong>{c.withTitle}</strong> by {c.overlapMinutes} min
                              </span>
                            </div>
                          ))}
                        </div>

                        {conflictRank && conflictRank.rank > 1 && (
                          <button
                            type="button"
                            onClick={() => onPromoteConflictPick(item.id, conflictRank.peerIds)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[var(--accent-gold)] text-[var(--bg-void)] hover:opacity-95 shrink-0"
                          >
                            <ArrowUp className="w-3 h-3" aria-hidden="true" />
                            <span>Make #1 Pick</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-pressed={isSeen}
                      onClick={() => onToggleSeen(item.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                        isSeen
                          ? 'bg-[var(--accent-mint)] text-[var(--bg-void)]'
                          : 'text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-page)]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isSeen ? 'Seen' : 'Mark Seen'}</span>
                    </button>

                    {catalogEvt && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditCatalogTime(catalogEvt)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-page)]"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit Time</span>
                        </button>
                        {item.isEditedLocally && (
                          <button
                            type="button"
                            onClick={() => onRevertOverride(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--accent-gold)] hover:bg-[var(--bg-page)]"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Revert</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveSavedEvent(item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent-coral)] hover:bg-[var(--bg-page)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </>
                    )}

                    {personalObj && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditPersonal(personalObj)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:text-white hover:bg-[var(--bg-page)]"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePersonal(personalObj.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--accent-coral)] hover:bg-[var(--bg-page)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
