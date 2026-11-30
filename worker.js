// Cloudflare Worker for iamsatyam.com. Static files are served as before; this only adds /api/visitors.
// The count lives in one Durable Object, so every visit is counted exactly once with no race.
// GET returns the count; POST (sent once per browser by assets/rail.js) adds one first.
import { DurableObject } from 'cloudflare:workers';

const HEAD_START = 800; // the site shows visitors counted from Nov 2026 plus 800

export class Visitors extends DurableObject {
  async read(add) {
    let n = (await this.ctx.storage.get('count')) ?? 0;
    if (add) { n += 1; await this.ctx.storage.put('count', n); }
    return n;
  }
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/visitors') {
      if (request.method !== 'GET' && request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'GET, POST' } });
      const counter = env.VISITORS.get(env.VISITORS.idFromName('site'));
      const n = await counter.read(request.method === 'POST');
      return Response.json({ visitors: n + HEAD_START }, { headers: { 'cache-control': 'no-store' } });
    }
    return env.ASSETS.fetch(request);
  },
};
