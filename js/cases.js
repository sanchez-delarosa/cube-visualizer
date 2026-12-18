// Turns the raw sheet data into case objects with playable algorithms.
import { SETS } from './data.js';
import { parseAlg, stateSequence, axisRotation, IDENTITY, pieceType } from './cube.js';

const inLastLayer = (home) => home[1] === 1 && pieceType(home) !== 'center';

// A mask says which stickers are greyed out: (cubie home, sticker home normal) => hidden.
export const MASKS = {
  none: () => false,
  // F2L: the whole last layer is irrelevant.
  f2l: (home) => inLastLayer(home),
  // OLL: only the yellow stickers of the last layer matter.
  oll: (home, normal) => inLastLayer(home) && normal[1] !== 1,
  pll: () => false,
  // Edge orientation: corners are irrelevant too.
  eo: (home, normal) => inLastLayer(home) && (pieceType(home) === 'corner' || normal[1] !== 1),
  // Corner permutation: the sides of the edges are irrelevant.
  cp: (home, normal) => inLastLayer(home) && pieceType(home) === 'edge' && normal[1] !== 1,
};

// Blue in front, red on the right: the solved cube turned by y'.
const BLUE_FRAME = axisRotation('y', 1);

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CASES = [];
export const CASES_BY_SET = {};

for (const set of SETS) {
  CASES_BY_SET[set.id] = [];
  let n = 0;
  for (const group of set.groups) {
    for (const c of group.cases) {
      n++;
      const isF2L = set.id === 'f2l';
      const name = isF2L ? `F2L ${n}` : c.name;
      const entry = {
        id: `${set.id}-${isF2L ? n : slug(c.number ?? c.code ?? c.name)}`,
        setId: set.id,
        setTitle: set.title,
        group: group.name,
        name,
        label: isF2L ? String(n) : String(c.number ?? c.code ?? c.name),
        code: c.code ?? null,
        prob: c.prob ?? null,
        algTexts: c.algs,
        mask: group.mask ?? set.mask,
        diagram: set.diagram,
        arrows: group.arrows ?? set.arrows ?? null,
        autoAdjust: Boolean(group.autoAdjust),
        frame: c.blue ? BLUE_FRAME : IDENTITY,
        markInsert: isF2L,
        algs: [],
      };
      CASES.push(entry);
      CASES_BY_SET[set.id].push(entry);
    }
  }
}

export const caseById = (id) => CASES.find((c) => c.id === id);

/** On the F2L sheet the final bracketed trigger is the insert (printed in blue). */
function markFinalGroup(parsed) {
  const items = parsed.items;
  if (items[items.length - 1].type !== 'close') return;
  for (let i = items.length - 2; i >= 0 && items[i].type !== 'open'; i--) {
    if (items[i].type === 'move') parsed.moves[items[i].index].insert = true;
  }
}

/** Parsed algorithm `index` of a case, with every cube state along the way. */
export function getAlg(c, index = 0) {
  if (!c.algs[index]) {
    const parsed = parseAlg(c.algTexts[index]);
    if (c.markInsert) markFinalGroup(parsed);
    c.algs[index] = {
      ...parsed,
      label: index === 0 ? 'Suggested' : 'Alternative',
      states: stateSequence(parsed.moves, c.frame),
    };
  }
  return c.algs[index];
}
