import { z } from 'zod';

export const TimeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected 24h time in HH:mm format');

export const DateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected date in YYYY-MM-DD format');

export const FestivalDaySchema = z.object({
  id: z.string().min(1),
  date: DateStringSchema,
  label: z.string().min(1),
  shortLabel: z.string().min(1),
  portStatus: z.string().min(1),
  themeNight: z.string().optional(),
});

export const ScheduleEventSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['music', 'non-music']),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  day: DateStringSchema,
  startTime: TimeStringSchema,
  endTime: TimeStringSchema,
  venue: z.string().min(1),
  venueLocation: z.string().optional(),
  category: z.string().optional(),
  notes: z.string().optional(),
});

export const DailyHourCategorySchema = z.enum([
  'port',
  'merch',
  'guest-services',
  'barbershop',
  'tattoo',
  'bill-w',
  'penpals',
  'tcg',
  'other',
]);

export const DailyHourItemSchema = z.object({
  id: z.string().min(1),
  day: DateStringSchema,
  category: DailyHourCategorySchema,
  title: z.string().min(1),
  startTime: TimeStringSchema,
  endTime: TimeStringSchema,
  location: z.string().min(1),
  notes: z.string().optional(),
});

export const FestivalCatalogSchema = z.object({
  version: z.number().int().nonnegative(),
  updatedAt: z.string(),
  festivalName: z.string().min(1),
  shipName: z.string().min(1),
  days: z.array(FestivalDaySchema).min(1),
  venues: z.array(z.string().min(1)),
  specialtyDiningOptions: z.array(z.string().min(1)),
  events: z.array(ScheduleEventSchema),
  dailyHours: z.array(DailyHourItemSchema),
});

export const PersonalItemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['dining', 'break', 'custom']),
  title: z.string().min(1),
  day: DateStringSchema,
  startTime: TimeStringSchema,
  endTime: TimeStringSchema,
  location: z.string().optional(),
  notes: z.string().optional(),
});

export const TimeOverrideSchema = z.object({
  day: DateStringSchema,
  startTime: TimeStringSchema,
  endTime: TimeStringSchema,
  venue: z.string().optional(),
  note: z.string().optional(),
  updatedAt: z.string(),
});

export const CrewMemberSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  cabin: z.string().optional(),
  savedEventIds: z.array(z.string()),
});

export const UserLocalStateSchema = z.object({
  version: z.literal(2),
  cabinNumber: z.string(),
  savedEventIds: z.array(z.string()),
  priorityOrder: z.array(z.string()),
  timeOverrides: z.record(z.string(), TimeOverrideSchema),
  personalItems: z.array(PersonalItemSchema),
  // Backwards-compatible optional cruise & festival fields
  musterStation: z.string().optional(),
  cabinNotes: z.string().optional(),
  seenEventIds: z.array(z.string()).optional(),
  crewSchedules: z.array(CrewMemberSchema).optional(),
  reminderMinutes: z.number().int().min(0).max(60).optional(),
  shipTimeOffsetHours: z.number().int().min(-3).max(3).optional(),
  dismissedInstallPrompt: z.boolean().optional(),
  autographPicks: z.record(z.string(), z.array(z.string())).optional(),
  sunlightMode: z.boolean().optional(),
  dismissedTipBanner: z.boolean().optional(),
  largeText: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  reduceMotion: z.boolean().optional(),
  stepFreeRouting: z.boolean().optional(),
  spaciousUi: z.boolean().optional(),
  collapsedRightNow: z.boolean().optional(),
  autoJumpToNow: z.boolean().optional(),
});

export type CrewMember = z.infer<typeof CrewMemberSchema>;

export type FestivalDay = z.infer<typeof FestivalDaySchema>;
export type ScheduleEvent = z.infer<typeof ScheduleEventSchema>;
export type DailyHourCategory = z.infer<typeof DailyHourCategorySchema>;
export type DailyHourItem = z.infer<typeof DailyHourItemSchema>;
export type FestivalCatalog = z.infer<typeof FestivalCatalogSchema>;
export type PersonalItem = z.infer<typeof PersonalItemSchema>;
export type TimeOverride = z.infer<typeof TimeOverrideSchema>;
export type UserLocalState = z.infer<typeof UserLocalStateSchema>;

export interface TimelineEntry {
  id: string;
  source: 'catalog' | 'personal';
  kind: 'music' | 'non-music' | 'dining' | 'break' | 'custom';
  title: string;
  subtitle?: string;
  day: string;
  startTime: string;
  endTime: string;
  venue: string;
  venueLocation?: string;
  notes?: string;
  isEditedLocally: boolean;
  originalDay?: string;
  originalStartTime?: string;
  originalEndTime?: string;
  originalVenue?: string;
}

export interface ClashInfo {
  withId: string;
  withTitle: string;
  overlapMinutes: number;
}
