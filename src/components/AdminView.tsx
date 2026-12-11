import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_GOOGLE_SHEET_ID,
  extractSpreadsheetId,
  fetchCatalogFromPublicSheet,
} from '../lib/sheetSync';
import {
  FestivalCatalogSchema,
  type DailyHourCategory,
  type DailyHourItem,
  type FestivalCatalog,
  type ScheduleEvent,
} from '../types/schedule';
import { useToast } from './ToastProvider';

interface AdminViewProps {
  catalog: FestivalCatalog;
  onUpdateCatalog: (next: FestivalCatalog) => void;
}

const HOUR_CATEGORIES: Array<{ value: DailyHourCategory; label: string }> = [
  { value: 'port', label: 'Port Times / Sailing' },
  { value: 'merch', label: 'Merch Store Hours' },
  { value: 'guest-services', label: 'Guest Services Hours' },
  { value: 'barbershop', label: 'Barbershop Hours' },
  { value: 'tattoo', label: 'Tattoo Hours' },
  { value: 'bill-w', label: 'Friends of Bill W.' },
  { value: 'penpals', label: 'PenPals Times' },
  { value: 'tcg', label: 'TCG Open Play Hours' },
  { value: 'other', label: 'Other Ship Hours' },
];

export function AdminView({ catalog, onUpdateCatalog }: AdminViewProps) {
  const { showToast } = useToast();
  const [passcode, setPasscode] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [localDraftMode, setLocalDraftMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [sheetInput, setSheetInput] = useState(() => {
    try {
      return localStorage.getItem('mysetsaver:admin:sheetId') || DEFAULT_GOOGLE_SHEET_ID;
    } catch {
      return DEFAULT_GOOGLE_SHEET_ID;
    }
  });
  const [tab, setTab] = useState<'music' | 'non-music' | 'hours' | 'venues'>('music');

  // Event form state
  const [evtTitle, setEvtTitle] = useState('');
  const [evtSubtitle, setEvtSubtitle] = useState('');
  const [evtDay, setEvtDay] = useState(catalog.days[0]?.date ?? '2026-01-22');
  const [evtStart, setEvtStart] = useState('18:00');
  const [evtEnd, setEvtEnd] = useState('19:00');
  const [evtVenue, setEvtVenue] = useState(catalog.venues[0] ?? 'Pool Deck Stage');
  const [evtLocation, setEvtLocation] = useState('');

  // Daily hour form state
  const [hrDay, setHrDay] = useState(catalog.days[0]?.date ?? '2026-01-22');
  const [hrCategory, setHrCategory] = useState<DailyHourCategory>('merch');
  const [hrTitle, setHrTitle] = useState('Merch Store Hours');
  const [hrStart, setHrStart] = useState('10:00');
  const [hrEnd, setHrEnd] = useState('22:00');
  const [hrLocation, setHrLocation] = useState('Deck 8 Atrium Gallery');
  const [hrNotes, setHrNotes] = useState('');

  // Venues / Dining form
  const [newVenue, setNewVenue] = useState('');
  const [newDining, setNewDining] = useState('');

  const handleVerifyPasscode = async (e: FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/schedule', {
        method: 'POST',
        headers: { 'X-Admin-Passcode': passcode },
      });
      if (res.ok) {
        setUnlocked(true);
        setLocalDraftMode(false);
        showToast('Admin unlocked (Cloudflare KV ready)', 'success');
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || 'Invalid passcode', 'error');
      }
    } catch {
      showToast('API unreachable — use Local Draft Mode to edit & export JSON', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePublishLive = async () => {
    setPublishing(true);
    try {
      const res = await fetch('/api/admin/schedule', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Passcode': passcode,
        },
        body: JSON.stringify(catalog),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        onUpdateCatalog({
          ...catalog,
          version: data.version ?? catalog.version + 1,
          updatedAt: data.updatedAt ?? new Date().toISOString(),
        });
        showToast('Published live to Cloudflare KV!', 'success');
      } else {
        showToast(data.error || 'Publish failed', 'error');
      }
    } catch {
      showToast('Could not reach Cloudflare API', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleSyncFromSheet = async () => {
    setSyncingSheet(true);
    try {
      localStorage.setItem('mysetsaver:admin:sheetId', sheetInput.trim());
    } catch {
      // Ignore storage quota errors
    }

    try {
      if (!localDraftMode) {
        const res = await fetch('/api/admin/sync-sheet', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Admin-Passcode': passcode,
          },
          body: JSON.stringify({ spreadsheetUrlOrId: sheetInput.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          catalog?: FestivalCatalog;
          error?: string;
        };
        if (res.ok && data.catalog) {
          onUpdateCatalog(data.catalog);
          showToast('Synced Google Sheet live to Cloudflare KV!', 'success');
          return;
        }
        showToast(data.error || 'Sheet sync failed', 'error');
        return;
      }

      const result = await fetchCatalogFromPublicSheet(sheetInput.trim(), catalog.version);
      if (result.ok) {
        onUpdateCatalog(result.catalog);
        showToast('Synced Google Sheet into local draft!', 'success');
      } else {
        showToast(result.error, 'error');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google Sheet sync failed', 'error');
    } finally {
      setSyncingSheet(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(catalog, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schedule.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded schedule.json', 'success');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('JSON file exceeds 1 MB limit', 'error');
      e.target.value = '';
      return;
    }
    try {
      const text = await file.text();
      const parsed = FestivalCatalogSchema.safeParse(JSON.parse(text));
      if (!parsed.success) {
        showToast('Invalid schedule.json format', 'error');
        return;
      }
      onUpdateCatalog(parsed.data);
      showToast('Imported schedule.json into draft', 'success');
    } catch {
      showToast('Failed to parse JSON file', 'error');
    }
  };

  const handleLockAdmin = () => {
    setUnlocked(false);
    setLocalDraftMode(false);
    setPasscode('');
    showToast('Admin locked', 'info');
  };

  const handleAddEvent = (e: FormEvent, kind: 'music' | 'non-music') => {
    e.preventDefault();
    if (!evtTitle.trim()) return;
    const nextEvent: ScheduleEvent = {
      id: `evt-${Date.now()}`,
      kind,
      title: evtTitle.trim(),
      subtitle: evtSubtitle.trim() || undefined,
      day: evtDay,
      startTime: evtStart,
      endTime: evtEnd,
      venue: evtVenue,
      venueLocation: evtLocation.trim() || undefined,
    };
    onUpdateCatalog({
      ...catalog,
      events: [...catalog.events, nextEvent],
    });
    setEvtTitle('');
    setEvtSubtitle('');
    setEvtLocation('');
    showToast(`Added ${kind === 'music' ? 'band set' : 'non-music event'}`, 'success');
  };

  const handleDeleteEvent = (id: string) => {
    onUpdateCatalog({
      ...catalog,
      events: catalog.events.filter((ev) => ev.id !== id),
    });
  };

  const handleAddHour = (e: FormEvent) => {
    e.preventDefault();
    if (!hrTitle.trim() || !hrLocation.trim()) return;
    const nextHour: DailyHourItem = {
      id: `hr-${Date.now()}`,
      day: hrDay,
      category: hrCategory,
      title: hrTitle.trim(),
      startTime: hrStart,
      endTime: hrEnd,
      location: hrLocation.trim(),
      notes: hrNotes.trim() || undefined,
    };
    onUpdateCatalog({
      ...catalog,
      dailyHours: [...catalog.dailyHours, nextHour],
    });
    setHrNotes('');
    showToast('Added daily ship hour item', 'success');
  };

  const handleDeleteHour = (id: string) => {
    onUpdateCatalog({
      ...catalog,
      dailyHours: catalog.dailyHours.filter((h) => h.id !== id),
    });
  };

  if (!unlocked) {
    return (
      <section aria-label="Admin login" className="max-w-md mx-auto py-8">
        <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-6 space-y-5">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-[var(--bg-page)] text-[var(--accent-pink)]">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-black text-white">Festival Admin</h1>
              <p className="text-xs text-[var(--text-muted)]">
                Manage bands, adhoc events, daily ship hours &amp; dining venues
              </p>
            </div>
          </div>

          <form onSubmit={handleVerifyPasscode} className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="admin-pass" className="block text-xs font-bold text-[var(--text-secondary)]">
                Admin Passcode
              </label>
              <input
                id="admin-pass"
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter Cloudflare ADMIN_PASSCODE"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)] disabled:opacity-50"
            >
              {authLoading ? 'Verifying…' : 'Unlock Live Admin'}
            </button>
          </form>

          <div className="pt-3 border-t border-[var(--border-subtle)] text-center space-y-2">
            <p className="text-[11px] text-[var(--text-muted)]">
              Running locally without Cloudflare KV? You can still edit and export <code>schedule.json</code>.
            </p>
            <button
              type="button"
              onClick={() => {
                setLocalDraftMode(true);
                setUnlocked(true);
              }}
              className="text-xs font-bold text-[var(--accent-mint)] hover:underline"
            >
              Open Local Draft Mode
            </button>
          </div>
        </div>
      </section>
    );
  }

  const activeKind = tab === 'non-music' ? 'non-music' : 'music';
  const filteredEvents = catalog.events.filter((e) => e.kind === activeKind);

  return (
    <section aria-label="Admin schedule builder" className="space-y-5">
      {/* Top Action Bar */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-black text-white">Admin Schedule Builder</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Version {catalog.version} • {catalog.events.length} events • {catalog.dailyHours.length} daily hours
            {localDraftMode && ' (Local Draft Mode)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white cursor-pointer">
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="sr-only" />
          </label>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          {!localDraftMode && (
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublishLive}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{publishing ? 'Publishing…' : 'Publish Live (KV)'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleLockAdmin}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* Google Sheet Sync Bar */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" />
            <h2 className="text-sm font-extrabold text-white">Google Sheet Bulk Sync</h2>
          </div>
          {extractSpreadsheetId(sheetInput) && (
            <a
              href={`https://docs.google.com/spreadsheets/d/${extractSpreadsheetId(sheetInput)}/edit`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-mint)] hover:underline"
            >
              <span>Open Google Sheet</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={sheetInput}
            onChange={(e) => setSheetInput(e.target.value)}
            placeholder="Paste Google Sheet URL or Spreadsheet ID…"
            aria-label="Google Sheet URL or ID"
            className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs text-white font-mono"
          />
          <button
            type="button"
            disabled={syncingSheet}
            onClick={handleSyncFromSheet}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-mint)] text-[var(--bg-void)] hover:opacity-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncingSheet ? 'Syncing…' : 'Sync from Sheet'}</span>
          </button>
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">
          Set your Google Sheet sharing to <strong>Anyone with the link → Viewer</strong>, then click Sync from Sheet to pull all 5 tabs (<code>FestivalInfo</code>, <code>Days</code>, <code>Events</code>, <code>DailyHours</code>, <code>VenuesAndDining</code>).
        </p>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['music', 'Music Sets'],
            ['non-music', 'Non-Music Events'],
            ['hours', 'Daily Ship Hours'],
            ['venues', 'Venues & Dining'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-colors ${
              tab === key
                ? 'bg-[var(--accent-mint)] border-[var(--accent-mint)] text-[var(--bg-void)]'
                : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Music & Non-Music Event Editor */}
      {(tab === 'music' || tab === 'non-music') && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => handleAddEvent(e, activeKind)}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-3"
          >
            <h2 className="text-sm font-extrabold text-[var(--accent-mint)]">
              Add {activeKind === 'music' ? 'Band / Music Set' : 'Adhoc Non-Music Event'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={evtTitle}
                onChange={(e) => setEvtTitle(e.target.value)}
                placeholder={activeKind === 'music' ? 'Band / Artist Name' : 'Event Name (e.g. Emo Karaoke)'}
                aria-label="Title"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
              <input
                type="text"
                value={evtSubtitle}
                onChange={(e) => setEvtSubtitle(e.target.value)}
                placeholder="Subtitle / Set note (optional)"
                aria-label="Subtitle"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
              <select
                value={evtDay}
                onChange={(e) => setEvtDay(e.target.value)}
                aria-label="Day"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              >
                {catalog.days.map((d) => (
                  <option key={d.id} value={d.date}>
                    {d.label}
                  </option>
                ))}
              </select>
              <select
                value={evtVenue}
                onChange={(e) => setEvtVenue(e.target.value)}
                aria-label="Venue"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              >
                {catalog.venues.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  required
                  value={evtStart}
                  onChange={(e) => setEvtStart(e.target.value)}
                  aria-label="Start time"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
                />
                <input
                  type="time"
                  required
                  value={evtEnd}
                  onChange={(e) => setEvtEnd(e.target.value)}
                  aria-label="End time"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
                />
              </div>
              <input
                type="text"
                value={evtLocation}
                onChange={(e) => setEvtLocation(e.target.value)}
                placeholder="Deck / Location (e.g. Deck 16 Mid)"
                aria-label="Deck or location"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add {activeKind === 'music' ? 'Band Set' : 'Event'}</span>
            </button>
          </form>

          <ul className="space-y-2" role="list">
            {filteredEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 text-xs"
              >
                <div>
                  <div className="font-extrabold text-white text-sm">{ev.title}</div>
                  <div className="text-[var(--text-secondary)]">
                    {ev.day} • {ev.startTime}–{ev.endTime} • {ev.venue}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteEvent(ev.id)}
                  aria-label={`Delete ${ev.title}`}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-coral)] hover:bg-[var(--bg-page)]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Daily Ship Hours Editor */}
      {tab === 'hours' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddHour}
            className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-3"
          >
            <h2 className="text-sm font-extrabold text-[var(--accent-mint)]">
              Create Daily Ship Hours Item
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={hrDay}
                onChange={(e) => setHrDay(e.target.value)}
                aria-label="Day"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              >
                {catalog.days.map((d) => (
                  <option key={d.id} value={d.date}>
                    {d.label}
                  </option>
                ))}
              </select>
              <select
                value={hrCategory}
                onChange={(e) => {
                  const cat = e.target.value as DailyHourCategory;
                  setHrCategory(cat);
                  const found = HOUR_CATEGORIES.find((c) => c.value === cat);
                  if (found) setHrTitle(found.label);
                }}
                aria-label="Category"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              >
                {HOUR_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={hrTitle}
                onChange={(e) => setHrTitle(e.target.value)}
                placeholder="Display Title"
                aria-label="Title"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
              <input
                type="text"
                required
                value={hrLocation}
                onChange={(e) => setHrLocation(e.target.value)}
                placeholder="Ship Location / Deck"
                aria-label="Location"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  required
                  value={hrStart}
                  onChange={(e) => setHrStart(e.target.value)}
                  aria-label="Start time"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
                />
                <input
                  type="time"
                  required
                  value={hrEnd}
                  onChange={(e) => setHrEnd(e.target.value)}
                  aria-label="End time"
                  className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
                />
              </div>
              <input
                type="text"
                value={hrNotes}
                onChange={(e) => setHrNotes(e.target.value)}
                placeholder="Notes (optional)"
                aria-label="Notes"
                className="px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white hover:bg-[var(--accent-pink-hover)]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Daily Hours</span>
            </button>
          </form>

          <ul className="space-y-2" role="list">
            {catalog.dailyHours.map((h) => (
              <li
                key={h.id}
                className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-4 py-3 text-xs"
              >
                <div>
                  <div className="font-extrabold text-white text-sm">{h.title}</div>
                  <div className="text-[var(--text-secondary)]">
                    {h.day} • {h.startTime}–{h.endTime} • {h.location}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteHour(h.id)}
                  aria-label={`Delete ${h.title}`}
                  className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-coral)] hover:bg-[var(--bg-page)]"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Venues & Specialty Dining Manager */}
      {tab === 'venues' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[var(--accent-mint)]">Ship Venues</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newVenue}
                onChange={(e) => setNewVenue(e.target.value)}
                placeholder="Add venue name…"
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newVenue.trim()) return;
                  onUpdateCatalog({
                    ...catalog,
                    venues: [...new Set([...catalog.venues, newVenue.trim()])],
                  });
                  setNewVenue('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white"
              >
                Add
              </button>
            </div>
            <ul className="space-y-1.5 text-xs">
              {catalog.venues.map((v) => (
                <li key={v} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-page)]">
                  <span>{v}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCatalog({
                        ...catalog,
                        venues: catalog.venues.filter((x) => x !== v),
                      })
                    }
                    className="text-[var(--text-muted)] hover:text-[var(--accent-coral)]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-3">
            <h2 className="text-sm font-extrabold text-[var(--accent-gold)]">
              Specialty Dining Options
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newDining}
                onChange={(e) => setNewDining(e.target.value)}
                placeholder="Add restaurant name…"
                className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newDining.trim()) return;
                  onUpdateCatalog({
                    ...catalog,
                    specialtyDiningOptions: [
                      ...new Set([...catalog.specialtyDiningOptions, newDining.trim()]),
                    ],
                  });
                  setNewDining('');
                }}
                className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[var(--accent-pink)] text-white"
              >
                Add
              </button>
            </div>
            <ul className="space-y-1.5 text-xs">
              {catalog.specialtyDiningOptions.map((d) => (
                <li key={d} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--bg-page)]">
                  <span>{d}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCatalog({
                        ...catalog,
                        specialtyDiningOptions: catalog.specialtyDiningOptions.filter((x) => x !== d),
                      })
                    }
                    className="text-[var(--text-muted)] hover:text-[var(--accent-coral)]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
