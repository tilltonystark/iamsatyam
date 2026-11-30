// node sample.mjs <spec.json>  → writes timeline JSON (schema vizually.motion-timeline/1)
// Samples a frame-pure seek(t) page; records every inline-style property and SVG attribute that changes over time,
// then turns each into keyframes (numbers: RDP-simplified linear keys; colours/strings: step keys at change points).
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); import fs from 'fs';
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const FPS = spec.sampleFps || 30;
const b = await chromium.launch();
const p = await b.newPage({ viewport: spec.viewport || { width: 1600, height: 1000 } });
await p.goto('file://' + spec.html + (spec.query || '?render=1'));
await p.evaluate(() => document.fonts.ready);
if (spec.init) await p.evaluate(spec.init);
const r = await p.evaluate(([root, FPS, DUR, seekExpr]) => {
  const seek = eval(seekExpr);
  const R = document.querySelector(root);
  const els = [R, ...R.querySelectorAll('*')].filter(e => !['SCRIPT', 'STYLE', 'DEFS', 'defs', 'linearGradient', 'stop', 'clipPath'].includes(e.tagName));
  const SK = ['class', 'id', 'data-n', 'data-id', 'xmlns', 'aria-hidden', 'role', 'tabindex'];
  const read = e => { const o = {}; for (const a of e.attributes) { if (SK.includes(a.name)) continue;
      if (a.name === 'style') { for (const decl of a.value.split(/;(?![^(]*\))/)) { const j = decl.indexOf(':'); if (j < 0) continue; o['style:' + decl.slice(0, j).trim()] = decl.slice(j + 1).trim(); } }
      else o['attr:' + a.name] = a.value; } return o; };
  const N = Math.round(DUR * FPS);
  const hist = els.map(() => ({})); // key -> [[frame,value]] change events
  const prev = els.map(() => ({}));
  els.forEach(e => { if (e.style && e.getAttribute('style') != null) e.style.cssText = e.style.cssText; });
  seek(DUR / 2); seek(0); // warm-up so authored styles are re-serialized the same way as every later frame
  for (let f = 0; f <= N; f++) {
    seek(f / FPS);
    els.forEach((e, i) => { const cur = read(e), pv = prev[i];
      const keys = new Set([...Object.keys(cur), ...Object.keys(pv)]);
      for (const k of keys) { const v = cur[k] ?? ''; if (f === 0 || v !== (pv[k] ?? '')) (hist[i][k] ||= []).push([f, v]); }
      prev[i] = cur; });
  }
  const path = e => { const q = []; while (e !== R) { q.unshift([...e.parentElement.children].indexOf(e)); e = e.parentElement; } return q.join('.') || 'root'; };
  const out = [];
  els.forEach((e, i) => { const h = {}; for (const [k, ev] of Object.entries(hist[i])) if (ev.length > 1) h[k] = ev;
    if (Object.keys(h).length) out.push({ path: path(e), tag: e.tagName.toLowerCase(), id: e.id || undefined,
      name: e.getAttribute('data-n') || e.getAttribute('aria-label') || undefined, cls: (e.getAttribute('class') || '') || undefined,
      text: (e.children.length === 0 && e.textContent.trim()) ? e.textContent.trim().slice(0, 40) : undefined, h }); });
  return { N, tracks: out, count: els.length };
}, [spec.root, FPS, spec.duration, spec.seek || 'window.seek']);
await b.close();

const r3 = v => Math.round(v * 1000) / 1000;
function rdp(pts, eps) { if (pts.length < 3) return pts; const a = pts[0], z = pts[pts.length - 1]; let dm = 0, im = 0;
  for (let i = 1; i < pts.length - 1; i++) { const t = (pts[i][0] - a[0]) / (z[0] - a[0] || 1), d = Math.abs(pts[i][1] - (a[1] + (z[1] - a[1]) * t)); if (d > dm) { dm = d; im = i; } }
  return dm > eps ? [...rdp(pts.slice(0, im + 1), eps).slice(0, -1), ...rdp(pts.slice(im), eps)] : [a, z]; }
const normInset = v => typeof v === 'string' ? v.replace(/inset\(([^)]*?)(\s+round\s+[^)]*)?\)/g, (_, a, rd) => { const p = a.trim().split(/\s+/);
  const q = p.length === 1 ? [p[0], p[0], p[0], p[0]] : p.length === 2 ? [p[0], p[1], p[0], p[1]] : p.length === 3 ? [p[0], p[1], p[2], p[1]] : p;
  return `inset(${q.join(' ')}${rd || ''})`; }) : v;
const full = ev => { const s = []; let j = 0; for (let f = 0; f <= r.N; f++) { while (j + 1 < ev.length && ev[j + 1][0] <= f) j++; s.push(normInset(ev[j][1])); } return s; };
// transform → channels
function tf(str) { const c = {}; let m; const re = /(\w+)\(([^)]*)\)/g;
  while ((m = re.exec(str))) { const a = m[2].split(/[,\s]+/).filter(Boolean).map(parseFloat);
    if (m[1] === 'translate') { c.x = a[0]; c.y = a[1] ?? 0; } else if (m[1] === 'translateX') c.x = a[0]; else if (m[1] === 'translateY') c.y = a[0];
    else if (m[1] === 'scale') { c.scaleX = a[0]; c.scaleY = a[1] ?? a[0]; } else if (m[1] === 'scaleX') c.scaleX = a[0]; else if (m[1] === 'scaleY') c.scaleY = a[0];
    else if (m[1] === 'rotate') c.rotate = a[0]; else if (m[1] === 'translate3d') { c.x = a[0]; c.y = a[1]; } else c['raw_' + m[1]] = m[2]; }
  return c; }
const REST = { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 };
const EPS = { x: .1, y: .1, scaleX: .002, scaleY: .002, rotate: .1, opacity: .005 };
const numRe = /^(-?[\d.]+(?:e-?\d+)?)(px|deg|%|)$/;
function chan(series, eps) { const pts = series.map((v, f) => [f / FPS, v]); return rdp(pts, eps).map(([t, v]) => [r3(t), r3(v)]); }
function stepKeys(series) { const k = []; series.forEach((v, f) => { if (!k.length || k[k.length - 1][1] !== v) k.push([r3(f / FPS), v]); }); return k; }
const tracks = r.tracks.map(tr => { const props = {};
  for (const [k, ev] of Object.entries(tr.h)) { const s = full(ev); const name = k.replace(/^style:/, '').replace(/^attr:/, '@');
    if (name === 'transform' || name === '@transform') {
      const C = s.map(tf); const keys = new Set(C.flatMap(Object.keys));
      for (const ch of keys) { if (ch.startsWith('raw_')) { props[name + '.' + ch.slice(4)] = { type: 'step', keys: stepKeys(C.map(c => c[ch] ?? '')) }; continue; }
        const vs = C.map(c => c[ch] ?? REST[ch]); if (vs.every(v => Math.abs(v - vs[0]) < 1e-6)) continue;
        props[ch] = { type: 'linear', unit: ch === 'rotate' ? 'deg' : ch.startsWith('scale') ? '' : 'px', keys: chan(vs, EPS[ch] ?? .1) }; }
      continue; }
    const nonEmpty = s.filter(v => v !== '');
    if (!nonEmpty.length) continue;
    const NUMS = /-?\d*\.?\d+(?:e-?\d+)?/g;
    const tpl = v => v === '' ? '' : v.replace(NUMS, '{}');
    const T0 = tpl(nonEmpty[0]);
    if (name === 'z-index' || name === 'visibility' || name === 'display') { props[name] = { type: 'step', keys: stepKeys(s) }; continue; }
    if (T0.includes('{}') && nonEmpty.every(v => tpl(v) === T0)) {
      // same shape, numbers change: one linear channel per number slot; '' = property unset (null key)
      const nums = s.map(v => v === '' ? null : (v.match(NUMS) || []).map(Number));
      const slots = nums.find(Boolean).length; const times = new Set([0, r.N]);
      // split into runs of set / unset frames
      let f = 0; while (f <= r.N) { let g = f; while (g + 1 <= r.N && (nums[g + 1] === null) === (nums[f] === null)) g++;
        times.add(f); times.add(g);
        if (nums[f] !== null) for (let k = 0; k < slots; k++) { const vs = []; for (let q = f; q <= g; q++) vs.push(nums[q][k]);
          const rng = Math.max(...vs) - Math.min(...vs); if (rng < 1e-9) continue;
          const eps = /opacity/.test(name) ? .005 : Math.max(rng / 500, 1e-4);
          rdp(vs.map((v, i) => [f + i, v]), eps).forEach(([fr]) => times.add(fr)); }
        f = g + 1; }
      const fr = [...times].sort((a, b) => a - b);
      const keys = fr.map(q => [r3(q / FPS), nums[q] === null ? null : (slots === 1 && T0 === '{}' ? r3(nums[q][0]) : nums[q].map(r3))]);
      if (keys.every(k => JSON.stringify(k[1]) === JSON.stringify(keys[0][1]))) continue;
      const unit = T0.match(/^\{\}(px|deg|%)?$/);
      props[name] = unit ? { type: 'linear', unit: unit[1] || '', keys } : { type: 'linear-template', template: T0, keys };
    } else { const k2 = stepKeys(s); if (k2.length > 1) props[name] = { type: 'step', keys: k2 }; } }
  return { path: tr.path, tag: tr.tag, id: tr.id, name: tr.name, class: tr.cls, text: tr.text, props }; }).filter(t => Object.keys(t.props).length);
const doc = { schema: 'vizually.motion-timeline/1', motion: spec.motion, project: spec.project, source: spec.source, figma: spec.figma,
  size: spec.size, fps: spec.fps || 60, duration: spec.duration, loop: spec.loop ?? true, sampledAt: FPS,
  notes: spec.notes, howToRead: 'Each track is one element, addressed by its child-index path under the root (and id/class/name when present). props: transform split into x/y (px), scaleX/scaleY, rotate (deg); other keys are CSS properties set inline, or @attr for SVG/HTML attributes. "linear" keys are [time s, value] to interpolate linearly (simplified from 30 fps samples, error under ~0.1 px); "step" keys hold the value from that time until the next key. "linear-template" keys hold an array of numbers that fill the {} slots of template in order (e.g. clip-path inset, rgb colours, box-shadow). A null value means the property is not set (element at its CSS default) from that time.',
  root: spec.root, tracks };
fs.writeFileSync(spec.out, JSON.stringify(doc, null, 1));
console.log(spec.motion, 'elements', r.count, 'animated', tracks.length, 'bytes', fs.statSync(spec.out).size);
