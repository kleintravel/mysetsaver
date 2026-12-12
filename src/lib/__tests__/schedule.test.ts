import { describe, expect, it, beforeEach } from 'vitest';
import {
  computeOverlapMinutes,
  detectClashes,
  detectTightWalks,
  formatTime12h,
  getConflictRankMap,
  getFestivalClock,
  getNowAndNextStatus,
  isDailyHourOpenNow,
  sortTimelineItems,
  toFestivalMinutes,
} from '../time';
import { generateIcsCalendar } from '../calendar';
import { findVenueSpot, getElevatorTip, getShipDirections, parseCabinDeck } from '../shipMap';
import { decodeShareParam, encodeShareUrl, formatPlainTextSchedule } from '../share';
import {
  createDefaultUserState,
  getStorageBreakdown,
  loadUserState,
  purgeAllLocalData,
  saveUserState,
} from '../storage';
import type { TimelineEntry } from '../../types/schedule';

describe('time & clash engine', () => {
  it('sorts late-night sets after midnight on the same festival day', () => {
    expect(toFestivalMinutes('23:45')).toBe(23 * 60 + 45);
    expect(toFestivalMinutes('00:30')).toBe(24 * 60 + 30);
    expect(toFestivalMinutes('00:30')).toBeGreaterThan(toFestivalMinutes('23:45'));
  });

  it('formats 24h time to 12h ship clock', () => {
    expect(formatTime12h('00:30')).toBe('12:30 AM');
    expect(formatTime12h('15:05')).toBe('3:05 PM');
  });

  it('detects overlapping sets and calculates exact overlap minutes', () => {
    expect(computeOverlapMinutes('21:00', '22:15', '21:30', '22:30')).toBe(45);
    expect(computeOverlapMinutes('17:00', '18:00', '18:00', '19:00')).toBe(0);

    const items: TimelineEntry[] = [
      {
        id: 'a',
        source: 'catalog',
        kind: 'music',
        title: 'The Used',
        day: '2026-01-23',
        startTime: '21:00',
        endTime: '22:15',
        venue: 'Joy Theater',
        isEditedLocally: false,
      },
      {
        id: 'b',
        source: 'catalog',
        kind: 'music',
        title: 'Hawthorne Heights',
        day: '2026-01-23',
        startTime: '21:30',
        endTime: '22:30',
        venue: 'The Cavern Club',
        isEditedLocally: false,
      },
    ];

    const clashes = detectClashes(items);
    expect(clashes['a']).toHaveLength(1);
    expect(clashes['a'][0].overlapMinutes).toBe(45);
    expect(clashes['b'][0].withTitle).toBe('The Used');
  });

  it('sorts by priority order when priority mode is active', () => {
    const items: TimelineEntry[] = [
      {
        id: 'a',
        source: 'catalog',
        kind: 'music',
        title: 'Band A',
        day: '2026-01-23',
        startTime: '20:00',
        endTime: '21:00',
        venue: 'Pool Deck',
        isEditedLocally: false,
      },
      {
        id: 'b',
        source: 'personal',
        kind: 'dining',
        title: "Cagney's Steakhouse",
        day: '2026-01-23',
        startTime: '20:15',
        endTime: '21:30',
        venue: 'Deck 8',
        isEditedLocally: false,
      },
    ];

    const sorted = sortTimelineItems(items, 'priority', ['b', 'a']);
    expect(sorted.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('computes festival clock with after-midnight rollover and now/next status', () => {
    const lateNight = new Date(2026, 0, 24, 0, 30, 0); // 12:30 AM on Jan 24 -> festival day Jan 23
    const clock = getFestivalClock(lateNight);
    expect(clock.festivalDate).toBe('2026-01-23');
    expect(clock.festivalMinutes).toBe(24 * 60 + 30);

    const items: TimelineEntry[] = [
      {
        id: 'set-1',
        source: 'catalog',
        kind: 'music',
        title: 'The Used',
        day: '2026-01-23',
        startTime: '21:00',
        endTime: '22:15',
        venue: 'Joy Theater',
        isEditedLocally: false,
      },
      {
        id: 'set-2',
        source: 'catalog',
        kind: 'music',
        title: 'Hawthorne Heights',
        day: '2026-01-23',
        startTime: '21:30',
        endTime: '22:30',
        venue: 'The Cavern Club',
        isEditedLocally: false,
      },
      {
        id: 'set-3',
        source: 'catalog',
        kind: 'music',
        title: 'Taking Back Sunday',
        day: '2026-01-23',
        startTime: '23:45',
        endTime: '01:00',
        venue: 'Pool Deck',
        isEditedLocally: false,
      },
    ];

    const status = getNowAndNextStatus(
      items,
      ['set-2', 'set-1', 'set-3'],
      new Date(2026, 0, 23, 21, 45, 0),
    );
    expect(status.nowItems.map((n) => n.item.id)).toEqual(['set-2', 'set-1']);
    expect(status.nowItems[0].minutesRemaining).toBe(45);
    expect(status.nextItems[0].item.id).toBe('set-3');
    expect(status.nextItems[0].minutesUntil).toBe(120);
    expect(status.nextItems[0].isSameDay).toBe(true);
  });

  it('assigns conflict ranks ONLY to overlapping sets', () => {
    const items: TimelineEntry[] = [
      {
        id: 'solo',
        source: 'catalog',
        kind: 'music',
        title: 'Mayday Parade',
        day: '2027-01-22',
        startTime: '19:15',
        endTime: '20:15',
        venue: 'Pool Deck',
        isEditedLocally: false,
      },
      {
        id: 'c1',
        source: 'catalog',
        kind: 'music',
        title: 'Yellowcard',
        day: '2027-01-22',
        startTime: '22:15',
        endTime: '23:30',
        venue: 'Pool Deck',
        isEditedLocally: false,
      },
      {
        id: 'c2',
        source: 'catalog',
        kind: 'music',
        title: 'The Fall of Troy',
        day: '2027-01-22',
        startTime: '22:45',
        endTime: '23:30',
        venue: 'Spice H2O',
        isEditedLocally: false,
      },
    ];

    const clashes = detectClashes(items);
    const ranks = getConflictRankMap(items, clashes, ['solo', 'c2', 'c1']);
    expect(ranks['solo']).toBeUndefined();
    expect(ranks['c2'].rank).toBe(1);
    expect(ranks['c1'].rank).toBe(2);
    expect(ranks['c1'].peerIds).toEqual(['c2']);
  });
});

describe('share link encoding and decoding', () => {
  it('round-trips valid schedule payloads and rejects malformed input', () => {
    const state = {
      ...createDefaultUserState(),
      cabinNumber: '11204',
      savedEventIds: ['evt-101', 'evt-203'],
      personalItems: [
        {
          id: 'p-1',
          kind: 'dining' as const,
          title: 'Le Bistro',
          day: '2026-01-23',
          startTime: '19:00',
          endTime: '20:30',
        },
        {
          id: 'p-2',
          kind: 'custom' as const,
          title: 'Emo Group Photo',
          day: '2026-01-23',
          startTime: '16:00',
          endTime: '16:30',
          location: 'Pool Deck Gazebo',
        },
      ],
    };

    const url = encodeShareUrl(
      state,
      { includePersonal: true, includeOverrides: true, includeCabin: false },
      'https://mysetsaver.com',
    );
    const param = new URL(url).searchParams.get('share')!;
    const decoded = decodeShareParam(param);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.payload.saved).toEqual(['evt-101', 'evt-203']);
      expect(decoded.payload.personal).toHaveLength(2);
      expect(decoded.payload.cabin).toBeUndefined();
    }

    const bad = decodeShareParam('not-valid-lz');
    expect(bad.ok).toBe(false);
  });
});

describe('local storage & purge', () => {
  beforeEach(async () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        get length() {
          return store.size;
        },
        key: (i: number) => Array.from(store.keys())[i] ?? null,
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, String(v));
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => {
          store.clear();
        },
      },
    });
    await purgeAllLocalData();
  });

  it('persists, reports breakdown, and purges all local data', async () => {
    const state = {
      ...createDefaultUserState(),
      cabinNumber: '9102',
      savedEventIds: ['evt-101'],
    };
    saveUserState(state);

    expect(loadUserState().cabinNumber).toBe('9102');
    const breakdown = getStorageBreakdown();
    expect(breakdown.userBytes).toBeGreaterThan(0);

    await purgeAllLocalData();
    expect(loadUserState().cabinNumber).toBe('');
    expect(getStorageBreakdown().totalBytes).toBe(0);
  });

  it('loads legacy v2 localStorage payloads without losing saved data', () => {
    const legacyPayload = {
      version: 2,
      cabinNumber: '11204',
      savedEventIds: ['evt-106'],
      priorityOrder: ['evt-106'],
      timeOverrides: {},
      personalItems: [],
    };
    localStorage.setItem('mysetsaver:user:v2', JSON.stringify(legacyPayload));
    const loaded = loadUserState();
    expect(loaded.cabinNumber).toBe('11204');
    expect(loaded.savedEventIds).toEqual(['evt-106']);
  });
});

describe('cruise tight walks & offline ICS calendar', () => {
  it('flags tight walks across FWD <-> AFT or >= 6 decks with <= 15 min gap', () => {
    const items: TimelineEntry[] = [
      {
        id: 'a',
        source: 'catalog',
        kind: 'music',
        title: 'Enter Shikari',
        day: '2027-01-22',
        startTime: '17:00',
        endTime: '18:00',
        venue: 'Joy Theater',
        venueLocation: 'Deck 7, FWD',
        isEditedLocally: false,
      },
      {
        id: 'b',
        source: 'catalog',
        kind: 'music',
        title: 'Spice Set',
        day: '2027-01-22',
        startTime: '18:10',
        endTime: '19:00',
        venue: 'Spice H2O',
        venueLocation: 'Deck 17, AFT',
        isEditedLocally: false,
      },
    ];
    const walks = detectTightWalks(items);
    expect(walks['b']).toBeDefined();
    expect(walks['b'].gapMinutes).toBe(10);
  });

  it('generates valid RFC 5545 .ics calendar with VALARM and Port Tender alert', () => {
    const ics = generateIcsCalendar(
      {
        version: 2,
        updatedAt: '2026-12-10T00:00:00Z',
        festivalName: "Emo's Not Dead Cruise 2027",
        shipName: 'Norwegian Joy',
        days: [
          {
            id: 'day-3',
            date: '2027-01-24',
            label: 'Sun, Jan 24',
            shortLabel: 'Sun 1/24',
            portStatus: 'Great Stirrup Cay',
          },
        ],
        venues: ['Pool Deck'],
        specialtyDiningOptions: ["Cagney's Steakhouse"],
        events: [],
        dailyHours: [
          {
            id: 'hr-3-port',
            day: '2027-01-24',
            category: 'port',
            title: 'Great Stirrup Cay, Bahamas',
            startTime: '07:00',
            endTime: '17:30',
            location: 'Great Stirrup Cay, Bahamas',
            notes: 'Last tender departs at 4:30 PM',
          },
        ],
      },
      [
        {
          id: 'evt-1',
          source: 'catalog',
          kind: 'music',
          title: 'Yellowcard',
          day: '2027-01-24',
          startTime: '19:45',
          endTime: '21:00',
          venue: 'Pool Deck',
          venueLocation: 'Deck 16, MID',
          isEditedLocally: false,
        },
      ],
      15,
    );
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Yellowcard');
    expect(ics).toContain('TRIGGER:-PT15M');
    expect(ics).toContain('PORT ALERT: Great Stirrup Cay');
  });

  it('parses cabin deck numbers and maps venues on Norwegian Joy', () => {
    expect(parseCabinDeck('11204')).toBe(11);
    expect(parseCabinDeck('8142')).toBe(8);
    expect(parseCabinDeck('')).toBeNull();

    const theater = findVenueSpot('Joy Theater');
    expect(theater?.deck).toBe(7);
    expect(theater?.zone).toBe('FWD');
    expect(getElevatorTip('FWD', 11, 7)).toContain('Forward');
    expect(getElevatorTip('FWD', 11, 7)).toContain('down 4 decks');

    const spice = findVenueSpot('Spice H2O')!;
    const dirs = getShipDirections({ deck: 7, zone: 'FWD', label: 'Joy Theater' }, spice);
    expect(dirs.headline).toContain('UP 10 decks');
    expect(dirs.steps.some((s) => s.includes('Walk Aft'))).toBe(true);
  });

  it('checks Open Now on daily ship hours and formats plain-text schedule', () => {
    const merch = {
      id: 'hr-1-merch',
      day: '2027-01-22',
      category: 'merch' as const,
      title: 'Merch Store Hours',
      startTime: '20:00',
      endTime: '22:00',
      location: 'Observation Lounge, Deck 15, FWD',
    };
    expect(isDailyHourOpenNow(merch, new Date(2027, 0, 22, 20, 30, 0))).toBe(true);
    expect(isDailyHourOpenNow(merch, new Date(2027, 0, 22, 22, 15, 0))).toBe(false);

    const text = formatPlainTextSchedule(
      [
        {
          id: 'evt-1',
          source: 'catalog',
          kind: 'music',
          title: 'Yellowcard',
          day: '2027-01-22',
          startTime: '22:15',
          endTime: '23:30',
          venue: 'Pool Deck',
          venueLocation: 'Deck 16, MID',
          isEditedLocally: false,
        },
      ],
      [
        {
          id: 'day-1',
          date: '2027-01-22',
          label: 'Fri, Jan 22 — Miami, FL',
          shortLabel: 'Fri 1/22',
          portStatus: 'Miami',
        },
      ],
      "Emo's Not Dead Cruise 2027",
    );
    expect(text).toContain('Fri, Jan 22 — Miami, FL');
    expect(text).toContain('Yellowcard @ Pool Deck (Deck 16, MID)');
  });
});

describe('security hardening', () => {
  it('rejects oversized or malformed share payloads safely', () => {
    const oversized = 'A'.repeat(16_385);
    const oversizedRes = decodeShareParam(oversized);
    expect(oversizedRes.ok).toBe(false);

    const invalidRes = decodeShareParam('not-valid-lz');
    expect(invalidRes.ok).toBe(false);
  });

  it('escapes CRLF and sanitizes UIDs in generated .ics calendars', () => {
    const ics = generateIcsCalendar(
      {
        version: 2,
        updatedAt: '2026-12-10T00:00:00Z',
        festivalName: 'END Cruise',
        shipName: 'Norwegian Joy',
        days: [
          {
            id: 'day-1',
            date: '2027-01-22',
            label: 'Fri, Jan 22',
            shortLabel: 'Fri 1/22',
            portStatus: 'Miami',
          },
        ],
        venues: ['Pool Deck'],
        specialtyDiningOptions: [],
        events: [],
        dailyHours: [],
      },
      [
        {
          id: 'bad-id\r\nX-INJECTED:true',
          source: 'personal',
          kind: 'custom',
          title: 'Meetup\r\nX-FAKE:1',
          day: '2027-01-22',
          startTime: '18:00',
          endTime: '19:00',
          venue: 'Atrium',
          notes: 'Line 1\r\nLine 2',
          isEditedLocally: false,
        },
      ],
      15,
    );

    expect(ics).not.toContain('\r\nX-INJECTED:true');
    expect(ics).not.toContain('\r\nX-FAKE:1');
    expect(ics).toContain('UID:mysetsaver-bad-idX-INJECTEDtrue@mysetsaver.com');
    expect(ics).toContain('SUMMARY:Meetup\\nX-FAKE:1');
    expect(ics).toContain('DESCRIPTION:Line 1\\nLine 2');
  });
});

describe('ship offset & step-free accessibility wayfinding', () => {
  it('applies shipTimeOffsetHours accurately in getNowAndNextStatus', () => {
    const items: TimelineEntry[] = [
      {
        id: 'evt-1',
        source: 'catalog',
        kind: 'music',
        title: 'Yellowcard',
        day: '2027-01-22',
        startTime: '22:15',
        endTime: '23:30',
        venue: 'Pool Deck',
        venueLocation: 'Deck 16, MID',
        isEditedLocally: false,
      },
    ];
    // Phone clock reads 19:00 (e.g. Pacific Time), +3h offset -> 22:00 Ship Time (15 min until 22:15)
    const phoneTime = new Date(2027, 0, 22, 19, 0, 0);
    const status = getNowAndNextStatus(items, [], phoneTime, 3);
    expect(status.clock.hhmm).toBe('22:00');
    expect(status.nextItems[0]?.minutesUntil).toBe(15);
  });

  it('flags 1-deck jump with <= 20 min gap in step-free mode', () => {
    const items: TimelineEntry[] = [
      {
        id: 'a',
        source: 'catalog',
        kind: 'music',
        title: 'Atrium Set',
        day: '2027-01-22',
        startTime: '17:00',
        endTime: '18:00',
        venue: 'Atrium',
        venueLocation: 'Deck 6, MID',
        isEditedLocally: false,
      },
      {
        id: 'b',
        source: 'catalog',
        kind: 'music',
        title: 'Theater Set',
        day: '2027-01-22',
        startTime: '18:18',
        endTime: '19:00',
        venue: 'Joy Theater',
        venueLocation: 'Deck 7, FWD',
        isEditedLocally: false,
      },
    ];
    expect(detectTightWalks(items, false)['b']).toBeUndefined();
    const stepFreeWalks = detectTightWalks(items, true);
    expect(stepFreeWalks['b']).toBeDefined();
    expect(stepFreeWalks['b'].gapMinutes).toBe(18);
  });

  it('uses elevator-only wording without stairs in step-free ship directions', () => {
    const theater = findVenueSpot('Joy Theater')!;
    const dirs = getShipDirections({ deck: 6, zone: 'MID', label: 'Atrium' }, theater, true);
    const joined = dirs.steps.join(' ');
    expect(joined.toLowerCase()).toContain('elevator bank (step-free)');
    expect(joined.toLowerCase()).not.toContain('stairs');
  });

  it('finds Starbucks and standard Norwegian Joy bars on the Ship Map', () => {
    const starbucks = findVenueSpot('Starbucks');
    expect(starbucks).not.toBeNull();
    expect([5, 15]).toContain(starbucks!.deck);

    const sugarcane = findVenueSpot('Sugarcane Mojito Bar');
    expect(sugarcane?.deck).toBe(8);
    expect(sugarcane?.category).toBe('bar');

    const maltings = findVenueSpot('Maltings Whiskey Bar');
    expect(maltings?.deck).toBe(6);
  });
});
