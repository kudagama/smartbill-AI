const BACKEND = process.env.SMARTBILL_BACKEND_URL;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'https://frontend.invalid');
  const route = url.searchParams.get('__route');
  url.searchParams.delete('__route');
  const path = '/api/' + (route || '');
  const method = req.method;
  const allowed = (method === 'GET' && (
    path === '/api/auth/me' || path === '/api/customers/search' ||
    /^\/api\/(customers|billing|complaints|services|charges)\/DEMO-ACC-\d{6}$/.test(path)
  )) || (method === 'POST' && ['/api/ai/ask','/api/auth/login','/api/auth/logout'].includes(path));
  if (!allowed) return res.status(404).json({detail:'Not found'});
  if (!BACKEND || !/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(BACKEND))
    return res.status(503).json({detail:'Backend URL not configured'});
  const origin = process.env.SMARTBILL_FRONTEND_ORIGIN;
  if (method === 'POST' && (!origin || req.headers.origin !== origin))
    return res.status(403).json({detail:'Origin not allowed'});
  const session = (req.headers.cookie || '').match(/(?:^|;\s*)smartbill_session=([A-Za-z0-9_-]{43})(?:;|$)/);
  const oidc = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (typeof oidc !== 'string' || !oidc)
    return res.status(503).json({detail:'Server OIDC unavailable'});
  try {
    const headers = { 'x-vercel-trusted-oidc-idp-token': oidc, accept:'application/json'};
    if (session) headers.cookie = 'smartbill_session=' + session[1];
    if (method === 'POST') headers.origin = origin;
    const options = {method, headers, redirect:'manual', signal:AbortSignal.timeout(55000)};
    if (method === 'POST') {
      headers['content-type'] = 'application/json';
      options.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
      if (Buffer.byteLength(options.body) > 8192) return res.status(413).json({detail:'Request too large'});
    }
    const upstream = await fetch(BACKEND + path + url.search, options);
    if (upstream.status >= 300 && upstream.status < 400)
      return res.status(502).json({detail:'Backend authentication redirect'});
    if (!(upstream.headers.get('content-type') || '').includes('application/json'))
      return res.status(502).json({detail:'Backend returned an unexpected response'});
    const cookies = upstream.headers.getSetCookie();
    const sessionCookies = cookies.filter(c => c.startsWith('smartbill_session='));
    if (sessionCookies.length) res.setHeader('Set-Cookie', sessionCookies);
    return res.status(upstream.status).json(await upstream.json());
  } catch {
    return res.status(502).json({detail:'Backend connection failed'});
  }
}
