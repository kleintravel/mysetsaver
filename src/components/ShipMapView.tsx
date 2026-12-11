import { useEffect, useMemo, useState } from 'react';
import { Compass, ExternalLink, MapPin, Navigation, Utensils, Music, Info } from 'lucide-react';
import { formatTimeRange, toFestivalMinutes } from '../lib/time';
import {
  findVenueSpot,
  getElevatorTip,
  JOY_DECKS,
  JOY_SPOTS,
  parseCabinDeck,
  type ShipSpot,
} from '../lib/shipMap';
import type { FestivalCatalog } from '../types/schedule';

interface ShipMapViewProps {
  catalog: FestivalCatalog;
  cabinNumber: string;
  initialVenue?: string | null;
}

export function ShipMapView({ catalog, cabinNumber, initialVenue }: ShipMapViewProps) {
  const [selectedSpotId, setSelectedSpotId] = useState<string>(() => {
    if (initialVenue) {
      return findVenueSpot(initialVenue)?.id ?? 'pool-deck';
    }
    return 'pool-deck';
  });

  useEffect(() => {
    if (initialVenue) {
      const found = findVenueSpot(initialVenue);
      if (found) setSelectedSpotId(found.id);
    }
  }, [initialVenue]);

  const selectedSpot: ShipSpot = useMemo(
    () => JOY_SPOTS.find((s) => s.id === selectedSpotId) ?? JOY_SPOTS[0],
    [selectedSpotId],
  );

  const cabinDeck = useMemo(() => parseCabinDeck(cabinNumber), [cabinNumber]);
  const dayMap = useMemo(
    () => new Map(catalog.days.map((d) => [d.date, d.shortLabel])),
    [catalog.days],
  );

  const upcomingAtVenue = useMemo(() => {
    const q = selectedSpot.name.toLowerCase();
    const aliases = (selectedSpot.aliases ?? []).map((a) => a.toLowerCase());
    return catalog.events
      .filter((e) => {
        const v = e.venue.toLowerCase();
        return v === q || aliases.includes(v) || v.includes(q) || q.includes(v);
      })
      .sort((a, b) => {
        if (a.day !== b.day) return a.day.localeCompare(b.day);
        return toFestivalMinutes(a.startTime) - toFestivalMinutes(b.startTime);
      })
      .slice(0, 5);
  }, [catalog.events, selectedSpot]);

  return (
    <section aria-label="Norwegian Joy Ship Map" className="space-y-4">
      {/* Stylized Cross-Section Header */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-[var(--accent-mint)]" aria-hidden="true" />
              <span>Norwegian Joy — Festival Ship Map</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Tap any venue below to see deck, elevator bank &amp; schedule (100% offline).
            </p>
          </div>
          {cabinDeck && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-[#2c1934] border border-[var(--accent-pink)] text-[var(--accent-pink-hover)]">
              Your Cabin: Deck {cabinDeck}
            </span>
          )}
        </div>

        <svg
          viewBox="0 0 600 72"
          className="w-full h-auto"
          role="img"
          aria-label="Ship orientation diagram showing Forward bow on the left, Midship in the center, and Aft stern on the right"
        >
          <path
            d="M 18 46 Q 45 20 110 20 L 560 20 Q 582 20 582 38 L 570 54 L 38 54 Q 20 54 18 46 Z"
            fill="#0d332f"
            stroke="#54ca9f"
            strokeWidth="2.5"
          />
          <line x1="200" y1="22" x2="200" y2="52" stroke="#25645d" strokeDasharray="4 4" />
          <line x1="400" y1="22" x2="400" y2="52" stroke="#25645d" strokeDasharray="4 4" />
          <text x="108" y="41" textAnchor="middle" fill="#54ca9f" fontSize="13" fontWeight="800">
            BOW • FWD
          </text>
          <text x="300" y="41" textAnchor="middle" fill="#ddf4ec" fontSize="13" fontWeight="800">
            MIDSHIP
          </text>
          <text x="492" y="41" textAnchor="middle" fill="#ee60aa" fontSize="13" fontWeight="800">
            AFT • STERN
          </text>
        </svg>
      </div>

      {/* Selected Venue Detail Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#154b44] to-[var(--bg-card)] border border-[var(--accent-mint)]/60 p-4 space-y-2.5 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-white">{selectedSpot.name}</h3>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-[var(--bg-void)] text-[var(--accent-mint)]">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            Deck {selectedSpot.deck}, {selectedSpot.zone}
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">{selectedSpot.description}</p>

        <div className="rounded-xl bg-[var(--bg-void)]/60 border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--accent-gold)] flex items-center gap-2 font-semibold">
          <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{getElevatorTip(selectedSpot.zone, cabinDeck, selectedSpot.deck)}</span>
        </div>

        {upcomingAtVenue.length > 0 && (
          <div className="pt-1 space-y-1">
            <div className="text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Scheduled Here
            </div>
            <ul className="space-y-1 text-xs">
              {upcomingAtVenue.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--bg-page)]/80"
                >
                  <span className="font-bold text-white truncate">{ev.title}</span>
                  <span className="font-mono text-[11px] text-[var(--accent-mint)] shrink-0">
                    {dayMap.get(ev.day)} • {formatTimeRange(ev.startTime, ev.endTime)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Deck-by-Deck Interactive Grid */}
      <div className="space-y-3">
        {JOY_DECKS.map((d) => {
          const isCabinDeck = cabinDeck === d.deck;
          return (
            <div
              key={d.deck}
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                isCabinDeck
                  ? 'bg-[#173f3a] border-[var(--accent-pink)]/70'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-[var(--accent-mint)]">
                  {d.label}
                </span>
                {isCabinDeck && (
                  <span className="text-[11px] font-bold text-[var(--accent-pink-hover)]">
                    Your Cabin Deck
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['FWD', 'MID', 'AFT'] as const).map((zone) => {
                  const zoneSpots = d.spots.filter((s) => s.zone === zone);
                  return (
                    <div key={zone} className="space-y-1.5">
                      <div className="text-[10px] font-bold text-[var(--text-muted)] uppercase text-center">
                        {zone}
                      </div>
                      {zoneSpots.length === 0 ? (
                        <div className="h-8 rounded-lg border border-dashed border-[var(--border-subtle)]/40" />
                      ) : (
                        zoneSpots.map((spot) => {
                          const active = spot.id === selectedSpot.id;
                          return (
                            <button
                              key={spot.id}
                              type="button"
                              onClick={() => setSelectedSpotId(spot.id)}
                              className={`w-full text-left px-2 py-1.5 rounded-xl text-[11px] font-bold border transition-all flex items-center gap-1 ${
                                active
                                  ? 'bg-[var(--accent-pink)] border-[var(--accent-pink)] text-white shadow-md'
                                  : 'bg-[var(--bg-page)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white hover:border-[var(--accent-mint)]'
                              }`}
                            >
                              {spot.category === 'stage' && (
                                <Music className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              {spot.category === 'dining' && (
                                <Utensils className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              {spot.category === 'info' && (
                                <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              <span className="truncate">{spot.name}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* NCL App Note (Works Free on Ship Wi-Fi Without a Wi-Fi Package) */}
      <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 space-y-2.5 text-xs">
        <div>
          <div className="text-white font-extrabold">
            Full Stateroom Deck Plans: Use the NCL App
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            The official <strong>Norwegian Cruise Line</strong> app works for free once you connect to the ship&apos;s Wi-Fi — <strong>no paid Wi-Fi package required</strong>. Download it before sail away!
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://apps.apple.com/us/app/norwegian-cruise-line/id6444626058"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--accent-mint)] hover:text-white"
          >
            <span>NCL App (iPhone / iPad)</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <a
            href="https://play.google.com/store/apps/details?id=com.ncl.b2c"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[var(--bg-page)] border border-[var(--border-subtle)] text-[var(--accent-mint)] hover:text-white"
          >
            <span>NCL App (Android)</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
