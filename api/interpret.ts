import { handleInterpret } from '../server/interpret.js';

export default {
  async fetch(request: Request) {
    if (request.method !== 'POST') {
      return Response.json({ error: '仅支持 POST 请求。' }, { status: 405, headers: { Allow: 'POST' } });
    }

    let body: unknown;
    try {
      const contentLength = Number(request.headers.get('content-length') || 0);
      if (contentLength > 12 * 1024) return Response.json({ error: '请求内容过大。' }, { status: 413 });
      body = await request.json();
    } catch {
      return Response.json({ error: '请求内容不是有效 JSON。' }, { status: 400 });
    }

    const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const result = await handleInterpret(body, forwardedFor || 'unknown');
    return Response.json(result.body, {
      status: result.status,
      headers: { 'Cache-Control': 'no-store' },
    });
  },
};
