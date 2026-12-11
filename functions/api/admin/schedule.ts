import { FestivalCatalogSchema } from '../../../src/types/schedule';
import {
  adminJsonResponse,
  checkAdminAuth,
  purgeScheduleEdgeCache,
  readBoundedText,
  type AdminEnv,
} from '../_lib/auth';

const KV_KEY = 'festival_schedule_v1';
const MAX_CATALOG_BYTES = 512 * 1024;

const BoundedFestivalCatalogSchema = FestivalCatalogSchema.extend({
  days: FestivalCatalogSchema.shape.days.max(30),
  venues: FestivalCatalogSchema.shape.venues.max(100),
  specialtyDiningOptions: FestivalCatalogSchema.shape.specialtyDiningOptions.max(100),
  events: FestivalCatalogSchema.shape.events.max(500),
  dailyHours: FestivalCatalogSchema.shape.dailyHours.max(300),
});

export const onRequestPost: PagesFunction<AdminEnv> = async ({ request, env }) => {
  const auth = await checkAdminAuth(request, env);
  if (!auth.ok) return auth.response;

  return adminJsonResponse({
    ok: true,
    kvConfigured: Boolean(env.SCHEDULE_KV),
  });
};

export const onRequestPut: PagesFunction<AdminEnv> = async ({ request, env }) => {
  const auth = await checkAdminAuth(request, env);
  if (!auth.ok) return auth.response;

  if (!env.SCHEDULE_KV) {
    return adminJsonResponse(
      { error: 'SCHEDULE_KV namespace is not bound in Cloudflare Pages.' },
      503,
    );
  }

  const bodyResult = await readBoundedText(request, MAX_CATALOG_BYTES);
  if (!bodyResult.ok) return bodyResult.response;

  try {
    const raw = JSON.parse(bodyResult.text);
    const parsed = BoundedFestivalCatalogSchema.safeParse(raw);
    if (!parsed.success) {
      return adminJsonResponse(
        { error: 'Validation failed', issues: parsed.error.issues },
        400,
      );
    }

    const updated = {
      ...parsed.data,
      version: parsed.data.version + 1,
      updatedAt: new Date().toISOString(),
    };

    await env.SCHEDULE_KV.put(KV_KEY, JSON.stringify(updated));
    await purgeScheduleEdgeCache(request.url);

    return adminJsonResponse({
      ok: true,
      version: updated.version,
      updatedAt: updated.updatedAt,
    });
  } catch {
    return adminJsonResponse({ error: 'Invalid JSON payload' }, 400);
  }
};
