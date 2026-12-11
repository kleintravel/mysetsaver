import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Mic, PenTool } from 'lucide-react';

interface AutographBandsPanelProps {
  eventId: string;
  notes?: string;
  selectedBands: string[];
  onToggleBand: (eventId: string, band: string) => void;
  defaultExpanded?: boolean;
  mode?: 'autograph' | 'comedy';
}

interface BandGroup {
  room: string;
  bands: string[];
}

function parseBandGroups(notes?: string, fallbackRoom = 'Signing'): BandGroup[] {
  if (!notes?.trim()) return [];
  const sections = notes.split('|').map((s) => s.trim()).filter(Boolean);
  return sections
    .map((sec) => {
      const colonIdx = sec.indexOf(':');
      if (colonIdx > 0) {
        const room = sec.slice(0, colonIdx).trim();
        const bands = sec
          .slice(colonIdx + 1)
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean);
        return { room, bands };
      }
      return {
        room: fallbackRoom,
        bands: sec
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean),
      };
    })
    .filter((g) => g.bands.length > 0);
}

export function AutographBandsPanel({
  eventId,
  notes,
  selectedBands,
  onToggleBand,
  defaultExpanded = false,
  mode = 'autograph',
}: AutographBandsPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isComedy = mode === 'comedy';

  const groups = useMemo(
    () => parseBandGroups(notes, isComedy ? 'Comedians' : 'Signing'),
    [notes, isComedy],
  );
  const totalBands = useMemo(
    () => groups.reduce((acc, g) => acc + g.bands.length, 0),
    [groups],
  );

  if (totalBands === 0) return null;

  return (
    <div className="pt-1.5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--accent-mint)] hover:border-[var(--accent-mint)] transition-colors"
        >
          {isComedy ? (
            <Mic className="w-3 h-3" aria-hidden="true" />
          ) : (
            <PenTool className="w-3 h-3" aria-hidden="true" />
          )}
          <span>{isComedy ? `${totalBands} comedians` : `${totalBands} bands signing`}</span>
          {expanded ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {selectedBands.length > 0 && (
          <span className="text-[11px] font-bold text-[var(--accent-pink-hover)]">
            {isComedy ? 'Watching' : 'Lining up for'}: {selectedBands.join(', ')}
          </span>
        )}
      </div>

      {expanded && (
        <div className="rounded-xl bg-[var(--bg-void)]/70 border border-[var(--border-subtle)] p-3 space-y-2.5">
          <p className="text-[11px] text-[var(--text-muted)]">
            {isComedy
              ? 'Tap the comedians you want to see (auto-saves this show to My Timeline):'
              : 'Tap the bands you want to get signed (auto-saves this session to My Timeline):'}
          </p>
          {groups.map((group) => (
            <div key={group.room} className="space-y-1.5">
              <div className="text-[10px] font-black uppercase tracking-wider text-[var(--accent-gold)]">
                {group.room}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {group.bands.map((band) => {
                  const picked = selectedBands.includes(band);
                  return (
                    <button
                      key={band}
                      type="button"
                      aria-pressed={picked}
                      onClick={() => onToggleBand(eventId, band)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        picked
                          ? 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white'
                          : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white hover:border-[var(--accent-mint)]'
                      }`}
                    >
                      {picked ? `✓ ${band}` : band}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
