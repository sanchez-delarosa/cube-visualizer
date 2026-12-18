// 2D diagrams drawn as SVG strings straight from a cube state:
// a top view for last-layer cases and an angled view for F2L.
import { HOMES, facelets, matVec, vecEq, axisRotation, pieceType } from './cube.js';
import { FACE_COLORS, HIDDEN_COLOR, BODY_COLOR } from './colors.js';

const f = (n) => Number(n.toFixed(2));

function colorAt(lookup, mask, pos, normal) {
  const s = lookup.get(pos, normal);
  if (!s) return { color: HIDDEN_COLOR, hidden: true };
  const hidden = mask(HOMES[s.cubie], s.homeNormal);
  return { color: hidden ? HIDDEN_COLOR : FACE_COLORS[s.face], hidden };
}

/**
 * Where each last-layer piece has to travel: [{ from, to, both }].
 * `both` marks a two-way swap. With autoAdjust the last layer may be turned
 * first so that as many pieces as possible already count as in place.
 */
export function permutationArrows(state, scope = 'all', autoAdjust = false) {
  const pieces = HOMES.map((h, i) => i).filter((i) => {
    const h = HOMES[i];
    const type = pieceType(h);
    return h[1] === 1 && (type === 'corner' || (type === 'edge' && scope !== 'corners'));
  });
  let best = null;
  for (const k of autoAdjust ? [0, 3, 1, 2] : [0]) {
    const turn = axisRotation('y', k);
    const trips = pieces.map((i) => ({ from: matVec(state[i], HOMES[i]), to: matVec(turn, HOMES[i]) }));
    const fixed = trips.filter((t) => vecEq(t.from, t.to)).length;
    if (!best || fixed > best.fixed) best = { fixed, trips, adjust: k };
  }
  const moving = best.trips.filter((t) => !vecEq(t.from, t.to));
  const arrows = [];
  for (const t of moving) {
    const back = moving.find((o) => vecEq(o.from, t.to) && vecEq(o.to, t.from));
    if (back) {
      if (!arrows.some((a) => vecEq(a.from, t.to) && vecEq(a.to, t.from))) arrows.push({ ...t, both: true });
    } else {
      arrows.push({ ...t, both: false });
    }
  }
  return { arrows, adjust: best.adjust, fixed: best.fixed };
}

const GRID = 17;
const CELL = 22;

function arrowSvg(a) {
  const pt = (p) => [GRID + (p[0] + 1.5) * CELL, GRID + (p[2] + 1.5) * CELL];
  let [x1, y1] = pt(a.from);
  let [x2, y2] = pt(a.to);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const pad = 5;
  x1 += ux * pad;
  y1 += uy * pad;
  x2 -= ux * pad;
  y2 -= uy * pad;
  const head = (x, y, dx, dy) => {
    const size = 5.2;
    const bx = x - dx * size;
    const by = y - dy * size;
    const w = size * 0.52;
    return `<polygon points="${f(x)},${f(y)} ${f(bx - dy * w)},${f(by + dx * w)} ${f(bx + dy * w)},${f(by - dx * w)}"/>`;
  };
  const trim = 3.5;
  const lx1 = a.both ? x1 + ux * trim : x1;
  const ly1 = a.both ? y1 + uy * trim : y1;
  return (
    `<line x1="${f(lx1)}" y1="${f(ly1)}" x2="${f(x2 - ux * trim)}" y2="${f(y2 - uy * trim)}"/>` +
    head(x2, y2, ux, uy) +
    (a.both ? head(x1, y1, -ux, -uy) : '')
  );
}

/** Top view: the U face plus the side stickers of the last layer around it. */
export function topViewSvg(state, mask, { arrows = null, autoAdjust = false } = {}) {
  const lookup = facelets(state);
  const out = [];
  out.push(`<rect x="${GRID - 1.5}" y="${GRID - 1.5}" width="${CELL * 3 + 3}" height="${CELL * 3 + 3}" rx="3" fill="${BODY_COLOR}"/>`);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const c = colorAt(lookup, mask, [col - 1, 1, row - 1], [0, 1, 0]);
      out.push(`<rect x="${GRID + col * CELL + 1}" y="${GRID + row * CELL + 1}" width="${CELL - 2}" height="${CELL - 2}" rx="2" fill="${c.color}"/>`);
    }
  }
  const bar = (x, y, w, h, c) => {
    if (!c.hidden) out.push(`<rect x="${f(x)}" y="${f(y)}" width="${w}" height="${h}" rx="1.4" fill="${c.color}" stroke="${BODY_COLOR}" stroke-width="1.2"/>`);
  };
  const LONG = 17;
  const THICK = 5.5;
  const inset = (CELL - LONG) / 2;
  for (let i = 0; i < 3; i++) {
    const along = GRID + i * CELL + inset;
    bar(along, GRID - 3.5 - THICK, LONG, THICK, colorAt(lookup, mask, [i - 1, 1, -1], [0, 0, -1]));
    bar(along, GRID + 3 * CELL + 3.5, LONG, THICK, colorAt(lookup, mask, [i - 1, 1, 1], [0, 0, 1]));
    bar(GRID - 3.5 - THICK, along, THICK, LONG, colorAt(lookup, mask, [-1, 1, i - 1], [-1, 0, 0]));
    bar(GRID + 3 * CELL + 3.5, along, THICK, LONG, colorAt(lookup, mask, [1, 1, i - 1], [1, 0, 0]));
  }
  if (arrows) {
    const list = permutationArrows(state, arrows, autoAdjust).arrows;
    out.push(`<g fill="#101216" stroke="#101216" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${list.map(arrowSvg).join('')}</g>`);
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${out.join('')}</svg>`;
}

const YAW = (30 * Math.PI) / 180;
const PITCH = (28 * Math.PI) / 180;
const RIGHT = [Math.cos(YAW), 0, -Math.sin(YAW)];
const UP = [-Math.sin(YAW) * Math.sin(PITCH), Math.cos(PITCH), -Math.cos(YAW) * Math.sin(PITCH)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const project = (p) => [50 + dot(p, RIGHT) * 20.5, 51 - dot(p, UP) * 20.5];

/** Angled view showing the top, front and right faces. */
export function isoViewSvg(state, mask) {
  const lookup = facelets(state);
  const faces = [
    { normal: [0, 1, 0], a: [1, 0, 0], b: [0, 0, 1] },
    { normal: [0, 0, 1], a: [1, 0, 0], b: [0, 1, 0] },
    { normal: [1, 0, 0], a: [0, 0, 1], b: [0, 1, 0] },
  ];
  const quad = (center, a, b, half) =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]]
      .map(([sa, sb]) => project(center.map((c, i) => c + a[i] * sa * half + b[i] * sb * half)))
      .map(([x, y]) => `${f(x)},${f(y)}`)
      .join(' ');
  const out = [];
  for (const face of faces) {
    const faceCenter = face.normal.map((n) => n * 1.5);
    out.push(`<polygon points="${quad(faceCenter, face.a, face.b, 1.5)}" fill="${BODY_COLOR}" stroke="${BODY_COLOR}" stroke-width="1.6" stroke-linejoin="round"/>`);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const pos = face.normal.map((n, k) => n + face.a[k] * i + face.b[k] * j);
        const center = pos.map((p, k) => p + face.normal[k] * 0.5);
        const c = colorAt(lookup, mask, pos, face.normal);
        out.push(`<polygon points="${quad(center, face.a, face.b, 0.44)}" fill="${c.color}"/>`);
      }
    }
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${out.join('')}</svg>`;
}
