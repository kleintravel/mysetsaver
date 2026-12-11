import LZString from 'lz-string';
import { z } from 'zod';
import { formatTimeRange, sortTimelineItems } from './time';
import {
  PersonalItemSchema,
  TimeOverrideSchema,
  type FestivalDay,
  type TimelineEntry,
  type UserLocalState,
} from '../types/schedule';

export const SharePayloadSchema = z.object({
  v: z.literal(2),
  saved: z.array(z.string().max(120)).max(500),
  priority: z.array(z.string().max(120)).max(500).optional(),
  overrides: z.record(z.string().max(120), TimeOverrideSchema).optional(),
  personal: z.array(PersonalItemSchema).max(200).optional(),
  cabin: z.string().max(40).optional(),
});

const MAX_SHARE_RAW_CHARS = 16_384;
const MAX_SHARE_JSON_CHARS = 65_536;

export type SharePayload = z.infer<typeof SharePayloadSchema>;

export interface ShareOptions {
  includePersonal: boolean;
  includeOverrides: boolean;
  includeCabin: boolean;
}

export function buildSharePayload(state: UserLocalState, options: ShareOptions): SharePayload {
  const payload: SharePayload = {
    v: 2,
    saved: state.savedEventIds,
    priority: state.priorityOrder.length > 0 ? state.priorityOrder : undefined,
  };
  if (options.includePersonal && state.personalItems.length > 0) {
    payload.personal = state.personalItems;
  }
  if (options.includeOverrides && Object.keys(state.timeOverrides).length > 0) {
    payload.overrides = state.timeOverrides;
  }
  if (options.includeCabin && state.cabinNumber.trim()) {
    payload.cabin = state.cabinNumber.trim();
  }
  return payload;
}

export function encodeShareUrl(
  state: UserLocalState,
  options: ShareOptions,
  origin = typeof window !== 'undefined' ? window.location.origin : 'https://mysetsaver.com',
): string {
  const payload = buildSharePayload(state, options);
  const compressed = LZString.compressToEncodedURIComponent(JSON.stringify(payload));
  return `${origin}/?share=${compressed}`;
}

export function decodeShareParam(
  raw: string,
): { ok: true; payload: SharePayload } | { ok: false; error: string } {
  try {
    if (!raw || raw.length > MAX_SHARE_RAW_CHARS) {
      return { ok: false, error: 'Share link is missing or exceeds maximum size.' };
    }
    const jsonStr = LZString.decompressFromEncodedURIComponent(raw);
    if (!jsonStr || jsonStr.length > MAX_SHARE_JSON_CHARS) {
      return { ok: false, error: 'Invalid or oversized share link.' };
    }
    const parsed = SharePayloadSchema.safeParse(JSON.parse(jsonStr));
    if (!parsed.success) {
      return { ok: false, error: 'Share link format is not recognized.' };
    }
    return { ok: true, payload: parsed.data };
  } catch {
    return { ok: false, error: 'Could not decode share link.' };
  }
}

export function buildSocialShareLinks(shareUrl: string, festivalName: string) {
  const text = `Check out my ${festivalName} schedule on My Set Saver!`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${text} ${shareUrl}`);
  const encodedSubject = encodeURIComponent(`My ${festivalName} Schedule`);

  return {
    sms: `sms:?&body=${encodedText}`,
    email: `mailto:?subject=${encodedSubject}&body=${encodedText}`,
    whatsapp: `https://wa.me/?text=${encodedText}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodedUrl}`,
    messenger: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
  };
}

export function formatPlainTextSchedule(
  items: TimelineEntry[],
  days: FestivalDay[],
  festivalName: string,
): string {
  if (items.length === 0) return `My ${festivalName} schedule is empty right now.`;
  const sorted = sortTimelineItems(items, 'time', []);
  const dayLabelMap = new Map(days.map((d) => [d.date, d.label]));
  const lines: string[] = [`🚢 ${festivalName} — My Schedule`];

  let currentDay = '';
  for (const item of sorted) {
    if (item.day !== currentDay) {
      currentDay = item.day;
      lines.push('', `📅 ${dayLabelMap.get(currentDay) ?? currentDay}`);
    }
    const loc = item.venueLocation ? `${item.venue} (${item.venueLocation})` : item.venue;
    lines.push(`• ${formatTimeRange(item.startTime, item.endTime)} — ${item.title} @ ${loc}`);
  }

  return lines.join('\n');
}
