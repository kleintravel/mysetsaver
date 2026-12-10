interface Env {
  SCHEDULE_KV?: KVNamespace;
  ASSETS: Fetcher;
}

const KV_KEY = 'festival_schedule_v1';

export const onRequestGet: PagesFunction<Env> = async ({ env, request }) => {
  try {
    if (env.SCHEDULE_KV) {
      const fromKv = await env.SCHEDULE_KV.get(KV_KEY, 'text');
      if (fromKv) {
        return new Response(fromKv, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=60',
            'X-Schedule-Source': 'kv',
          },
        });
      }
    }

    const staticUrl = new URL('/data/schedule.json', request.url);
    const assetRes = await env.ASSETS.fetch(staticUrl);
    if (!assetRes.ok) {
      return Response.json(
        { error: 'Schedule catalog not found' },
        { status: 404 },
      );
    }

    const body = await assetRes.text();
    return new Response(body, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=60',
        'X-Schedule-Source': 'static',
      },
    });
  } catch {
    return Response.json(
      { error: 'Failed to load festival schedule' },
      { status: 500 },
    );
  }
};
