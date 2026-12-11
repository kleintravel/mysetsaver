import { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, MapPin, X } from 'lucide-react';
import { formatTime12h, getNowAndNextStatus } from '../lib/time';
import type { TimelineEntry } from '../types/schedule';

interface ReminderAlertProps {
  items: TimelineEntry[];
  priorityOrder: string[];
  reminderMinutes: number;
  shipTimeOffsetHours: number;
  onExportCalendar: () => void;
}

export function ReminderAlert({
  items,
  priorityOrder,
  reminderMinutes,
  shipTimeOffsetHours,
  onExportCalendar,
}: ReminderAlertProps) {
  const [now, setNow] = useState(() => new Date());
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported',
  );

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  const status = useMemo(
    () => getNowAndNextStatus(items, priorityOrder, now, shipTimeOffsetHours),
    [items, priorityOrder, now, shipTimeOffsetHours],
  );

  const upcomingSoon = status.nextItems.filter(
    (n) =>
      n.isSameDay &&
      n.minutesUntil > 0 &&
      n.minutesUntil <= reminderMinutes &&
      !dismissedIds.includes(`${n.item.id}:${n.item.day}:${n.item.startTime}`),
  );

  const primarySoon = upcomingSoon[0];

  useEffect(() => {
    if (!primarySoon || notifPermission !== 'granted') return;
    const key = `notified:${primarySoon.item.id}:${primarySoon.item.day}:${primarySoon.item.startTime}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    try {
      new Notification(`${primarySoon.item.title} in ${primarySoon.minutesUntil} min`, {
        body: `Head to ${primarySoon.item.venue}${primarySoon.item.venueLocation ? ` (${primarySoon.item.venueLocation})` : ''}`,
        icon: '/icon.svg',
      });
    } catch {
      // Ignore if browser restricts Notification constructor
    }
  }, [primarySoon, notifPermission]);

  const handleRequestNotifications = async () => {
    if (!('Notification' in window)) return;
    try {
      const perm = await Notification.requestPermission();
      setNotifPermission(perm);
    } catch {
      // Ignore
    }
  };

  if (!primarySoon) return null;

  const dismissKey = `${primarySoon.item.id}:${primarySoon.item.day}:${primarySoon.item.startTime}`;

  return (
    <div
      role="alert"
      className="mb-4 rounded-2xl border-2 border-[var(--accent-gold)] bg-[#352a10] px-4 py-3.5 shadow-xl flex items-start justify-between gap-3"
    >
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[var(--accent-gold)]">
          <BellRing className="w-4 h-4 animate-bounce" aria-hidden="true" />
          <span>Starting in {primarySoon.minutesUntil} min • {formatTime12h(primarySoon.item.startTime)}</span>
        </div>
        <div className="text-base font-black text-white">{primarySoon.item.title}</div>
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <MapPin className="w-3.5 h-3.5 text-[var(--accent-mint)]" aria-hidden="true" />
          <span>
            {primarySoon.item.venue}
            {primarySoon.item.venueLocation ? ` (${primarySoon.item.venueLocation})` : ''}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[var(--accent-gold)] text-[var(--bg-void)]"
            >
              <Bell className="w-3 h-3" aria-hidden="true" />
              <span>Enable Browser Alerts</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCalendar}
            className="text-[11px] font-bold text-[var(--accent-mint)] hover:underline"
          >
            Export .ics for lock-screen Airplane Mode alerts
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDismissedIds((prev) => [...prev, dismissKey])}
        aria-label="Dismiss reminder"
        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-white hover:bg-black/20 shrink-0"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
