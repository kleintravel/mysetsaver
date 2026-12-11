export interface AdminEnv {
  SCHEDULE_KV?: KVNamespace;
  ADMIN_PASSCODE?: string;
}

const RATE_LIMIT_WINDOW_SECONDS = 900;
const RATE_LIMIT_MAX_FAILURES = 10;

export function adminJsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export async function timingSafePasscodeCheck(
  provided: string,
  expected: string,
): Promise<boolean> {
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

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP')?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  return 'unknown';
}

export async function checkAdminAuth(
  request: Request,
  env: AdminEnv,
): Promise<{ ok: true } | { ok: false; response: Response }> {
  if (!env.ADMIN_PASSCODE || env.ADMIN_PASSCODE.length < 8) {
    return {
      ok: false,
      response: adminJsonResponse(
        { error: 'ADMIN_PASSCODE is not properly configured on the server.' },
        503,
      ),
    };
  }

  const ip = getClientIp(request);
  const rateKey = `ratelimit:admin:${ip}`;
  let currentFailures = 0;

  if (env.SCHEDULE_KV) {
    try {
      const raw = await env.SCHEDULE_KV.get(rateKey, 'text');
      if (raw) {
        const parsed = Number.parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          currentFailures = parsed;
        }
      }
      if (currentFailures >= RATE_LIMIT_MAX_FAILURES) {
        return {
          ok: false,
          response: adminJsonResponse(
            { error: 'Too many failed passcode attempts. Try again in 15 minutes.' },
            429,
            { 'Retry-After': String(RATE_LIMIT_WINDOW_SECONDS) },
          ),
        };
      }
    } catch {
      // Do not fail open/closed on KV transient error; continue to passcode check
    }
  }

  const provided = request.headers.get('X-Admin-Passcode') ?? '';
  const valid =
    provided.length > 0 && (await timingSafePasscodeCheck(provided, env.ADMIN_PASSCODE));

  if (!valid) {
    if (env.SCHEDULE_KV) {
      try {
        await env.SCHEDULE_KV.put(rateKey, String(currentFailures + 1), {
          expirationTtl: RATE_LIMIT_WINDOW_SECONDS,
        });
      } catch {
        // Best-effort rate-limit tracking
      }
    }
    return {
      ok: false,
      response: adminJsonResponse({ error: 'Invalid admin passcode.' }, 401),
    };
  }

  if (env.SCHEDULE_KV && currentFailures > 0) {
    try {
      await env.SCHEDULE_KV.delete(rateKey);
    } catch {
      // Best-effort cleanup
    }
  }

  return { ok: true };
}

export async function readBoundedText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; response: Response }> {
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader) {
    const declared = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return {
        ok: false,
        response: adminJsonResponse(
          { error: `Payload too large (max ${Math.round(maxBytes / 1024)} KB).` },
          413,
        ),
      };
    }
  }

  const text = await request.text();
  const actualBytes = new TextEncoder().encode(text).byteLength;
  if (actualBytes > maxBytes) {
    return {
      ok: false,
      response: adminJsonResponse(
        { error: `Payload too large (max ${Math.round(maxBytes / 1024)} KB).` },
        413,
      ),
    };
  }

  return { ok: true, text };
}

export async function purgeScheduleEdgeCache(requestUrl: string): Promise<void> {
  try {
    const cacheStorage = caches as unknown as { default?: Cache };
    const edgeCache = cacheStorage.default;
    if (!edgeCache) return;
    const scheduleUrl = new URL('/api/schedule', requestUrl).toString();
    await edgeCache.delete(new Request(scheduleUrl));
  } catch {
    // Best-effort cache purge
  }
}
