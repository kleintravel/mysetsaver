import { useEffect, useState, type FormEvent } from 'react';
import { RotateCcw } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { formatTimeRange } from '../lib/time';
import type { FestivalDay, ScheduleEvent, TimeOverride } from '../types/schedule';

interface EditTimeModalProps {
  open: boolean;
  onClose: () => void;
  event: ScheduleEvent | null;
  days: FestivalDay[];
  venues: string[];
  existingOverride?: TimeOverride;
  onSaveOverride: (eventId: string, override: TimeOverride) => void;
  onRevertOverride: (eventId: string) => void;
}

export function EditTimeModal({
  open,
  onClose,
  event,
  days,
  venues,
  existingOverride,
  onSaveOverride,
  onRevertOverride,
}: EditTimeModalProps) {
  const [day, setDay] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [venue, setVenue] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open || !event) return;
    setDay(existingOverride?.day ?? event.day);
    setStartTime(existingOverride?.startTime ?? event.startTime);
    setEndTime(existingOverride?.endTime ?? event.endTime);
    setVenue(existingOverride?.venue ?? event.venue);
    setNote(existingOverride?.note ?? '');
  }, [open, event, existingOverride]);

  if (!event) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSaveOverride(event.id, {
      day,
      startTime,
      endTime,
      venue: venue.trim() || event.venue,
      note: note.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const handleRevert = () => {
    onRevertOverride(event.id);
    onClose();
  };

  return (
    <ModalDialog open={open} onClose={onClose} title={`Edit Local Time: ${event.title}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-secondary)] space-y-1">
          <div className="font-bold text-[var(--accent-mint)]">Original Official Schedule</div>
          <div>
            {event.day} • {formatTimeRange(event.startTime, event.endTime)} • {event.venue}
          </div>
          <div className="text-[11px] text-[var(--text-muted)]">
            Changes here only save on your phone and will never alter the official lineup.
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="override-day" className="block text-xs font-bold text-[var(--text-secondary)]">
            Day
          </label>
          <select
            id="override-day"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
          >
            {days.map((d) => (
              <option key={d.id} value={d.date}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="override-start" className="block text-xs font-bold text-[var(--text-secondary)]">
              New Start Time
            </label>
            <input
              id="override-start"
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="override-end" className="block text-xs font-bold text-[var(--text-secondary)]">
              New End Time
            </label>
            <input
              id="override-end"
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="override-venue" className="block text-xs font-bold text-[var(--text-secondary)]">
            Venue
          </label>
          <select
            id="override-venue"
            value={venues.includes(venue) ? venue : event.venue}
            onChange={(e) => setVenue(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
          >
            {venues.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="override-note" className="block text-xs font-bold text-[var(--text-secondary)]">
            Personal Note (optional)
          </label>
          <input
            id="override-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Delayed 30 min due to weather"
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          {existingOverride ? (
            <button
              type="button"
              onClick={handleRevert}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#382d12] border border-[var(--accent-gold)]/60 text-[var(--accent-gold)] hover:bg-[#4b3c18]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Revert to Original</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
            >
              Save Local Time
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
