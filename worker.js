// Cloudflare Worker for iamsatyam.com. Static files are served as before; this adds /api/visitors
// and forwards the retired v1 case study addresses (/work/*).
// The count lives in one Durable Object, so every visit is counted exactly once with no race.
// GET returns the count; POST (sent once per browser by assets/rail.js) adds one first.
import { DurableObject } from 'cloudflare:workers';
import { gate, GATE_PATH } from './gate.js';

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
    // Private Isomorph Part 2 story: login first (gate.js). /isomorph/case-study/part2/ is a second address for it.
    if (/^\/isomorph\/case-study\/part-?2(\/.*)?$/.test(pathname)) return Response.redirect(new URL(`${GATE_PATH}/`, request.url), 301);
    if (pathname === GATE_PATH || pathname.startsWith(`${GATE_PATH}/`)) return gate(request, env);
    // v1 case study pages are gone: send old links to the matching case study on the homepage.
    if (pathname.startsWith('/work/')) {
      const slug = pathname.match(/^\/work\/(zorro|jumbo)(?:\.html)?\/?$/)?.[1];
      return Response.redirect(new URL(slug ? `/#${slug}` : '/', request.url), 301);
    }
    if (pathname === '/api/visitors') {
      if (request.method !== 'GET' && request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'GET, POST' } });
      const counter = env.VISITORS.get(env.VISITORS.idFromName('site'));
      const n = await counter.read(request.method === 'POST');
      return Response.json({ visitors: n + HEAD_START }, { headers: { 'cache-control': 'no-store' } });
    }
    return env.ASSETS.fetch(request);
  },
};
