import { useEffect, useState, type FormEvent } from 'react';
import { ModalDialog } from './ModalDialog';
import type { FestivalDay, PersonalItem } from '../types/schedule';

interface PersonalItemModalProps {
  open: boolean;
  onClose: () => void;
  days: FestivalDay[];
  specialtyDiningOptions: string[];
  defaultDay: string;
  editingItem: PersonalItem | null;
  onSave: (item: PersonalItem) => void;
}

const BREAK_PRESETS = [
  'Lunch Break',
  'Dinner Break',
  'Cabin Rest / Nap',
  'Coffee & Snack',
  'Pool / Hot Tub Break',
  'Custom Break',
];

export function PersonalItemModal({
  open,
  onClose,
  days,
  specialtyDiningOptions,
  defaultDay,
  editingItem,
  onSave,
}: PersonalItemModalProps) {
  const [kind, setKind] = useState<'dining' | 'break' | 'custom'>('dining');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [day, setDay] = useState(defaultDay);
  const [startTime, setStartTime] = useState('18:30');
  const [endTime, setEndTime] = useState('20:00');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const cruiseDays = days.filter((d) => !/disembark/i.test(d.label));
  const selectableDays = cruiseDays.length > 0 ? cruiseDays : days;

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setKind(editingItem.kind);
      if (editingItem.kind === 'custom') {
        setSelectedPreset('__custom__');
        setCustomTitle(editingItem.title);
      } else {
        const list = editingItem.kind === 'dining' ? specialtyDiningOptions : BREAK_PRESETS;
        if (list.includes(editingItem.title)) {
          setSelectedPreset(editingItem.title);
          setCustomTitle('');
        } else {
          setSelectedPreset('__custom__');
          setCustomTitle(editingItem.title);
        }
      }
      setDay(editingItem.day);
      setStartTime(editingItem.startTime);
      setEndTime(editingItem.endTime);
      setLocation(editingItem.location ?? '');
      setNotes(editingItem.notes ?? '');
    } else {
      setKind('dining');
      setSelectedPreset(specialtyDiningOptions[0] ?? '__custom__');
      setCustomTitle('');
      setDay(
        selectableDays.some((d) => d.date === defaultDay)
          ? defaultDay
          : selectableDays[0]?.date ?? '2027-01-22',
      );
      setStartTime('18:30');
      setEndTime('20:00');
      setLocation('');
      setNotes('');
    }
  }, [open, editingItem, days, specialtyDiningOptions, defaultDay]);

  const handleKindChange = (nextKind: 'dining' | 'break' | 'custom') => {
    setKind(nextKind);
    if (nextKind === 'dining') {
      setSelectedPreset(specialtyDiningOptions[0] ?? '__custom__');
      setStartTime('18:30');
      setEndTime('20:00');
      setCustomTitle('');
    } else if (nextKind === 'break') {
      setSelectedPreset(BREAK_PRESETS[0]);
      setStartTime('12:30');
      setEndTime('13:30');
      setCustomTitle('');
    } else {
      setSelectedPreset('__custom__');
      setStartTime('16:00');
      setEndTime('17:00');
      setCustomTitle('');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const finalTitle =
      kind === 'custom' || selectedPreset === '__custom__'
        ? customTitle.trim()
        : selectedPreset.trim();
    if (!finalTitle) return;

    const defaultLoc =
      kind === 'dining'
        ? 'Specialty Restaurant'
        : kind === 'break'
          ? 'Shipwide'
          : 'Meetup Location';

    onSave({
      id: editingItem?.id ?? `personal-${Date.now()}`,
      kind,
      title: finalTitle,
      day,
      startTime,
      endTime,
      location: location.trim() || defaultLoc,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const presets = kind === 'dining' ? specialtyDiningOptions : BREAK_PRESETS;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingItem ? 'Edit Timeline Item' : 'Add Dining, Break, or Custom Event'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-void)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => handleKindChange('dining')}
            className={`py-2 px-1 rounded-lg text-xs font-extrabold transition-colors ${
              kind === 'dining'
                ? 'bg-[var(--accent-gold)] text-[var(--bg-void)]'
                : 'text-[var(--text-secondary)] hover:text-white'
            }`}
          >
            Specialty Dining
          </button>
          <button
            type="button"
            onClick={() => handleKindChange('break')}
            className={`py-2 px-1 rounded-lg text-xs font-extrabold transition-colors ${
              kind === 'break'
                ? 'bg-[var(--accent-mint)] text-[var(--bg-void)]'
                : 'text-[var(--text-secondary)] hover:text-white'
            }`}
          >
            Break / Lunch
          </button>
          <button
            type="button"
            onClick={() => handleKindChange('custom')}
            className={`py-2 px-1 rounded-lg text-xs font-extrabold transition-colors ${
              kind === 'custom'
                ? 'bg-[var(--accent-pink)] text-white'
                : 'text-[var(--text-secondary)] hover:text-white'
            }`}
          >
            Custom Event
          </button>
        </div>

        {kind !== 'custom' && (
          <div className="space-y-1.5">
            <label htmlFor="personal-preset" className="block text-xs font-bold text-[var(--text-secondary)]">
              {kind === 'dining' ? 'Restaurant' : 'Break Type'}
            </label>
            <select
              id="personal-preset"
              value={selectedPreset}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            >
              {presets.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
              <option value="__custom__">Custom Name…</option>
            </select>
          </div>
        )}

        {(kind === 'custom' || selectedPreset === '__custom__') && (
          <div className="space-y-1.5">
            <label htmlFor="personal-custom-title" className="block text-xs font-bold text-[var(--text-secondary)]">
              {kind === 'custom' ? 'Event Name' : 'Custom Name'}
            </label>
            <input
              id="personal-custom-title"
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={
                kind === 'custom'
                  ? 'e.g. Emo Group Photo Meetup, Bracelet Swap'
                  : kind === 'dining'
                    ? 'e.g. Teppanyaki Group Dinner'
                    : 'e.g. Quick Nap'
              }
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
        )}

        {kind === 'custom' && (
          <div className="space-y-1.5">
            <label htmlFor="personal-location" className="block text-xs font-bold text-[var(--text-secondary)]">
              Location / Deck
            </label>
            <input
              id="personal-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Pool Deck Gazebo, Deck 16 MID"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="personal-day" className="block text-xs font-bold text-[var(--text-secondary)]">
            Day
          </label>
          <select
            id="personal-day"
            value={day}
            onChange={(e) => setDay(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
          >
            {selectableDays.map((d) => (
              <option key={d.id} value={d.date}>
                {d.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="personal-start" className="block text-xs font-bold text-[var(--text-secondary)]">
              Start Time
            </label>
            <input
              id="personal-start"
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="personal-end" className="block text-xs font-bold text-[var(--text-secondary)]">
              End Time
            </label>
            <input
              id="personal-end"
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="personal-notes" className="block text-xs font-bold text-[var(--text-secondary)]">
            Notes (optional)
          </label>
          <input
            id="personal-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              kind === 'custom'
                ? 'e.g. Hosted by Facebook group, wear black!'
                : 'e.g. Reservation under Smith, Deck 8'
            }
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-sm text-white"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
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
            {editingItem ? 'Save Changes' : 'Add to Timeline'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
