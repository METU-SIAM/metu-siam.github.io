// Turns the map files (scripts/build-map.py) into arrays for the graphics card. All places are in metres from the building of
// the institute: x to the east, y to the north, z up. The far map lies on the round earth, the near one on a plane.
export const LAT = 39.8935946, LON = 32.7778859, EARTH = 6371000;
export type World = { land: number[][]; turkey: number[][]; places: number[] };
export type Metu = { roads: number[][]; home: number[]; buildings: number[][]; paths: number[][]; woods: number[][]; water: number[][]; outline: number[]; names: [string, number, number][] };
type P2 = [number, number];
const rad = Math.PI / 180, S0 = Math.sin(LAT * rad), C0 = Math.cos(LAT * rad);

export const unpack = (v: number[], k: number, from = 0): P2[] => { const o: P2[] = []; let x = 0, y = 0; for (let i = from; i < v.length; i += 2) o.push([(x += v[i]) / k, (y += v[i + 1]) / k]); return o; };
export const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const bell = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28319 * r());
export function onEarth(lon: number, lat: number): [number, number, number] {
  const l = (lon - LON) * rad, s = Math.sin(lat * rad), c = Math.cos(lat * rad), cl = Math.cos(l);
  return [EARTH * c * Math.sin(l), EARTH * (C0 * s - S0 * c * cl), EARTH * (S0 * s + C0 * c * cl - 1)];
}

/** Dots: x, y, z, size in metres, brightness, tint. */
export const DOT = 6;
const segments = (out: number[], p: number[][], light: number) => { for (let i = 1; i < p.length; i++) out.push(p[i - 1][0], p[i - 1][1], p[i - 1][2] ?? 0, light, p[i][0], p[i][1], p[i][2] ?? 0, light); };

export function world(w: World) {
  const coast: number[] = [], border: number[] = [], dots: number[] = [], r = rng(4);
  for (const ring of w.land) segments(coast, unpack(ring, 100).map(([a, b]) => onEarth(a, b)), 1);
  for (const ring of w.turkey) segments(border, unpack(ring, 100).map(([a, b]) => onEarth(a, b)), 1);
  for (let i = 0; i < w.places.length; i += 3) { // a city is a cloud of lights: more people, more lights, and wider
    const lon = w.places[i] / 100, lat = w.places[i + 1] / 100, pop = 10 ** (w.places[i + 2] / 10), n = Math.max(1, Math.round(Math.sqrt(pop) / 130)), wide = 0.0011 * Math.sqrt(pop) ** 0.72;
    for (let k = 0; k < n; k++) { const a = bell(r) * wide * (k ? 1 : 0), b = bell(r) * wide * (k ? 1 : 0); dots.push(...onEarth(lon + a / Math.cos(lat * rad), lat + b), 5200 + 5200 * r(), Math.min(1, 0.32 + Math.log10(pop) / 11) * (0.55 + 0.45 * r()), r()); }
  }
  // Land and sea as a picture, for the ground of the globe
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 2048, 1024); g.fillStyle = "#fff"; g.beginPath();
  for (const ring of w.land) { unpack(ring, 100).forEach(([a, b], i) => (i ? g.lineTo : g.moveTo).call(g, ((a + 180) / 360) * 2048, ((90 - b) / 180) * 1024)); g.closePath(); } g.fill("evenodd");
  return { coast: new Float32Array(coast), border: new Float32Array(border), lights: new Float32Array(dots), land: c };
}

const inside = (x: number, y: number, p: P2[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
function along(p: P2[], step: number, put: (x: number, y: number, dx: number, dy: number) => void) { let left = step / 2; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], l = Math.hypot(dx, dy); let at = left; for (; at < l; at += step) put(p[i - 1][0] + (dx * at) / l, p[i - 1][1] + (dy * at) / l, dx / l, dy / l); left = at - l; } }
/** Cuts a simple polygon into triangles by its ears. */
export function ears(p: P2[]): number[] {
  const n = p.length, idx = Array.from({ length: n }, (_, i) => i), area = p.reduce((s, q, i) => { const t = p[(i + 1) % n]; return s + q[0] * t[1] - t[0] * q[1]; }, 0); if (area < 0) idx.reverse();
  const out: number[] = [], turn = (a: P2, b: P2, c: P2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = n * n; idx.length > 3 && guard > 0; guard--) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) { const u = idx[(i + idx.length - 1) % idx.length], v = idx[i], w = idx[(i + 1) % idx.length], a = p[u], b = p[v], c = p[w]; if (turn(a, b, c) <= 0) continue; if (idx.some((k) => k !== u && k !== v && k !== w && turn(a, b, p[k]) >= 0 && turn(b, c, p[k]) >= 0 && turn(c, a, p[k]) >= 0)) continue; out.push(u, v, w); idx.splice(i, 1); cut = true; break; }
    if (!cut) break;
  }
  if (idx.length === 3) out.push(...idx); return out;
}
export const FLOOR = 3.5;

export function metu(m: Metu) {
  const streets: number[] = [], lamps: number[] = [], ways: number[] = [], near: number[] = [], trees: number[] = [], edge: number[] = [], shore: number[] = [], walls: number[] = [], r = rng(9);
  for (const v of m.roads) { const p = unpack(v, 1, 1), k = v[0]; segments(streets, p, 0.35 + 0.22 * k); along(p, [120, 90, 70, 55][k], (x, y, dx, dy) => { const s = (r() < 0.5 ? -1 : 1) * (4 + 4 * k); lamps.push(x - dy * s, y + dx * s, 8, 13 + 4 * k, 0.45 + 0.17 * k, r()); }); }
  const outline = unpack(m.outline, 1); segments(edge, outline, 1);
  for (const v of m.water) segments(shore, unpack(v, 1), 1);
  for (const v of m.paths) { const p = unpack(v, 1, 1), car = v[0] === 1; segments(ways, p, car ? 0.75 : 0.3); along(p, car ? 32 : 26, (x, y, dx, dy) => { const s = r() < 0.5 ? -1 : 1; near.push(x - dy * s * (car ? 4.5 : 1.6), y + dx * s * (car ? 4.5 : 1.6), car ? 7 : 4, car ? 1.5 : 0.9, car ? 1 : 0.55, r()); }); }
  const boxes = m.buildings.map((v) => { const p = unpack(v, 10, 1); return { p, h: v[0] / 10, x0: Math.min(...p.map((q) => q[0])) - 3, x1: Math.max(...p.map((q) => q[0])) + 3, y0: Math.min(...p.map((q) => q[1])) - 3, y1: Math.max(...p.map((q) => q[1])) + 3 }; }), home = unpack(m.home, 10);
  const tree = (x: number, y: number) => { const h = 5 + 6 * r(); if (Math.hypot(x, y) < 34 || boxes.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1)) return; const n = Math.hypot(x, y) < 420 ? 60 : 6; for (let k = 0; k < n; k++) { const t = r(), a = r() * 6.2832, w = (1 - t) * h * 0.27 * Math.sqrt(r()); trees.push(x + Math.cos(a) * w, y + Math.sin(a) * w, 1 + t * h, n > 6 ? 0.42 : 1.7, (0.35 + 0.65 * r() * (0.4 + 0.6 * t)) * (n > 6 ? 0.36 : 1), r()); } }; // pines, as cones of dots
  for (const v of m.woods) { const p = unpack(v, 1), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, n = Math.min(2600, (w * h) / 330); for (let i = 0; i < n; i++) { const x = x0 + r() * w, y = y0 + r() * h; if (inside(x, y, p)) tree(x, y); } }
  for (let i = 0; i < 520; i++) { const a = r() * 6.2832, d = 36 + 190 * Math.sqrt(r()), x = Math.cos(a) * d, y = Math.sin(a) * d; if (!m.paths.some((v) => { let px = v[1], py = v[2], close = false; for (let k = 3; k < v.length && !close; k += 2) { const dx = v[k], dy = v[k + 1], t = Math.max(0, Math.min(1, ((x - px) * dx + (y - py) * dy) / (dx * dx + dy * dy || 1))); close = Math.hypot(x - px - dx * t, y - py - dy * t) < 6; px += dx; py += dy; } return close; })) tree(x, y); } // some around the institute, where the map shows none
  // Walls and roofs: place, normal, metres along the wall, height of the wall, which building
  const raise = (p: P2[], h: number, id: number) => {
    if (p.length > 1 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 0.01) p = p.slice(0, -1);
    const n = p.length, area = p.reduce((s, q, i) => { const t = p[(i + 1) % n]; return s + q[0] * t[1] - t[0] * q[1]; }, 0); if (area < 0) p = p.slice().reverse(); let run = 0;
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue; const nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, v = (q: P2, z: number, u: number) => walls.push(q[0], q[1], z, nx, ny, 0, u, l, id); const s = id === 0 ? 0 : run; v(a, 0, s); v(b, 0, s + l); v(b, h, s + l); v(a, 0, s); v(b, h, s + l); v(a, h, s); run += l; }
    for (const k of ears(p)) walls.push(p[k][0], p[k][1], h, 0, 0, 1, 0, 0, id);
  };
  raise(home, 3 * FLOOR + 0.6, 0);
  boxes.forEach((b, i) => { const big = Math.max(b.x1 - b.x0, b.y1 - b.y0); raise(b.p, b.h || (big < 14 ? 4 : big > 45 ? 3 * FLOOR : 2 * FLOOR), 1 + i); });
  const f = (a: number[]) => new Float32Array(a);
  return { streets: f(streets), lamps: f(lamps), ways: f(ways), near: f(near), trees: f(trees), edge: f(edge), shore: f(shore), walls: f(walls), names: m.names };
}
