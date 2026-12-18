// Checks every transcribed algorithm against the cube model.
// Open verify.html to run it. Because each start position is the inverse of
// its algorithm, "it ends solved" proves nothing on its own; what these checks
// test is that the start position is a legal case of its set (a typo almost
// always breaks that), that alternatives solve the same case, and that the
// sets contain the right number of distinct cases.
import { CASES, CASES_BY_SET, getAlg } from './cases.js';
import { HOMES, IDENTITY, matVec, matMul, matEq, vecEq, transpose, axisRotation, pieceType, isSolved, cubieAt, applyMove } from './cube.js';
import { permutationArrows } from './diagram.js';

const LL_POSITIONS = HOMES.filter((h) => h[1] === 1 && pieceType(h) !== 'center');
const lowerPieces = HOMES.map((h, i) => i).filter((i) => HOMES[i][1] < 1 && pieceType(HOMES[i]) !== 'center');
const llPieces = HOMES.map((h, i) => i).filter((i) => HOMES[i][1] === 1 && pieceType(HOMES[i]) !== 'center');
const UP = [0, 1, 0];
const str = (v) => v.map((n) => n + 0).join(',');

const lowerSolved = (state, frame = IDENTITY) => lowerPieces.every((i) => matEq(state[i], frame));

/** Which way the yellow sticker of the piece at each last-layer position points. */
function orientationPattern(state) {
  return LL_POSITIONS.map((pos) => {
    const i = cubieAt(state, pos);
    return { pos, type: pieceType(pos), dir: matVec(state[i], UP), inLayer: HOMES[i][1] === 1 };
  });
}
const patternKey = (pattern, k = 0) => {
  const turn = axisRotation('y', k);
  return pattern
    .map((p) => `${str(matVec(turn, p.pos))}>${str(matVec(turn, p.dir))}`)
    .sort()
    .join(' ');
};
const patternKeyAnyTurn = (pattern) => [0, 1, 2, 3].map((k) => patternKey(pattern, k)).sort()[0];
const orientedCount = (pattern, type) => pattern.filter((p) => p.type === type && vecEq(p.dir, UP)).length;

/** Last-layer permutation as position -> home, optionally re-held and adjusted. */
function permutationKey(state, hold = 0, adjust = 0) {
  const a = axisRotation('y', hold);
  const b = axisRotation('y', hold + adjust);
  return llPieces
    .map((i) => `${str(matVec(a, matVec(state[i], HOMES[i])))}>${str(matVec(b, HOMES[i]))}`)
    .sort()
    .join(' ');
}
function permutationKeyAnyTurn(state) {
  const keys = [];
  for (let hold = 0; hold < 4; hold++) for (let adjust = 0; adjust < 4; adjust++) keys.push(permutationKey(state, hold, adjust));
  return keys.sort()[0];
}

/** Cycle structure of the last layer, e.g. { corner: ['2 adjacent'], edge: ['3'] }. */
function cycles(state, autoAdjust = false) {
  const { adjust } = permutationArrows(state, 'all', autoAdjust);
  const turn = axisRotation('y', adjust);
  const result = { corner: [], edge: [] };
  const seen = new Set();
  for (const start of llPieces) {
    if (seen.has(start)) continue;
    const cycle = [];
    let i = start;
    while (!seen.has(i)) {
      seen.add(i);
      cycle.push(i);
      // The piece now sitting where piece i belongs.
      i = cubieAt(state, matVec(turn, HOMES[i]));
    }
    if (cycle.length < 2) continue;
    let label = String(cycle.length);
    if (cycle.length === 2) {
      const [p, q] = cycle.map((c) => HOMES[c]);
      const differ = (p[0] !== q[0] ? 1 : 0) + (p[2] !== q[2] ? 1 : 0);
      const type = pieceType(p);
      const far = type === 'corner' ? differ === 2 : p[0] === -q[0] && p[2] === -q[2];
      label = far ? (type === 'corner' ? '2 diagonal' : '2 opposite') : '2 adjacent';
    }
    result[pieceType(HOMES[start])].push(label);
  }
  result.corner.sort();
  result.edge.sort();
  return `corners[${result.corner.join(', ')}] edges[${result.edge.join(', ')}]`;
}

const PLL_SHAPES = {
  Ua: 'corners[] edges[3]',
  Ub: 'corners[] edges[3]',
  Z: 'corners[] edges[2 adjacent, 2 adjacent]',
  H: 'corners[] edges[2 opposite, 2 opposite]',
  Aa: 'corners[3] edges[]',
  Ab: 'corners[3] edges[]',
  E: 'corners[2 adjacent, 2 adjacent] edges[]',
  Ra: 'corners[2 adjacent] edges[2 adjacent]',
  Rb: 'corners[2 adjacent] edges[2 adjacent]',
  Ja: 'corners[2 adjacent] edges[2 adjacent]',
  Jb: 'corners[2 adjacent] edges[2 adjacent]',
  T: 'corners[2 adjacent] edges[2 opposite]',
  F: 'corners[2 adjacent] edges[2 opposite]',
  V: 'corners[2 diagonal] edges[2 adjacent]',
  Y: 'corners[2 diagonal] edges[2 adjacent]',
  Na: 'corners[2 diagonal] edges[2 opposite]',
  Nb: 'corners[2 diagonal] edges[2 opposite]',
  Ga: 'corners[3] edges[3]',
  Gb: 'corners[3] edges[3]',
  Gc: 'corners[3] edges[3]',
  Gd: 'corners[3] edges[3]',
};

const OLL_EDGES_BY_GROUP = { 'All Edges Oriented Correctly': 4, 'No Edges Flipped Correctly': 0 };

const FOUR_LOOK_OLL = { Sune: 27, 'Anti-Sune': 26, Headlights: 23, Chameleon: 24, Bowtie: 25, Pi: 22, 'Double Sune': 21 };
const FOUR_LOOK_PLL = { 'Ub perm': 'Ub', 'Ua perm': 'Ua', 'Z perm': 'Z', 'H perm': 'H' };

export function runChecks() {
  const failures = [];
  const notes = [];
  let algCount = 0;
  const fail = (c, i, msg) => failures.push(`${c.id} [alg ${i + 1}: ${c.algTexts[i]}] ${msg}`);
  const note = (c, i, msg) => notes.push(`${c.id} [alg ${i + 1}: ${c.algTexts[i]}] ${msg}`);

  const built = new Map();
  for (const c of CASES) {
    const algs = [];
    c.algTexts.forEach((text, i) => {
      algCount++;
      try {
        const alg = getAlg(c, i);
        algs[i] = alg;
        if (!isSolved(alg.states[alg.states.length - 1])) fail(c, i, 'does not end solved');
      } catch (e) {
        fail(c, i, `parse error: ${e.message}`);
      }
    });
    built.set(c.id, algs);
  }

  // ---- F2L -------------------------------------------------------------
  const f2lKeys = new Map();
  for (const c of CASES_BY_SET.f2l) {
    const frame = c.frame;
    const slot = lowerPieces.filter((i) => {
      const where = matVec(frame, HOMES[i]);
      return where[0] === 1 && where[2] === 1;
    });
    const pairKey = (state) => slot.map((i) => matMul(state[i], transpose(frame)).join('')).join('|');
    const keys = [];
    built.get(c.id).forEach((alg, i) => {
      if (!alg) return;
      const start = alg.states[0];
      const displaced = lowerPieces.filter((i2) => !matEq(start[i2], frame));
      if (!displaced.length) fail(c, i, 'pair is already solved at the start');
      if (displaced.some((i2) => !slot.includes(i2))) fail(c, i, 'disturbs the cross or another slot');
      keys[i] = pairKey(start);
      if (i > 0 && keys[0] && keys[i] !== keys[0]) fail(c, i, 'alternative solves a different F2L case than the suggested algorithm');
    });
    if (built.get(c.id)[0]) {
      // Same case regardless of how the top layer is turned.
      let state = built.get(c.id)[0].states[0];
      const variants = [];
      for (let k = 0; k < 4; k++) {
        variants.push(pairKey(state));
        state = applyMove(state, { face: 'U', turns: 1 });
      }
      const key = variants.sort()[0];
      if (f2lKeys.has(key)) fail(c, 0, `same case as ${f2lKeys.get(key)}`);
      f2lKeys.set(key, c.id);
    }
  }

  // ---- OLL -------------------------------------------------------------
  const ollKeys = new Map();
  const ollByNumber = new Map();
  for (const c of CASES_BY_SET.oll) {
    let mainKey = null;
    built.get(c.id).forEach((alg, i) => {
      if (!alg) return;
      const start = alg.states[0];
      if (!lowerSolved(start)) return fail(c, i, 'start position does not have the first two layers solved');
      const pattern = orientationPattern(start);
      if (pattern.some((p) => !p.inLayer)) return fail(c, i, 'a last-layer position holds a piece from below');
      if (pattern.every((p) => vecEq(p.dir, UP))) fail(c, i, 'last layer is already oriented');
      const key = patternKey(pattern);
      if (i === 0) {
        mainKey = key;
        const wantEdges = OLL_EDGES_BY_GROUP[c.group];
        const edges = orientedCount(pattern, 'edge');
        const corners = orientedCount(pattern, 'corner');
        if (c.group === 'Corners Correct, Edges Flipped') {
          if (corners !== 4 || edges === 4) fail(c, i, `expected 4 oriented corners, got ${corners} (edges ${edges})`);
        } else if (edges !== (wantEdges ?? 2)) {
          fail(c, i, `expected ${wantEdges ?? 2} oriented edges for this group, got ${edges}`);
        }
        const any = patternKeyAnyTurn(pattern);
        if (ollKeys.has(any)) fail(c, i, `same case as ${ollKeys.get(any)}`);
        ollKeys.set(any, c.id);
        ollByNumber.set(Number(c.label), any);
      } else if (key !== mainKey) {
        if (patternKeyAnyTurn(pattern) === patternKeyAnyTurn(orientationPattern(built.get(c.id)[0].states[0]))) {
          note(c, i, 'alternative solves the same case from a different angle than drawn');
        } else {
          fail(c, i, 'alternative solves a different OLL case than the suggested algorithm');
        }
      }
    });
  }

  // ---- PLL -------------------------------------------------------------
  const pllKeys = new Map();
  const pllByName = new Map();
  for (const c of CASES_BY_SET.pll) {
    let mainKey = null;
    built.get(c.id).forEach((alg, i) => {
      if (!alg) return;
      const start = alg.states[0];
      if (!lowerSolved(start)) return fail(c, i, 'start position does not have the first two layers solved');
      const pattern = orientationPattern(start);
      if (pattern.some((p) => !p.inLayer || !vecEq(p.dir, UP))) return fail(c, i, 'last layer is not oriented at the start');
      const key = permutationKey(start);
      if (i === 0) {
        mainKey = key;
        const shape = cycles(start);
        if (shape !== PLL_SHAPES[c.code]) fail(c, i, `expected ${PLL_SHAPES[c.code]}, got ${shape}`);
        const any = permutationKeyAnyTurn(start);
        if (pllKeys.has(any)) fail(c, i, `same case as ${pllKeys.get(any)}`);
        pllKeys.set(any, c.id);
        pllByName.set(c.code, any);
      } else if (key !== mainKey) {
        if (permutationKeyAnyTurn(start) === permutationKeyAnyTurn(built.get(c.id)[0].states[0])) {
          note(c, i, 'alternative solves the same case from a different angle or top-layer turn than drawn');
        } else {
          fail(c, i, 'alternative solves a different PLL case than the suggested algorithm');
        }
      }
    });
  }

  // ---- 4 look last layer ----------------------------------------------
  for (const c of CASES_BY_SET.ll) {
    const alg = built.get(c.id)[0];
    if (!alg) continue;
    const start = alg.states[0];
    if (!lowerSolved(start)) {
      fail(c, 0, 'start position does not have the first two layers solved');
      continue;
    }
    const pattern = orientationPattern(start);
    const edges = orientedCount(pattern, 'edge');
    const corners = orientedCount(pattern, 'corner');
    if (c.group === 'Edge Orientation') {
      const up = pattern.filter((p) => p.type === 'edge' && vecEq(p.dir, UP)).map((p) => p.pos);
      const opposite = up.length === 2 && up[0][0] === -up[1][0] && up[0][2] === -up[1][2];
      const shape = up.length === 0 ? 'Dot' : up.length === 2 ? (opposite ? 'Line' : 'L shape') : 'other';
      if (shape !== c.name) fail(c, 0, `expected ${c.name}, got ${shape}`);
    } else if (c.group === 'Corner Orientation') {
      if (edges !== 4) fail(c, 0, 'edges are not all oriented at the start');
      if (patternKeyAnyTurn(pattern) !== ollByNumber.get(FOUR_LOOK_OLL[c.name])) fail(c, 0, `is not the same case as OLL ${FOUR_LOOK_OLL[c.name]}`);
    } else {
      if (edges !== 4 || corners !== 4) {
        fail(c, 0, 'last layer is not oriented at the start');
        continue;
      }
      if (c.group === 'Corner Permutation') {
        const { arrows } = permutationArrows(start, 'corners', true);
        const want = c.name === 'Adjacent swap' ? 1 : 2;
        const ok = arrows.length === 1 && arrows[0].both && (arrows[0].from[0] !== arrows[0].to[0] ? 1 : 0) + (arrows[0].from[2] !== arrows[0].to[2] ? 1 : 0) === want;
        if (!ok) fail(c, 0, `corners are not a single ${c.name.toLowerCase()}`);
      } else {
        if (permutationKeyAnyTurn(start) !== pllByName.get(FOUR_LOOK_PLL[c.name])) fail(c, 0, `is not the same case as the ${FOUR_LOOK_PLL[c.name]} perm`);
      }
    }
  }

  const counts = Object.fromEntries(Object.entries(CASES_BY_SET).map(([id, list]) => [id, list.length]));
  const expected = { f2l: 41, oll: 57, pll: 21, ll: 16 };
  for (const [id, n] of Object.entries(expected)) {
    if (counts[id] !== n) failures.push(`${id}: expected ${n} cases, found ${counts[id]}`);
  }
  if (f2lKeys.size !== 41) failures.push(`f2l: ${f2lKeys.size} distinct cases instead of 41`);
  if (ollKeys.size !== 57) failures.push(`oll: ${ollKeys.size} distinct cases instead of 57`);
  if (pllKeys.size !== 21) failures.push(`pll: ${pllKeys.size} distinct cases instead of 21`);

  return { ok: failures.length === 0, cases: CASES.length, algorithms: algCount, counts, failures, notes };
}
