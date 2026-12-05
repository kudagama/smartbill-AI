const BACKEND = 'https://smartbill-ai-backend.vercel.app';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const url = new URL(req.url, 'https://frontend.invalid');
  const route = url.searchParams.get('__route');
  url.searchParams.delete('__route');
  const path = '/api/' + (route || '');
  const method = req.method;
  const allowed = (method === 'GET' && (
    path === '/api/customers/search' ||
    /^\/api\/(customers|billing|complaints|services)\/DEMO-ACC-\d{6}$/.test(path)
  )) || (method === 'POST' && path === '/api/ai/ask');
  if (!allowed) return res.status(404).json({detail:'Not found'});
  const authorization = req.headers.authorization;
  if (typeof authorization !== 'string' || !/^Bearer \S+$/.test(authorization))
    return res.status(401).json({detail:'API token required'});
  const oidc = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (typeof oidc !== 'string' || !oidc)
    return res.status(503).json({detail:'Server OIDC unavailable'});
  try {
    const headers = {authorization, 'x-vercel-trusted-oidc-idp-token': oidc, accept:'application/json'};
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
    return res.status(upstream.status).json(await upstream.json());
  } catch {
    return res.status(502).json({detail:'Backend connection failed'});
  }
}
