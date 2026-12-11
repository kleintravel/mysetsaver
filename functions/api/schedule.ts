interface Env {
  SCHEDULE_KV?: KVNamespace;
  ASSETS: Fetcher;
}

const KV_KEY = 'festival_schedule_v1';

export const onRequestGet: PagesFunction<Env> = async ({ env, request, waitUntil }) => {
  try {
    const cacheStorage = caches as unknown as { default?: Cache };
    const edgeCache = cacheStorage.default;
    const cacheKey = new Request(new URL('/api/schedule', request.url).toString());

    if (edgeCache) {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        return cached;
      }
    }

    let response: Response | null = null;

    if (env.SCHEDULE_KV) {
      const fromKv = await env.SCHEDULE_KV.get(KV_KEY, 'text');
      if (fromKv) {
        response = new Response(fromKv, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=60, s-maxage=300',
            'X-Content-Type-Options': 'nosniff',
            'X-Schedule-Source': 'kv',
          },
        });
      }
    }

    if (!response) {
      const staticUrl = new URL('/data/schedule.json', request.url);
      const assetRes = await env.ASSETS.fetch(staticUrl);
      if (!assetRes.ok) {
        return new Response(JSON.stringify({ error: 'Schedule catalog not found' }), {
          status: 404,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      const body = await assetRes.text();
      response = new Response(body, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=60, s-maxage=300',
          'X-Content-Type-Options': 'nosniff',
          'X-Schedule-Source': 'static',
        },
      });
    }

    if (edgeCache) {
      waitUntil(edgeCache.put(cacheKey, response.clone()));
    }

    return response;
  } catch {
    return new Response(JSON.stringify({ error: 'Failed to load festival schedule' }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }
};
