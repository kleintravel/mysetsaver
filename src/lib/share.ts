import LZString from 'lz-string';
import { z } from 'zod';
import {
  PersonalItemSchema,
  TimeOverrideSchema,
  type UserLocalState,
} from '../types/schedule';

export const SharePayloadSchema = z.object({
  v: z.literal(2),
  saved: z.array(z.string()),
  priority: z.array(z.string()).optional(),
  overrides: z.record(z.string(), TimeOverrideSchema).optional(),
  personal: z.array(PersonalItemSchema).optional(),
  cabin: z.string().optional(),
});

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
    const jsonStr = LZString.decompressFromEncodedURIComponent(raw);
    if (!jsonStr) return { ok: false, error: 'Invalid or corrupted share link.' };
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
