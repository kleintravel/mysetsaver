import { z } from 'zod';

interface Env {
  SCHEDULE_KV?: KVNamespace;
  ADMIN_PASSCODE?: string;
}

const KV_KEY = 'festival_schedule_v1';

const TimeStringSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const DateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const FestivalCatalogSchema = z.object({
  version: z.number().int().nonnegative(),
  updatedAt: z.string(),
  festivalName: z.string().min(1),
  shipName: z.string().min(1),
  days: z
    .array(
      z.object({
        id: z.string().min(1),
        date: DateStringSchema,
        label: z.string().min(1),
        shortLabel: z.string().min(1),
        portStatus: z.string().min(1),
        themeNight: z.string().optional(),
      }),
    )
    .min(1),
  venues: z.array(z.string().min(1)),
  specialtyDiningOptions: z.array(z.string().min(1)),
  events: z.array(
    z.object({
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
    }),
  ),
  dailyHours: z.array(
    z.object({
      id: z.string().min(1),
      day: DateStringSchema,
      category: z.enum([
        'port',
        'merch',
        'guest-services',
        'barbershop',
        'tattoo',
        'bill-w',
        'penpals',
        'tcg',
        'other',
      ]),
      title: z.string().min(1),
      startTime: TimeStringSchema,
      endTime: TimeStringSchema,
      location: z.string().min(1),
      notes: z.string().optional(),
    }),
  ),
});

async function timingSafePasscodeCheck(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const bytesA = new Uint8Array(hashA);
  const bytesB = new Uint8Array(hashB);
  let diff = 0;
  for (let i = 0; i < bytesA.length; i++) {
    diff |= bytesA[i] ^ bytesB[i];
  }
  return diff === 0;
}

async function authorize(request: Request, env: Env): Promise<Response | null> {
  if (!env.ADMIN_PASSCODE) {
    return Response.json(
      { error: 'ADMIN_PASSCODE is not configured on the server.' },
      { status: 503 },
    );
  }
  const provided = request.headers.get('X-Admin-Passcode') ?? '';
  if (!provided || !(await timingSafePasscodeCheck(provided, env.ADMIN_PASSCODE))) {
    return Response.json({ error: 'Invalid admin passcode.' }, { status: 401 });
  }
  return null;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const authError = await authorize(request, env);
  if (authError) return authError;

  return Response.json({
    ok: true,
    kvConfigured: Boolean(env.SCHEDULE_KV),
  });
};

export const onRequestPut: PagesFunction<Env> = async ({ request, env }) => {
  const authError = await authorize(request, env);
  if (authError) return authError;

  if (!env.SCHEDULE_KV) {
    return Response.json(
      { error: 'SCHEDULE_KV namespace is not bound in Cloudflare Pages.' },
      { status: 503 },
    );
  }

  try {
    const raw = await request.json();
    const parsed = FestivalCatalogSchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json(
        { error: 'Validation failed', issues: parsed.error.issues },
        { status: 400 },
      );
    }

    const updated = {
      ...parsed.data,
      version: parsed.data.version + 1,
      updatedAt: new Date().toISOString(),
    };

    await env.SCHEDULE_KV.put(KV_KEY, JSON.stringify(updated));

    return Response.json({
      ok: true,
      version: updated.version,
      updatedAt: updated.updatedAt,
    });
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }
};
