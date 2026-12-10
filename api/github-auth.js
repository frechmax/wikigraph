// WikiWeb – GitHub-Login (Device Flow) als Vercel Function.
// Leitet nur die zwei Device-Flow-Aufrufe an GitHub weiter, weil GitHub dafür kein CORS erlaubt.
// Speichert nichts. Umgebungsvariable in Vercel: CLIENT_ID (Client ID der GitHub OAuth App).
// Optional CLIENT_SECRET: nur nötig, falls die App ablaufende Tokens ausgibt (GitHub App) – dann kann die App
// den Token selbst erneuern (step=refresh), statt dass man sich neu anmelden muss.
export const config = { runtime: 'edge' };

// PaperGraph (sister app) uses the same GitHub OAuth app for its gist backup: allow its origin via CORS.
const CORS_OK = new Set(['https://papergraph-tau.vercel.app']);

export default async function handler(req) {
  const origin = req.headers.get('origin') || '';
  const cors = CORS_OK.has(origin) ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' } : {};
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const res = await handle(req);
  for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
  return res;
}

async function handle(req) {
  if (req.method !== 'POST') return new Response('nur POST', { status: 405 });
  if (!process.env.CLIENT_ID) return Response.json({ error: 'server_config', error_description: 'CLIENT_ID fehlt in Vercel' }, { status: 500 });

  const step = new URL(req.url).searchParams.get('step');
  const params = { client_id: process.env.CLIENT_ID };
  let target;
  if (step === 'device') {
    target = 'https://github.com/login/device/code';
    params.scope = 'gist';
  } else if (step === 'token') {
    const body = await req.json().catch(() => ({}));
    if (!body.device_code) return Response.json({ error: 'bad_request', error_description: 'device_code fehlt' }, { status: 400 });
    target = 'https://github.com/login/oauth/access_token';
    params.device_code = body.device_code;
    params.grant_type = 'urn:ietf:params:oauth:grant-type:device_code';
  } else if (step === 'refresh') {
    const body = await req.json().catch(() => ({}));
    if (!body.refresh_token) return Response.json({ error: 'bad_request', error_description: 'refresh_token fehlt' }, { status: 400 });
    target = 'https://github.com/login/oauth/access_token';
    params.grant_type = 'refresh_token';
    params.refresh_token = body.refresh_token;
    if (process.env.CLIENT_SECRET) params.client_secret = process.env.CLIENT_SECRET;
  } else return new Response('unbekannt', { status: 404 });

  const r = await fetch(target, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'wikigraph' },
    body: JSON.stringify(params),
  });
  return new Response(await r.text(), { status: r.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
