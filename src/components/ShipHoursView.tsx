import {
  Anchor,
  Clock,
  Gamepad2,
  HeartHandshake,
  HelpCircle,
  Mail,
  MapPin,
  Palette,
  Scissors,
  ShoppingBag,
} from 'lucide-react';
import { formatTimeRange, toFestivalMinutes } from '../lib/time';
import type { DailyHourCategory, FestivalCatalog } from '../types/schedule';

interface ShipHoursViewProps {
  catalog: FestivalCatalog;
  selectedDay: string;
  onSelectDay: (day: string) => void;
}

const CATEGORY_META: Record<
  DailyHourCategory,
  { label: string; badgeClass: string; Icon: typeof Anchor }
> = {
  port: { label: 'Port & Sailing', badgeClass: 'bg-[#103846] text-[#7ae7ff]', Icon: Anchor },
  merch: { label: 'Merch Store', badgeClass: 'bg-[#2c1934] text-[var(--accent-pink-hover)]', Icon: ShoppingBag },
  'guest-services': { label: 'Guest Services', badgeClass: 'bg-[#0e3f35] text-[var(--accent-mint)]', Icon: HelpCircle },
  barbershop: { label: 'Barbershop', badgeClass: 'bg-[#382d12] text-[var(--accent-gold)]', Icon: Scissors },
  tattoo: { label: 'Tattoo', badgeClass: 'bg-[#3d2015] text-[#ffb094]', Icon: Palette },
  'bill-w': { label: 'Friends of Bill W.', badgeClass: 'bg-[#1a2f47] text-[#9ec5fe]', Icon: HeartHandshake },
  penpals: { label: 'PenPals', badgeClass: 'bg-[#2f1b38] text-[#f3a6ff]', Icon: Mail },
  tcg: { label: 'TCG Open Play', badgeClass: 'bg-[#153e2f] text-[#8ef0c0]', Icon: Gamepad2 },
  other: { label: 'Ship Info', badgeClass: 'bg-[var(--bg-page)] text-[var(--text-secondary)]', Icon: HelpCircle },
};

export function ShipHoursView({
  catalog,
  selectedDay,
  onSelectDay,
}: ShipHoursViewProps) {
  const dayHours = catalog.dailyHours
    .filter((h) => h.day === selectedDay)
    .sort((a, b) => toFestivalMinutes(a.startTime) - toFestivalMinutes(b.startTime));

  return (
    <section aria-label="Daily ship hours and port times" className="space-y-4">
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Select day for ship hours">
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

      {dayHours.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-secondary)]">
          No daily ship hours posted for this day yet.
        </div>
      ) : (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="list">
          {dayHours.map((item) => {
            const meta = CATEGORY_META[item.category] ?? CATEGORY_META.other;
            const Icon = meta.Icon;
            return (
              <li
                key={item.id}
                className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-2"
              >
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${meta.badgeClass}`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {meta.label}
                </span>

                <h3 className="text-base font-extrabold text-white">{item.title}</h3>

                <div className="space-y-1 text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center gap-1.5 font-mono font-bold text-[var(--accent-mint)]">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{formatTimeRange(item.startTime, item.endTime)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>{item.location}</span>
                  </div>
                </div>

                {item.notes && (
                  <p className="text-xs italic text-[var(--text-muted)]">{item.notes}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
