/**
 * The opening film's envelope, continued in 3D — run once per film:
 *
 *   node scripts/film-envelope.mjs <last-frame.png>
 *
 *   <last-frame.png>   the film's very last frame, at its own size (16:9)
 *        ↓
 *   public/video/envelope-flap.webp          the closed flap, exactly as filmed
 *   public/video/envelope-flap-inside.webp   its inside: the same paper, plain
 *   public/video/envelope-under.webp         what it covers: the envelope's paper, continued
 *                                            under it and over its shadow on the envelope
 *   public/video/champagne-ribbon-opening-end.webp   the last frame itself
 *   (+ the camera and the envelope's pose, printed: the numbers in invitation.css)
 *
 * Everything is in the film's reference frame: 1280 × 720 units across the frame. The
 * envelope's corners, the flap's outline and the ribbon near it were traced by hand on
 * this film's last frame (below); a different film needs them traced again.
 *
 * 1. The camera: a CSS perspective and a pose (translate, rotateX/Y/Z) of a W × H sheet,
 *    fitted so the sheet's corners land on the envelope's corners.
 * 2. The textures, in the sheet's own coordinates (one texel per unit, from the hinge down):
 *    the frame is sampled through that camera, so the 3D flap starts as the frame itself.
 *    The paper under the flap is a harmonic fill of the paper around it (the ribbon is
 *    never painted over), starting from a smooth fit of the envelope's light.
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'video');

/* ── Traced on the last frame (reference units) ───────────────────────────── */

/** The envelope's corners. */
const CORNERS = { tl: [150.5, 167.5], tr: [1051, 113], br: [1207, 605], bl: [113.5, 686] };
/** The flap's paper edge, from the top-left corner round its point to the top-right corner. */
const FLAP_OUTLINE = [
  [150.5, 167.5], [148.5, 203], [325, 293], [385, 326], [445, 356.3], [505, 387.4], [565, 417.5], [600, 432.5],
  [620, 437], [640, 437], [660, 434], [680, 429], [700, 415], [720, 400.8], [760, 370], [800, 342.3], [840, 313.6],
  [880, 285], [920, 253.2], [1062.5, 149], [1051, 113],
];
/** Ribbon near the flap — never painted over. */
const RIBBON_OUTLINES = [
  // the band passing just under the flap's point (its upper edge)
  [[505, 474], [525, 465], [540, 456], [560, 445], [572, 441], [585, 440], [600, 446], [620, 455], [640, 467], [660, 481], [680, 495], [700, 520], [480, 520]],
  // the forked end of the left tail, whose tip rests on the flap's edge
  [[250, 346], [290, 353], [330, 344], [360, 338], [380, 334], [390, 329.5], [393.5, 331.5], [388, 346], [379, 361], [369, 377], [356, 394], [349, 401], [353, 404], [391, 424], [411, 447], [380, 470], [250, 470]],
];

/** Texture height (units from the hinge down): the flap and its shadow, with room to spare. */
const TEX_HEIGHT = 500;
/** How far around the flap the paper under it is continued (it covers the flap's shadow). */
const MARGIN = 54;

/* ── 1. The camera ─────────────────────────────────────────────────────────── */

const rad = (d) => (d * Math.PI) / 180;

/** CSS: perspective P (origin at the frame's centre); translate3d(X, Y, 0) rotateX rotateY rotateZ. */
function project(p, [x, y, z = 0]) {
  let [a, b, c] = [x * Math.cos(rad(p.rz)) - y * Math.sin(rad(p.rz)), x * Math.sin(rad(p.rz)) + y * Math.cos(rad(p.rz)), z];
  [a, c] = [a * Math.cos(rad(p.ry)) + c * Math.sin(rad(p.ry)), -a * Math.sin(rad(p.ry)) + c * Math.cos(rad(p.ry))];
  [b, c] = [b * Math.cos(rad(p.rx)) - c * Math.sin(rad(p.rx)), b * Math.sin(rad(p.rx)) + c * Math.cos(rad(p.rx))];
  a += p.X;
  b += p.Y;
  const k = p.P / (p.P - c);
  return [a * k + 640, b * k + 360];
}

const KEYS = ['P', 'X', 'Y', 'rx', 'ry', 'rz', 'W', 'H'];
const toPose = (v) => Object.fromEntries(KEYS.map((k, i) => [k, v[i]]));

function cornerError(v) {
  const p = toPose(v);
  if (p.P < 200) return 1e9;
  const local = { tl: [-p.W / 2, -p.H / 2], tr: [p.W / 2, -p.H / 2], br: [p.W / 2, p.H / 2], bl: [-p.W / 2, p.H / 2] };
  let e = 0;
  for (const k of Object.keys(CORNERS)) {
    const [x, y] = project(p, local[k]);
    e += (x - CORNERS[k][0]) ** 2 + (y - CORNERS[k][1]) ** 2;
  }
  return e;
}

function nelderMead(f, x0, step, iterations = 20000) {
  const n = x0.length;
  let s = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + step[j] : v)))].map((x) => ({ x, f: f(x) }));
  for (let it = 0; it < iterations; it++) {
    s.sort((a, b) => a.f - b.f);
    const c = Array(n).fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) c[j] += s[i].x[j] / n;
    const w = s[n];
    const at = (t) => c.map((v, j) => v + t * (w.x[j] - v));
    const r = at(-1);
    const fr = f(r);
    if (fr < s[0].f) {
      const e = at(-2);
      const fe = f(e);
      s[n] = fe < fr ? { x: e, f: fe } : { x: r, f: fr };
    } else if (fr < s[n - 1].f) s[n] = { x: r, f: fr };
    else {
      const k = at(0.5);
      const fk = f(k);
      if (fk < w.f) s[n] = { x: k, f: fk };
      else s = s.map((p, i) => (i ? p.x.map((v, j) => s[0].x[j] + 0.5 * (v - s[0].x[j])) : p.x)).map((x) => ({ x, f: f(x) }));
    }
  }
  s.sort((a, b) => a.f - b.f);
  return s[0];
}

function fitCamera() {
  let best = null;
  for (const P0 of [800, 1200, 1600, 2400, 3500]) {
    for (const rx0 of [20, 35, 50]) {
      const r = nelderMead(cornerError, [P0, 0, 40, rx0, 0, -3, 1000, 600], [200, 30, 30, 8, 4, 2, 100, 80]);
      const r2 = nelderMead(cornerError, r.x, [50, 5, 5, 2, 1, 0.5, 20, 20]);
      if (!best || r2.f < best.f) best = r2;
    }
  }
  return { pose: toPose(best.x), error: best.f };
}

/** Homography from four correspondences (h33 = 1). */
function homography(src, dst) {
  const M = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  const h = solve(M);
  return ([x, y]) => {
    const w = h[6] * x + h[7] * y + 1;
    return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
  };
}

/** Gaussian elimination on an augmented matrix (rows of n coefficients + 1 value). */
function solve(M) {
  const n = M.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

/* ── 2. Shapes on the sheet ───────────────────────────────────────────────── */

function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

function distanceToEdges(points, x, y, closed = true) {
  let d = Infinity;
  const start = closed ? 0 : 1;
  for (let i = start; i < points.length; i++) {
    const [ax, ay] = points[i === 0 ? points.length - 1 : i - 1];
    const [bx, by] = points[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    d = Math.min(d, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return d;
}

/** Signed distance to a polygon's outline: > 0 inside. */
const signedDistance = (poly, x, y) => (inside(poly, x, y) ? 1 : -1) * distanceToEdges(poly, x, y);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));

/* ── 3. The textures ──────────────────────────────────────────────────────── */

async function main() {
  const input = process.argv[2];
  if (!input) {
    console.error('usage: node scripts/film-envelope.mjs <last-frame.png>');
    process.exit(1);
  }

  const { pose, error } = fitCamera();
  const { W, H } = pose;
  const sheetCorners = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]];
  const toFrame = (p) => project(pose, p);
  const toSheet = homography(sheetCorners.map(toFrame), sheetCorners);

  const flap = FLAP_OUTLINE.map((p) => toSheet(p).map((v) => +v.toFixed(2)));
  const flapEdges = flap.slice(0, -1); // the hinge (top edge) is not a visible edge
  const ribbons = RIBBON_OUTLINES.map((poly) => poly.map(toSheet));
  const ribbonDistance = (x, y) => Math.max(...ribbons.map((p) => signedDistance(p, x, y)));

  const { data: frame, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const FW = info.width;
  const FH = info.height;
  const scale = FW / 1280; // frame pixels per unit
  const sample = (rx, ry) => {
    const x = rx * scale - 0.5;
    const y = ry * scale - 0.5;
    const x0 = Math.max(0, Math.min(FW - 2, Math.floor(x)));
    const y0 = Math.max(0, Math.min(FH - 2, Math.floor(y)));
    const fx = clamp01(x - x0);
    const fy = clamp01(y - y0);
    const px = (xx, yy, c) => frame[(yy * FW + xx) * 3 + c];
    return [0, 1, 2].map(
      (c) =>
        (px(x0, y0, c) * (1 - fx) + px(x0 + 1, y0, c) * fx) * (1 - fy) +
        (px(x0, y0 + 1, c) * (1 - fx) + px(x0 + 1, y0 + 1, c) * fx) * fy,
    );
  };

  const TW = Math.round(W);
  const TH = TEX_HEIGHT;
  const N = TW * TH;
  const texel = (i, j) => [-W / 2 + i + 0.5, -H / 2 + j + 0.5];

  // a. The frame, seen on the sheet.
  const rect = new Float32Array(N * 3);
  for (let j = 0; j < TH; j++) {
    for (let i = 0; i < TW; i++) rect.set(sample(...toFrame(texel(i, j))), (j * TW + i) * 3);
  }

  // b. The envelope's light: a cubic surface fitted (robustly) to clean paper — the flap and
  //    the envelope around it, away from the flap's edge shadow and the ribbon.
  const features = (x, y) => {
    const u = x / 500;
    const v = (y + 120) / 250;
    return [1, u, v, u * u, u * v, v * v, u * u * u, u * u * v, u * v * v, v * v * v];
  };
  const K = 10;
  const samples = [];
  for (let j = 0; j < TH; j += 2) {
    for (let i = 0; i < TW; i += 2) {
      const [x, y] = texel(i, j);
      if (Math.abs(x) > W / 2 - 12 || y < -H / 2 + 6) continue;
      if (distanceToEdges(flapEdges, x, y, false) < 22 || ribbonDistance(x, y) > -12) continue;
      const k = (j * TW + i) * 3;
      const [r, g, b] = [rect[k], rect[k + 1], rect[k + 2]];
      if (0.299 * r + 0.587 * g + 0.114 * b < 190 || r - b > 48) continue; // ribbon, shadow
      samples.push([x, y, r, g, b]);
    }
  }
  let coef = null;
  let weights = samples.map(() => 1);
  for (let pass = 0; pass < 4; pass++) {
    const ATA = Array.from({ length: K }, () => new Float64Array(K));
    const ATb = [0, 1, 2].map(() => new Float64Array(K));
    samples.forEach(([x, y, r, g, b], n) => {
      const f = features(x, y);
      const w = weights[n];
      for (let a = 0; a < K; a++) {
        for (let c = 0; c < K; c++) ATA[a][c] += w * f[a] * f[c];
        ATb[0][a] += w * f[a] * r;
        ATb[1][a] += w * f[a] * g;
        ATb[2][a] += w * f[a] * b;
      }
    });
    coef = [0, 1, 2].map((c) => solve(ATA.map((row, a) => [...row, ATb[c][a]])));
    const residuals = samples.map(([x, y, r, g, b]) => {
      const f = features(x, y);
      return Math.abs([r, g, b].reduce((s, v, c) => s + v - f.reduce((t, fv, k) => t + fv * coef[c][k], 0), 0) / 3);
    });
    const median = [...residuals].sort((a, b) => a - b)[Math.floor(residuals.length / 2)] || 1;
    weights = residuals.map((e) => 1 / (1 + (e / (2.5 * median)) ** 2));
  }
  const light = (x, y) => {
    const f = features(x, y);
    return coef.map((cf) => f.reduce((t, fv, k) => t + fv * cf[k], 0));
  };

  // c. Under the flap: a harmonic (Laplace) fill over the flap and a margin around it,
  //    anchored to the real paper beyond — so its edge has nothing to show against.
  //    The ribbon is a wall (never sampled).
  const region = new Uint8Array(N);
  const wall = new Uint8Array(N);
  const fill = new Float32Array(N * 3);
  for (let j = 0; j < TH; j++) {
    for (let i = 0; i < TW; i++) {
      const n = j * TW + i;
      const [x, y] = texel(i, j);
      if (ribbonDistance(x, y) > -1) {
        wall[n] = 1;
        continue;
      }
      const inRegion = signedDistance(flap, x, y) > -MARGIN && j > 2 && i > 2 && i < TW - 3;
      region[n] = inRegion ? 1 : 0;
      const f = light(x, y);
      for (let c = 0; c < 3; c++) fill[n * 3 + c] = inRegion ? f[c] : rect[n * 3 + c];
    }
  }
  for (let it = 0; it < 900; it++) {
    const omega = it < 850 ? 1.9 : 1; // over-relaxation, then a few plain passes
    for (let j = 1; j < TH - 1; j++) {
      for (let i = 1; i < TW - 1; i++) {
        const n = j * TW + i;
        if (!region[n]) continue;
        let count = 0;
        const acc = [0, 0, 0];
        for (const m of [n - 1, n + 1, n - TW, n + TW]) {
          if (wall[m]) continue;
          count++;
          for (let c = 0; c < 3; c++) acc[c] += fill[m * 3 + c];
        }
        if (!count) continue;
        for (let c = 0; c < 3; c++) {
          const k = n * 3 + c;
          fill[k] += omega * (acc[c] / count - fill[k]);
        }
      }
    }
  }

  // d. Write them (the inside is drawn upside down: that face is turned over).
  const front = Buffer.alloc(N * 4);
  const back = Buffer.alloc(N * 4);
  const under = Buffer.alloc(N * 4);
  for (let j = 0; j < TH; j++) {
    for (let i = 0; i < TW; i++) {
      const [x, y] = texel(i, j);
      const n = j * TW + i;
      const k = n * 3;
      const o = n * 4;
      const inFlap = signedDistance(flap, x, y);
      const ribbon = ribbonDistance(x, y);
      const aFront = clamp01(inFlap + 0.5) * clamp01(0.5 - ribbon / 1.5);
      front.set([byte(rect[k]), byte(rect[k + 1]), byte(rect[k + 2]), byte(aFront * 255)], o);
      const aUnder = clamp01((inFlap + MARGIN) / 8) * clamp01(0.5 - (ribbon + 1) / 1.5);
      under.set([byte(fill[k]), byte(fill[k + 1]), byte(fill[k + 2]), byte(aUnder * 255)], o);
      const [xm, ym] = texel(i, TH - 1 - j);
      const paper = light(xm, ym);
      back.set([byte(paper[0] * 0.985), byte(paper[1] * 0.985), byte(paper[2] * 0.985), byte(clamp01(signedDistance(flap, xm, ym) + 0.5) * 255)], o);
    }
  }

  await mkdir(OUT_DIR, { recursive: true });
  const raw = { raw: { width: TW, height: TH, channels: 4 } };
  const webp = { quality: 90, alphaQuality: 100, effort: 6, smartSubsample: true };
  for (const [name, pixels] of [['envelope-flap', front], ['envelope-flap-inside', back], ['envelope-under', under]]) {
    await writeFile(path.join(OUT_DIR, `${name}.webp`), await sharp(pixels, raw).webp(webp).toBuffer());
  }
  await writeFile(
    path.join(OUT_DIR, 'champagne-ribbon-opening-end.webp'),
    await sharp(input).removeAlpha().webp({ quality: 84, effort: 6 }).toBuffer(),
  );

  const f = (v, d = 3) => +v.toFixed(d);
  console.log(`camera fitted to the corners (squared error ${error.toExponential(1)}):`);
  console.log(`  perspective ${f(pose.P, 2)} units; sheet ${f(W, 2)} × ${f(H, 3)}, at left ${f(640 - W / 2)}, top ${f(360 - H / 2)}`);
  console.log(`  translate(${f(pose.X)}, ${f(pose.Y)}) rotateX(${f(pose.rx)}deg) rotateY(${f(pose.ry)}deg) rotateZ(${f(pose.rz)}deg)`);
  console.log(`  hinge at y = ${f(-H / 2, 2)} from the sheet's centre; textures ${TW} × ${TH} → ${path.relative(ROOT, OUT_DIR)}`);
}

await main();
