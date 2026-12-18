// Pure cube model, independent of rendering.
//
// Coordinates: +x = Right, +y = Up, +z = Front (the same as three.js).
// The cube is 26 cubies. Each cubie has a fixed home position and the state
// holds one integer 3x3 rotation matrix per cubie: its current position is
// matrix * home, and its stickers point along matrix * (home normal).

export const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

// +90 degree rotations (right-hand rule) about each axis, row-major.
const QUARTER = {
  x: [1, 0, 0, 0, 0, -1, 0, 1, 0],
  y: [0, 0, 1, 0, 1, 0, -1, 0, 0],
  z: [0, -1, 0, 1, 0, 0, 0, 0, 1],
};

export const AXIS_INDEX = { x: 0, y: 1, z: 2 };

export function matMul(a, b) {
  const r = new Array(9);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j];
    }
  }
  return r;
}

export function matVec(m, v) {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

export function transpose(m) {
  return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
}

export function matEq(a, b) {
  for (let i = 0; i < 9; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function vecEq(a, b) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/** Rotation by `quarters` * 90 degrees about an axis (any integer). */
export function axisRotation(axis, quarters) {
  const q = ((quarters % 4) + 4) % 4;
  let r = IDENTITY;
  for (let i = 0; i < q; i++) r = matMul(QUARTER[axis], r);
  return r;
}

export const HOMES = [];
for (let x = -1; x <= 1; x++) {
  for (let y = -1; y <= 1; y++) {
    for (let z = -1; z <= 1; z++) {
      if (x || y || z) HOMES.push([x, y, z]);
    }
  }
}

export function homeIndex(pos) {
  return HOMES.findIndex((h) => vecEq(h, pos));
}

export const pieceType = (h) =>
  ['', 'center', 'edge', 'corner'][Math.abs(h[0]) + Math.abs(h[1]) + Math.abs(h[2])];

const ALL = [-1, 0, 1];

// `dir` is the sign of the rotation (in +90 degree units) for one clockwise
// turn of that move. Slices follow the usual convention: M like L, E like D,
// S like F. Rotations: x like R, y like U, z like F.
export const MOVE_DEFS = {
  R: { axis: 'x', layers: [1], dir: -1 },
  L: { axis: 'x', layers: [-1], dir: 1 },
  M: { axis: 'x', layers: [0], dir: 1 },
  r: { axis: 'x', layers: [0, 1], dir: -1 },
  l: { axis: 'x', layers: [-1, 0], dir: 1 },
  x: { axis: 'x', layers: ALL, dir: -1 },
  U: { axis: 'y', layers: [1], dir: -1 },
  D: { axis: 'y', layers: [-1], dir: 1 },
  E: { axis: 'y', layers: [0], dir: 1 },
  u: { axis: 'y', layers: [0, 1], dir: -1 },
  d: { axis: 'y', layers: [-1, 0], dir: 1 },
  y: { axis: 'y', layers: ALL, dir: -1 },
  F: { axis: 'z', layers: [1], dir: -1 },
  B: { axis: 'z', layers: [-1], dir: 1 },
  S: { axis: 'z', layers: [0], dir: -1 },
  f: { axis: 'z', layers: [0, 1], dir: -1 },
  b: { axis: 'z', layers: [-1, 0], dir: 1 },
  z: { axis: 'z', layers: ALL, dir: -1 },
};

export const isRotation = (move) => 'xyz'.includes(move.face);

/**
 * Parse an algorithm as written on the sheets.
 * Handles primes, doubles (2 and 2'), round-bracket triggers, square-bracket
 * adjustments, and moves written without spaces, e.g. "(RUR'U)".
 * Returns the flat move list plus display items that keep the brackets.
 */
export function parseAlg(text) {
  const src = text.replace(/[‘’ʼ`´]/g, "'");
  const moves = [];
  const items = [];
  const stack = [];
  const re = /([RLUDFBMESrludfbxyz])(2)?(')?/y;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === '[') {
      stack.push(ch);
      items.push({ type: 'open', ch });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']') {
      const open = stack.pop();
      if ((ch === ')' && open !== '(') || (ch === ']' && open !== '[')) {
        throw new Error(`Unbalanced "${ch}" at ${i} in "${text}"`);
      }
      items.push({ type: 'close', ch });
      i++;
      continue;
    }
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) throw new Error(`Unexpected "${ch}" at ${i} in "${text}"`);
    const turns = (m[2] ? 2 : 1) * (m[3] ? -1 : 1);
    items.push({ type: 'move', index: moves.length });
    moves.push({ face: m[1], turns, text: m[0], adjust: stack.includes('[') });
    i = re.lastIndex;
  }
  if (stack.length) throw new Error(`Unclosed "${stack.pop()}" in "${text}"`);
  if (!moves.length) throw new Error(`No moves in "${text}"`);
  return { text, moves, items };
}

export function invertMoves(moves) {
  return moves
    .slice()
    .reverse()
    .map((m) => ({ ...m, turns: -m.turns }));
}

/** Axis, layers and signed quarter turns (+90 degree units) for a move. */
export function moveRotation(move) {
  const def = MOVE_DEFS[move.face];
  return { axis: def.axis, layers: def.layers, quarters: def.dir * move.turns };
}

export function solvedState(frame = IDENTITY) {
  return HOMES.map(() => frame);
}

/** Indices of the cubies a move turns, given the current state. */
export function affectedCubies(state, move) {
  const { axis, layers } = MOVE_DEFS[move.face];
  const ai = AXIS_INDEX[axis];
  const out = [];
  state.forEach((m, i) => {
    if (layers.includes(matVec(m, HOMES[i])[ai])) out.push(i);
  });
  return out;
}

export function applyMove(state, move) {
  const { axis, quarters } = moveRotation(move);
  const rot = axisRotation(axis, quarters);
  const hit = new Set(affectedCubies(state, move));
  return state.map((m, i) => (hit.has(i) ? matMul(rot, m) : m));
}

export function applyMoves(state, moves) {
  return moves.reduce(applyMove, state);
}

const CENTER_R = homeIndex([1, 0, 0]);
const CENTER_U = homeIndex([0, 1, 0]);
const CENTER_F = homeIndex([0, 0, 1]);

/** Rotation that takes each centre's home position to where it is now. */
export function centersFrame(state) {
  const cx = matVec(state[CENTER_R], [1, 0, 0]);
  const cy = matVec(state[CENTER_U], [0, 1, 0]);
  const cz = matVec(state[CENTER_F], [0, 0, 1]);
  return [cx[0], cy[0], cz[0], cx[1], cy[1], cz[1], cx[2], cy[2], cz[2]];
}

/**
 * The position an algorithm solves: its inverse applied to a solved cube.
 * The solved cube is pre-rotated so that the centres end up in `frame`
 * (identity = yellow top, red front) at the start of the algorithm.
 */
export function startState(moves, frame = IDENTITY) {
  const inverse = invertMoves(moves);
  const net = centersFrame(applyMoves(solvedState(), inverse));
  return applyMoves(solvedState(matMul(transpose(net), frame)), inverse);
}

/** Every state from the start position to the end of the algorithm. */
export function stateSequence(moves, frame = IDENTITY) {
  const states = [startState(moves, frame)];
  for (const move of moves) states.push(applyMove(states[states.length - 1], move));
  return states;
}

const FACE_BY_NORMAL = { '1,0,0': 'R', '-1,0,0': 'L', '0,1,0': 'U', '0,-1,0': 'D', '0,0,1': 'F', '0,0,-1': 'B' };
export const FACE_NORMALS = { R: [1, 0, 0], L: [-1, 0, 0], U: [0, 1, 0], D: [0, -1, 0], F: [0, 0, 1], B: [0, 0, -1] };

export const faceOfNormal = (n) => FACE_BY_NORMAL[`${n[0] + 0},${n[1] + 0},${n[2] + 0}`];

/** The stickers of a cubie in its home position: [{ normal, face }]. */
export function homeStickers(index) {
  const h = HOMES[index];
  const out = [];
  for (let a = 0; a < 3; a++) {
    if (h[a] !== 0) {
      const normal = [0, 0, 0];
      normal[a] = h[a];
      out.push({ normal, face: faceOfNormal(normal) });
    }
  }
  return out;
}

const key = (pos, normal) => `${pos[0] + 0},${pos[1] + 0},${pos[2] + 0}|${normal[0] + 0},${normal[1] + 0},${normal[2] + 0}`;

/**
 * Map of every visible facelet. get(pos, normal) returns
 * { cubie, face, homeNormal } where `face` is the sticker's colour.
 */
export function facelets(state) {
  const map = new Map();
  state.forEach((m, i) => {
    const pos = matVec(m, HOMES[i]);
    for (const s of homeStickers(i)) {
      map.set(key(pos, matVec(m, s.normal)), { cubie: i, face: s.face, homeNormal: s.normal });
    }
  });
  return { get: (pos, normal) => map.get(key(pos, normal)) };
}

/** True when every face shows a single colour (any whole-cube orientation). */
export function isSolved(state) {
  const seen = {};
  for (let i = 0; i < state.length; i++) {
    for (const s of homeStickers(i)) {
      const side = faceOfNormal(matVec(state[i], s.normal));
      if (seen[side] === undefined) seen[side] = s.face;
      else if (seen[side] !== s.face) return false;
    }
  }
  return true;
}

/** Index of the cubie currently at a position. */
export function cubieAt(state, pos) {
  for (let i = 0; i < state.length; i++) {
    if (vecEq(matVec(state[i], HOMES[i]), pos)) return i;
  }
  return -1;
}
