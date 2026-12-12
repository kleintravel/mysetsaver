import type { ClashInfo, DailyHourItem, TimelineEntry } from '../types/schedule';

/**
 * Converts HH:mm to festival-day minutes.
 * Times before 05:00 are treated as late-night continuations of the same festival day
 * (e.g., 00:45 => 24*60 + 45 = 1485) so they sort after 23:30 without timezone drift.
 */
export function toFestivalMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  const adjustedHour = h < 5 ? h + 24 : h;
  return adjustedHour * 60 + m;
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime12h(startTime)} – ${formatTime12h(endTime)}`;
}

export function computeOverlapMinutes(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): number {
  const s1 = toFestivalMinutes(aStart);
  let e1 = toFestivalMinutes(aEnd);
  if (e1 <= s1) e1 += 24 * 60;

  const s2 = toFestivalMinutes(bStart);
  let e2 = toFestivalMinutes(bEnd);
  if (e2 <= s2) e2 += 24 * 60;

  const overlapStart = Math.max(s1, s2);
  const overlapEnd = Math.min(e1, e2);
  return Math.max(0, overlapEnd - overlapStart);
}

export function detectClashes(items: TimelineEntry[]): Record<string, ClashInfo[]> {
  const result: Record<string, ClashInfo[]> = {};
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    for (let j = i + 1; j < items.length; j++) {
      const b = items[j];
      if (a.day !== b.day) continue;
      const overlap = computeOverlapMinutes(a.startTime, a.endTime, b.startTime, b.endTime);
      if (overlap > 0) {
        if (!result[a.id]) result[a.id] = [];
        if (!result[b.id]) result[b.id] = [];
        result[a.id].push({ withId: b.id, withTitle: b.title, overlapMinutes: overlap });
        result[b.id].push({ withId: a.id, withTitle: a.title, overlapMinutes: overlap });
      }
    }
  }
  return result;
}

export interface ConflictRank {
  rank: number;
  total: number;
  peerIds: string[];
}

/**
 * Computes priority ranks ONLY for items that have at least one overlapping conflict.
 * Non-conflicting items are omitted so they don't show unnecessary priority numbers.
 */
export function getConflictRankMap(
  items: TimelineEntry[],
  clashes: Record<string, ClashInfo[]>,
  priorityOrder: string[],
): Record<string, ConflictRank> {
  const rankIdx = new Map<string, number>();
  priorityOrder.forEach((id, idx) => rankIdx.set(id, idx));

  const itemById = new Map(items.map((i) => [i.id, i]));
  const visited = new Set<string>();
  const result: Record<string, ConflictRank> = {};

  for (const item of items) {
    const itemClashes = clashes[item.id];
    if (!itemClashes || itemClashes.length === 0 || visited.has(item.id)) continue;

    // BFS to collect connected conflict cluster
    const clusterIds: string[] = [];
    const queue = [item.id];
    visited.add(item.id);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      clusterIds.push(curr);
      for (const c of clashes[curr] ?? []) {
        if (!visited.has(c.withId)) {
          visited.add(c.withId);
          queue.push(c.withId);
        }
      }
    }

    clusterIds.sort((aId, bId) => {
      const ra = rankIdx.has(aId) ? rankIdx.get(aId)! : Number.MAX_SAFE_INTEGER;
      const rb = rankIdx.has(bId) ? rankIdx.get(bId)! : Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      const aItem = itemById.get(aId);
      const bItem = itemById.get(bId);
      if (aItem && bItem) {
        const tDiff = toFestivalMinutes(aItem.startTime) - toFestivalMinutes(bItem.startTime);
        if (tDiff !== 0) return tDiff;
        return aItem.title.localeCompare(bItem.title);
      }
      return aId.localeCompare(bId);
    });

    clusterIds.forEach((id, idx) => {
      result[id] = {
        rank: idx + 1,
        total: clusterIds.length,
        peerIds: clusterIds.filter((pid) => pid !== id),
      };
    });
  }

  return result;
}

export function sortTimelineItems(
  items: TimelineEntry[],
  mode: 'time' | 'priority',
  priorityOrder: string[],
  clashes?: Record<string, ClashInfo[]>,
): TimelineEntry[] {
  const copy = [...items];
  const rank = new Map<string, number>();
  priorityOrder.forEach((id, idx) => rank.set(id, idx));

  if (mode === 'priority') {
    return copy.sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      if (a.day !== b.day) return a.day.localeCompare(b.day);
      return toFestivalMinutes(a.startTime) - toFestivalMinutes(b.startTime);
    });
  }

  return copy.sort((a, b) => {
    if (a.day !== b.day) return a.day.localeCompare(b.day);
    // If two items on the same day overlap, order them by priorityOrder so #1 Pick appears first
    const overlap = clashes
      ? (clashes[a.id]?.some((c) => c.withId === b.id) ?? false)
      : computeOverlapMinutes(a.startTime, a.endTime, b.startTime, b.endTime) > 0;
    if (overlap) {
      const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
    }
    const diff = toFestivalMinutes(a.startTime) - toFestivalMinutes(b.startTime);
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title);
  });
}

export interface FestivalClock {
  festivalDate: string;
  hhmm: string;
  displayTime: string;
  festivalMinutes: number;
}

export function getFestivalClock(
  now: Date = new Date(),
  offsetHours = 0,
): FestivalClock {
  const shifted = offsetHours ? new Date(now.getTime() + offsetHours * 3_600_000) : now;
  const hour = shifted.getHours();
  const min = shifted.getMinutes();
  const hhmm = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;

  const d = new Date(shifted.getFullYear(), shifted.getMonth(), shifted.getDate());
  if (hour < 5) {
    d.setDate(d.getDate() - 1);
  }
  const festivalDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const festivalMinutes = (hour < 5 ? hour + 24 : hour) * 60 + min;

  return {
    festivalDate,
    hhmm,
    displayTime: formatTime12h(hhmm),
    festivalMinutes,
  };
}

export interface ActiveTimelineItem {
  item: TimelineEntry;
  minutesRemaining: number;
}

export interface UpcomingTimelineItem {
  item: TimelineEntry;
  minutesUntil: number;
  isSameDay: boolean;
}

export interface NowAndNextStatus {
  clock: FestivalClock;
  nowItems: ActiveTimelineItem[];
  nextItems: UpcomingTimelineItem[];
}

export function getNowAndNextStatus(
  items: TimelineEntry[],
  priorityOrder: string[],
  now: Date = new Date(),
  offsetHours = 0,
): NowAndNextStatus {
  const clock = getFestivalClock(now, offsetHours);
  const rank = new Map<string, number>();
  priorityOrder.forEach((id, idx) => rank.set(id, idx));

  const byPriority = (a: TimelineEntry, b: TimelineEntry) => {
    const ra = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
    const rb = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
    if (ra !== rb) return ra - rb;
    return a.title.localeCompare(b.title);
  };

  const nowItems: ActiveTimelineItem[] = [];
  const sameDayUpcoming: Array<{ item: TimelineEntry; startMin: number }> = [];

  for (const item of items) {
    if (item.day !== clock.festivalDate) continue;
    const startMin = toFestivalMinutes(item.startTime);
    let endMin = toFestivalMinutes(item.endTime);
    if (endMin <= startMin) endMin += 24 * 60;

    if (startMin <= clock.festivalMinutes && clock.festivalMinutes < endMin) {
      nowItems.push({ item, minutesRemaining: endMin - clock.festivalMinutes });
    } else if (startMin > clock.festivalMinutes) {
      sameDayUpcoming.push({ item, startMin });
    }
  }

  nowItems.sort((a, b) => byPriority(a.item, b.item));

  let nextItems: UpcomingTimelineItem[] = [];
  if (sameDayUpcoming.length > 0) {
    const earliestStart = Math.min(...sameDayUpcoming.map((x) => x.startMin));
    nextItems = sameDayUpcoming
      .filter((x) => x.startMin === earliestStart)
      .map((x) => ({
        item: x.item,
        minutesUntil: x.startMin - clock.festivalMinutes,
        isSameDay: true,
      }))
      .sort((a, b) => byPriority(a.item, b.item));
  } else {
    const futureItems = items
      .filter((i) => i.day > clock.festivalDate)
      .sort((a, b) => {
        if (a.day !== b.day) return a.day.localeCompare(b.day);
        return toFestivalMinutes(a.startTime) - toFestivalMinutes(b.startTime);
      });
    if (futureItems.length > 0) {
      const first = futureItems[0];
      nextItems = futureItems
        .filter((i) => i.day === first.day && i.startTime === first.startTime)
        .sort(byPriority)
        .map((item) => ({
          item,
          minutesUntil: 0,
          isSameDay: false,
        }));
    }
  }

  return { clock, nowItems, nextItems };
}

export interface TightWalkWarning {
  fromTitle: string;
  fromLocation: string;
  toLocation: string;
  gapMinutes: number;
}

interface ParsedShipLoc {
  deck: number | null;
  zone: 'FWD' | 'MID' | 'AFT' | null;
  label: string;
}

function parseShipLocation(venue: string, venueLocation?: string): ParsedShipLoc {
  const combined = `${venueLocation ?? ''} ${venue}`.toUpperCase();
  const deckMatch = combined.match(/DECK\s*(\d{1,2})/);
  const deck = deckMatch ? Number(deckMatch[1]) : null;
  const zoneMatch = combined.match(/\b(FWD|MID|AFT)\b/);
  const zone = zoneMatch ? (zoneMatch[1] as 'FWD' | 'MID' | 'AFT') : null;
  const label = venueLocation ? `${venue} (${venueLocation})` : venue;
  return { deck, zone, label };
}

/**
 * Flags consecutive non-overlapping items on the same day with tight gaps
 * that cross FWD <-> AFT or jump decks (or any deck change <= 20 min in step-free mode).
 */
export function detectTightWalks(
  items: TimelineEntry[],
  stepFree = false,
): Record<string, TightWalkWarning> {
  const result: Record<string, TightWalkWarning> = {};
  const byDay = new Map<string, TimelineEntry[]>();

  for (const item of items) {
    const arr = byDay.get(item.day) ?? [];
    arr.push(item);
    byDay.set(item.day, arr);
  }

  const maxGap = stepFree ? 20 : 15;

  for (const dayItems of byDay.values()) {
    const sorted = [...dayItems].sort(
      (a, b) => toFestivalMinutes(a.startTime) - toFestivalMinutes(b.startTime),
    );
    for (let i = 0; i < sorted.length - 1; i++) {
      const prev = sorted[i];
      const next = sorted[i + 1];
      const prevStart = toFestivalMinutes(prev.startTime);
      let prevEnd = toFestivalMinutes(prev.endTime);
      if (prevEnd <= prevStart) prevEnd += 24 * 60;
      const nextStart = toFestivalMinutes(next.startTime);
      const gap = nextStart - prevEnd;
      if (gap < 0 || gap > maxGap) continue;

      const locA = parseShipLocation(prev.venue, prev.venueLocation);
      const locB = parseShipLocation(next.venue, next.venueLocation);
      const oppositeEnds =
        (locA.zone === 'FWD' && locB.zone === 'AFT') ||
        (locA.zone === 'AFT' && locB.zone === 'FWD');
      const deckDiff =
        locA.deck !== null && locB.deck !== null ? Math.abs(locA.deck - locB.deck) : 0;
      const bigDeckJump = stepFree ? deckDiff >= 1 : deckDiff >= 6;

      if (oppositeEnds || bigDeckJump) {
        result[next.id] = {
          fromTitle: prev.title,
          fromLocation: locA.label,
          toLocation: locB.label,
          gapMinutes: gap,
        };
      }
    }
  }

  return result;
}

export function isDailyHourOpenNow(
  hour: DailyHourItem,
  now: Date = new Date(),
  offsetHours = 0,
): boolean {
  const clock = getFestivalClock(now, offsetHours);
  if (hour.day !== clock.festivalDate) return false;
  const startMin = toFestivalMinutes(hour.startTime);
  let endMin = toFestivalMinutes(hour.endTime);
  if (endMin <= startMin) endMin += 24 * 60;
  return clock.festivalMinutes >= startMin && clock.festivalMinutes < endMin;
}
