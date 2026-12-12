// Login gate for the private Isomorph Part 2 story at /isomorph/automations/.
// Every file under that path goes through this check (run_worker_first in both wrangler configs),
// so the slides, images and scripts are never served without the cookie.
// The login is checked against a hash, and the cookie is signed with the GATE_KEY secret
// (set with: npx wrangler secret put GATE_KEY [-c wrangler.preview.jsonc]).

export const GATE_PATH = '/isomorph/automations';
const LOGIN_HASH = '4bb14fc4c9b1337d5d8d9a124c60bfc78a57c351bb26fada2d6699622418f3e6'; // sha256("email\npassword")
const COOKIE = 'iso_p2';
const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function sign(env) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.GATE_KEY || 'missing-key'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode('isomorph-part-2:v1')));
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function cookieOf(request) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]+)`));
  return m ? m[1] : '';
}

export async function gate(request, env) {
  const url = new URL(request.url);
  const token = await sign(env);

  if (url.pathname === `${GATE_PATH}/login`) {
    if (request.method !== 'POST') return Response.redirect(new URL(`${GATE_PATH}/`, url), 303);
    const form = await request.formData();
    const email = String(form.get('email') || '').trim().toLowerCase();
    const password = String(form.get('password') || '');
    const got = hex(await crypto.subtle.digest('SHA-256', enc.encode(`${email}\n${password}`)));
    if (!same(got, LOGIN_HASH)) return page(true, email, 401);
    return new Response(null, {
      status: 303,
      headers: {
        location: `${GATE_PATH}/`,
        'set-cookie': `${COOKIE}=${token}; Path=${GATE_PATH}; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
        'cache-control': 'no-store',
      },
    });
  }

  // the login page's own pictures are the only files served without the cookie
  if (/^\/isomorph\/automations\/login-(hopeful|sheepish)\.webp$/.test(url.pathname)) return env.ASSETS.fetch(request);

  if (!same(cookieOf(request), token)) {
    // Only the page itself shows the login; its files answer 401 so nothing leaks.
    const isPage = url.pathname === GATE_PATH || url.pathname === `${GATE_PATH}/` || url.pathname.endsWith('.html');
    return isPage ? page(false, '', 200) : new Response('Locked', { status: 401, headers: { 'cache-control': 'no-store' } });
  }
  if (url.pathname === GATE_PATH) return Response.redirect(new URL(`${GATE_PATH}/`, url), 301);
  const res = await env.ASSETS.fetch(request);
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'private, no-store');
  out.headers.set('x-robots-tag', 'noindex');
  return out;
}

const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(failed, email, status) {
  return new Response(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Private story · Isomorph Part 2 · Satyam Gopal</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400..800&family=Comic+Neue:wght@700&display=swap">
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:#2a2a5c;color:#fff;font:18px/1.5 "DM Sans",system-ui,sans-serif;display:grid;place-items:center;padding:24px;overflow-x:hidden}
.wrap{width:min(920px,100%);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,420px);gap:40px;align-items:center}
.pill{display:inline-block;background:#ffe45c;color:#14172b;font-weight:800;font-size:14px;letter-spacing:.08em;text-transform:uppercase;padding:6px 12px;border-radius:8px}
h1{font-size:clamp(32px,5vw,48px);line-height:1.08;margin:16px 0 12px;font-weight:800}
.lede{color:#c3c6e6;margin:0 0 20px;max-width:34ch}
.who{display:flex;align-items:flex-end;gap:12px}
.who img{width:180px;height:auto;display:block}
.bubble{position:relative;background:#fff;color:#14172b;border:3px solid #14172b;border-radius:22px;padding:12px 18px;font:700 20px/1.35 "Comic Neue",cursive;margin-bottom:70px}
.bubble::before{content:"";position:absolute;left:-14px;bottom:18px;border:10px solid transparent;border-right:14px solid #14172b;border-left:0}
form{background:#faf6ee;color:#14172b;border-radius:20px;padding:32px;box-shadow:0 8px 24px rgba(0,0,0,.25);display:grid;gap:16px}
form h2{margin:0;font-size:22px}
label{display:grid;gap:6px;font-weight:700;font-size:15px;color:#2b2f45}
input{font:16px "DM Sans",sans-serif;padding:12px 14px;min-height:48px;border:2px solid #d9d3c6;border-radius:12px;background:#fff;color:#14172b}
input:focus-visible{outline:none;border-color:#6a5ae0;box-shadow:0 0 0 3px rgba(106,90,224,.25)}
button{font:800 17px "DM Sans",sans-serif;min-height:52px;border:0;border-radius:999px;background:#14172b;color:#ffe45c;cursor:pointer;transition:transform .12s ease}
button:active{transform:scale(.98)}
button:focus-visible{outline:3px solid #6a5ae0;outline-offset:3px}
.err{margin:0;color:#b42318;font-weight:700;font-size:15px}
.note{margin:0;color:#6b6f8c;font-size:14px}
.in{opacity:0;transform:translateY(12px);animation:in .45s cubic-bezier(.2,.8,.2,1) forwards}
.d2{animation-delay:.12s}.d3{animation-delay:.24s}
@keyframes in{to{opacity:1;transform:none}}
.shake{animation:shake .32s ease 1}
@keyframes shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
@media (max-width:760px){.wrap{grid-template-columns:minmax(0,1fr)}.who img{width:120px}.bubble{margin-bottom:40px;font-size:18px}}
@media (prefers-reduced-motion:reduce){.in{animation:none;opacity:1;transform:none}.shake{animation:none}}
</style></head><body>
<main class="wrap">
  <section class="in">
    <span class="pill">Part 2 · Browser automations</span>
    <h1>This story is private.</h1>
    <p class="lede">Log in with the email and password you were sent to read it.</p>
    <div class="who in d2"><img src="${GATE_PATH}/login-${failed ? 'sheepish' : 'hopeful'}.webp" alt="" width="180" height="176"><p class="bubble">${failed ? 'Hmm, that didn’t match. Try again?' : 'Come on in, it’s about 8 minutes.'}</p></div>
  </section>
  <form class="in d3${failed ? ' shake' : ''}" method="post" action="${GATE_PATH}/login">
    <h2>Log in</h2>
    <label>Email<input type="email" name="email" autocomplete="username" required value="${esc(email)}" ${failed ? '' : 'autofocus'}></label>
    <label>Password<input type="password" name="password" autocomplete="current-password" required ${failed ? 'autofocus' : ''}></label>
    ${failed ? '<p class="err" role="alert">That email and password don’t match.</p>' : ''}
    <button type="submit">Open the story</button>
    <p class="note">You stay logged in on this browser for 30 days.</p>
  </form>
</main>
</body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}
