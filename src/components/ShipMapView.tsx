import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Coffee,
  Compass,
  ExternalLink,
  Info,
  MapPin,
  Music,
  Navigation,
  Utensils,
  Wine,
} from 'lucide-react';
import { formatTimeRange, toFestivalMinutes } from '../lib/time';
import {
  findVenueSpot,
  getShipDirections,
  JOY_DECKS,
  JOY_SPOTS,
  parseCabinDeck,
  type ShipOrigin,
  type ShipSpot,
  type ShipZone,
} from '../lib/shipMap';
import type { FestivalCatalog } from '../types/schedule';

interface ShipMapViewProps {
  catalog: FestivalCatalog;
  cabinNumber: string;
  initialVenue?: string | null;
  stepFreeRouting?: boolean;
  reduceMotion?: boolean;
}

const DECK_NUMBERS = [19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5];

export function ShipMapView({
  catalog,
  cabinNumber,
  initialVenue,
  stepFreeRouting = false,
  reduceMotion = false,
}: ShipMapViewProps) {
  const cabinDeck = useMemo(() => parseCabinDeck(cabinNumber), [cabinNumber]);
  const detailRef = useRef<HTMLDivElement>(null);
  const decksRef = useRef<HTMLDivElement>(null);

  const [selectedSpotId, setSelectedSpotId] = useState<string>(() => {
    if (initialVenue) {
      return findVenueSpot(initialVenue)?.id ?? 'pool-deck';
    }
    return 'pool-deck';
  });

  const [originMode, setOriginMode] = useState<string>(() =>
    cabinDeck ? '__cabin__' : '__custom__',
  );
  const [customDeck, setCustomDeck] = useState<number>(cabinDeck ?? 6);
  const [customZone, setCustomZone] = useState<ShipZone>('MID');
  const [justUpdated, setJustUpdated] = useState(false);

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

  const origin: ShipOrigin | null = useMemo(() => {
    if (originMode === '__cabin__' && cabinDeck) {
      return { deck: cabinDeck, label: `Your Cabin (Deck ${cabinDeck})` };
    }
    if (originMode === '__custom__') {
      return { deck: customDeck, zone: customZone, label: `Deck ${customDeck}, ${customZone}` };
    }
    const venueSpot = JOY_SPOTS.find((s) => s.id === originMode);
    if (venueSpot) {
      return { deck: venueSpot.deck, zone: venueSpot.zone, label: venueSpot.name };
    }
    return null;
  }, [originMode, cabinDeck, customDeck, customZone]);

  const directions = useMemo(
    () => getShipDirections(origin, selectedSpot, stepFreeRouting),
    [origin, selectedSpot, stepFreeRouting],
  );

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

  const handleSelectSpot = (spotId: string) => {
    setSelectedSpotId(spotId);
    setJustUpdated(true);
    setTimeout(() => setJustUpdated(false), 1600);
    detailRef.current?.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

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
              Set where you are now, then tap any venue below for directions (100% offline).
            </p>
          </div>
          {cabinDeck && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-[#2c1934] border border-[var(--accent-pink)] text-[var(--accent-pink-hover)]">
              Your Cabin: Deck {cabinDeck}
            </span>
          )}
          {stepFreeRouting && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-[#0e3f35] border border-[var(--accent-mint)] text-[var(--accent-mint)]">
              Step-Free / Elevator Route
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

      {/* Where Am I Now + Directions Card */}
      <div
        ref={detailRef}
        className={`scroll-mt-20 rounded-2xl bg-gradient-to-br from-[#154b44] to-[var(--bg-card)] border p-4 space-y-3 shadow-lg transition-all ${
          justUpdated
            ? 'border-[var(--accent-pink)] ring-2 ring-[var(--accent-pink)]/60'
            : 'border-[var(--accent-mint)]/60'
        }`}
      >
        {/* Origin Picker */}
        <div className="rounded-xl bg-[var(--bg-void)]/70 border border-[var(--border-subtle)] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="ship-origin" className="text-[11px] font-black uppercase tracking-wider text-[var(--accent-mint)]">
              Where are you right now?
            </label>
            <button
              type="button"
              onClick={() =>
                decksRef.current?.scrollIntoView({
                  behavior: reduceMotion ? 'auto' : 'smooth',
                  block: 'start',
                })
              }
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-secondary)] hover:text-white"
            >
              <span>Browse Decks</span>
              <ArrowDown className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>

          <select
            id="ship-origin"
            value={originMode}
            onChange={(e) => setOriginMode(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-bold text-white"
          >
            {cabinDeck && <option value="__cabin__">My Cabin (Deck {cabinDeck})</option>}
            <option value="__custom__">Custom Deck &amp; Location (FWD / MID / AFT)</option>
            <optgroup label="Current Venue">
              {JOY_SPOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Deck {s.deck}, {s.zone})
                </option>
              ))}
            </optgroup>
          </select>

          {originMode === '__custom__' && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <select
                aria-label="Current deck"
                value={customDeck}
                onChange={(e) => setCustomDeck(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs text-white"
              >
                {DECK_NUMBERS.map((d) => (
                  <option key={d} value={d}>
                    Deck {d}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-[var(--bg-card)] p-0.5 border border-[var(--border-subtle)]">
                {(['FWD', 'MID', 'AFT'] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setCustomZone(z)}
                    className={`py-1 rounded-md text-[11px] font-extrabold transition-colors ${
                      customZone === z
                        ? 'bg-[var(--accent-mint)] text-[var(--bg-void)]'
                        : 'text-[var(--text-secondary)] hover:text-white'
                    }`}
                  >
                    {z}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Destination & Route */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-black text-white">{selectedSpot.name}</h3>
            {justUpdated && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[var(--accent-pink)] text-white">
                Updated
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-[var(--bg-void)] text-[var(--accent-mint)]">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            Deck {selectedSpot.deck}, {selectedSpot.zone}
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">{selectedSpot.description}</p>

        <div className="rounded-xl bg-[var(--bg-void)]/65 border border-[var(--border-subtle)] p-3 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--accent-gold)]">
            <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{directions.headline}</span>
          </div>
          <ul className="space-y-1 text-xs text-[var(--text-secondary)] pl-5 list-disc">
            {directions.steps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ul>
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

      {/* Bar & Lounge Charter Disclaimer */}
      <div className="rounded-2xl bg-[var(--bg-card)]/70 border border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--text-secondary)] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong className="text-white">Bar &amp; Lounge Hours Note:</strong> Because this is a full-ship music charter, standard bar, lounge, and Starbucks hours may vary or close temporarily for stage setups, soundchecks, or charter events. Check the onboard schedule or NCL app for live hours.
        </p>
      </div>

      {/* Deck-by-Deck Interactive Grid */}
      <div ref={decksRef} className="scroll-mt-20 space-y-3">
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
                              onClick={() => handleSelectSpot(spot.id)}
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
                              {spot.category === 'bar' &&
                                (spot.id.startsWith('starbucks') ? (
                                  <Coffee className="w-3 h-3 shrink-0 text-[var(--accent-mint)]" aria-hidden="true" />
                                ) : (
                                  <Wine className="w-3 h-3 shrink-0 text-[var(--accent-gold)]" aria-hidden="true" />
                                ))}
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
