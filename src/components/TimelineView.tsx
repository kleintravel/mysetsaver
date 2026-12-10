import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Clock,
  Coffee,
  MapPin,
  Music,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Utensils,
} from 'lucide-react';
import { formatTimeRange } from '../lib/time';
import type {
  ClashInfo,
  FestivalCatalog,
  PersonalItem,
  ScheduleEvent,
  TimelineEntry,
} from '../types/schedule';

interface TimelineViewProps {
  catalog: FestivalCatalog;
  selectedDay: string;
  onSelectDay: (day: string) => void;
  sortMode: 'time' | 'priority';
  onChangeSortMode: (mode: 'time' | 'priority') => void;
  items: TimelineEntry[];
  clashes: Record<string, ClashInfo[]>;
  priorityOrder: string[];
  onMovePriority: (id: string, direction: 'up' | 'down') => void;
  onOpenAddPersonal: () => void;
  onEditPersonal: (item: PersonalItem) => void;
  onDeletePersonal: (id: string) => void;
  onEditCatalogTime: (event: ScheduleEvent) => void;
  onRevertOverride: (eventId: string) => void;
  onRemoveSavedEvent: (eventId: string) => void;
  personalItems: PersonalItem[];
}

export function TimelineView({
  catalog,
  selectedDay,
  onSelectDay,
  sortMode,
  onChangeSortMode,
  items,
  clashes,
  priorityOrder,
  onMovePriority,
  onOpenAddPersonal,
  onEditPersonal,
  onDeletePersonal,
  onEditCatalogTime,
  onRevertOverride,
  onRemoveSavedEvent,
  personalItems,
}: TimelineViewProps) {
  const clashCount = Object.keys(clashes).length;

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

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3">
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] p-1 gap-1">
            <button
              type="button"
              onClick={() => onChangeSortMode('time')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                sortMode === 'time'
                  ? 'bg-[var(--accent-mint)] text-[var(--bg-void)]'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              Timeline Order
            </button>
            <button
              type="button"
              onClick={() => onChangeSortMode('priority')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                sortMode === 'priority'
                  ? 'bg-[var(--accent-gold)] text-[var(--bg-void)]'
                  : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              Priority Sort
            </button>
          </div>

          {clashCount > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-[#3d2015] border border-[var(--accent-coral)] text-[#ffb094]">
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              {clashCount} overlapping
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAddPersonal}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)] transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Dining / Break</span>
        </button>
      </div>

      {sortMode === 'priority' && items.length > 1 && (
        <p className="text-xs text-[var(--text-muted)] px-1">
          Use the up/down arrows to rank your must-see picks when set times overlap.
        </p>
      )}

      {/* Timeline List */}
      {items.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center space-y-3">
          <p className="text-base font-bold text-white">Your timeline is empty</p>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Favorite bands or events from the Lineup tab, or add Specialty Dining and Breaks/Lunch here.
          </p>
          <button
            type="button"
            onClick={onOpenAddPersonal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-mint)] text-[var(--bg-void)]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Specialty Dining or Break</span>
          </button>
        </div>
      ) : (
        <ol className="space-y-3" role="list">
          {items.map((item, idx) => {
            const itemClashes = clashes[item.id] ?? [];
            const hasClash = itemClashes.length > 0;
            const priorityIdx = priorityOrder.indexOf(item.id);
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
                className={`rounded-2xl border p-4 transition-all ${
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
                                : 'bg-[#113d39] text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.kind === 'music' && <Music className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'non-music' && <Sparkles className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'dining' && <Utensils className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'break' && <Coffee className="w-3 h-3" aria-hidden="true" />}
                        {item.kind === 'dining'
                          ? 'Specialty Dining'
                          : item.kind === 'break'
                            ? 'Break / Lunch'
                            : item.kind}
                      </span>

                      {selectedDay === 'all' && dayObj && (
                        <span className="text-[11px] font-bold text-[var(--text-muted)]">
                          {dayObj.shortLabel}
                        </span>
                      )}

                      {sortMode === 'priority' && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black bg-[var(--accent-gold)] text-[var(--bg-void)]">
                          #{priorityIdx >= 0 ? priorityIdx + 1 : idx + 1} Priority
                        </span>
                      )}

                      {item.isEditedLocally && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#382d12] text-[var(--accent-gold)]">
                          Edited locally
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-extrabold text-white">{item.title}</h3>
                    {item.subtitle && (
                      <p className="text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[var(--accent-mint)]">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {formatTimeRange(item.startTime, item.endTime)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                        {item.venue}
                        {item.venueLocation ? ` (${item.venueLocation})` : ''}
                      </span>
                    </div>

                    {item.notes && (
                      <p className="text-xs italic text-[var(--text-muted)]">{item.notes}</p>
                    )}

                    {item.isEditedLocally && item.originalStartTime && item.originalEndTime && (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Original server time: {formatTimeRange(item.originalStartTime, item.originalEndTime)}
                      </p>
                    )}

                    {hasClash && (
                      <div className="mt-2 rounded-xl bg-[#3d2015] border border-[var(--accent-coral)]/70 px-3 py-2 text-xs text-[#ffd2c2] space-y-1">
                        {itemClashes.map((c) => (
                          <div key={c.withId} className="flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-coral)] shrink-0" aria-hidden="true" />
                            <span>
                              Overlaps <strong>{c.withTitle}</strong> by {c.overlapMinutes} min
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {sortMode === 'priority' && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onMovePriority(item.id, 'up')}
                          disabled={idx === 0}
                          aria-label={`Move ${item.title} higher in priority`}
                          className="p-1.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white disabled:opacity-35"
                        >
                          <ArrowUp className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMovePriority(item.id, 'down')}
                          disabled={idx === items.length - 1}
                          aria-label={`Move ${item.title} lower in priority`}
                          className="p-1.5 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white disabled:opacity-35"
                        >
                          <ArrowDown className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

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
