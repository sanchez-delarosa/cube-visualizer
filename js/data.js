// Algorithms transcribed from the three CubeSkills sheets
// (F2L, OLL + PLL, and 4 Look Last Layer, by Feliks Zemdegs and Andy Klise).
// Groups and case order follow the sheets, left to right and top to bottom.
// In each case the first algorithm is the suggested one, the rest are the
// sheet's alternatives.
//
// F2L cases have no names on the sheet, so they are numbered in sheet order.
// `blue: true` marks the cases the sheet draws with blue in front and red on
// the right instead of red in front and green on the right.

const f2l = (algs, blue = false) => ({ algs, blue });
const oll = (code, number, prob, algs) => ({ name: `OLL ${number}`, code, number, prob, algs });
const pll = (name, prob, algs) => ({ name: `${name} perm`, code: name, prob, algs });
const ll = (name, prob, algs) => ({ name, prob, algs });

export const SETS = [
  {
    id: 'f2l',
    title: 'F2L',
    long: 'First Two Layers',
    diagram: 'iso',
    mask: 'f2l',
    groups: [
      {
        name: 'Basic Inserts',
        cases: [
          f2l(["U (R U' R')"]),
          f2l(["y' U' (R' U R)", "y U' (L' U L)"], true),
          f2l(["y' (R' U' R)", "y (L' U' L)"], true),
          f2l(["(R U R')"]),
        ],
      },
      {
        name: 'F2L Case 1',
        cases: [
          f2l(["U' (R U' R' U) y' (R' U' R)", "y' U (R' U' R U') (R' U' R)"], true),
          f2l(["U' (R U R' U) (R U R')"]),
          f2l(["U' (R U2' R' U) y' (R' U' R)", "U' (R U2' R') d (R' U' R)"], true),
          f2l(["R' U2' R2 U R2' U R", "y' U (R' U2 R) U' y (R U R')", "(R U' R' U) (R U' R') U2 (R U' R')"]),
          f2l(["y' U (R' U R U') (R' U' R)"], true),
          f2l(["U' (R U' R' U) (R U R')"]),
        ],
      },
      {
        name: 'F2L Case 2',
        cases: [
          f2l(["(U' R U R') U2 (R U' R')"]),
          f2l(["y' (U R' U' R) U2' (R' U R)", "d (R' U' R) U2' (R' U R)"], true),
          f2l(["U' (R U2' R') U2 (R U' R')"]),
          f2l(["y' U (R' U2 R) U2' (R' U R)", "d (R' U2 R) U2' (R' U R)"], true),
        ],
      },
      {
        name: 'F2L Case 3',
        cases: [
          f2l(["U (R U2 R') U (R U' R')"]),
          f2l(["y' U' (R' U2 R) U' (R' U R)"], true),
          f2l(["U2 (R U R' U) (R U' R')", "(R U' R') U2 (R U R')"]),
          f2l(["y' U2 (R' U' R) U' (R' U R)", "F' L' U2 L F"], true),
        ],
      },
      {
        name: 'Incorrectly Connected Pieces',
        cases: [
          f2l(["y' (R' U R) U2' y (R U R')", "(R U R') U2 (R U' R' U) (R U' R')"]),
          f2l(["(R U' R' U2) y' (R' U' R)", "U F (R U R' U') F' (U R U' R')"], true),
          f2l(["(R U2 R') U' (R U R')"]),
          f2l(["y' (R' U2 R) U (R' U' R)"], true),
          f2l(["U (R U' R' U') (R U' R' U) (R U' R')", "(R U R' U2') (R U R' U') (R U R')"]),
          f2l(["y' U' (R' U R U) (R' U R U') (R' U R)", "F (U R U' R') F' (R U' R')"], true),
        ],
      },
      {
        name: 'Corner in Place, Edge in U Face',
        cases: [
          f2l(["U' F' (R U R' U') R' F R", "R' F' R U (R U' R') F"]),
          f2l(["U (R U' R') U' (F' U F)", "U (R U' R') (F R' F' R)"], true),
          f2l(["(R U' R' U) (R U' R')"]),
          f2l(["y' (R' U R U') (R' U R)"], true),
          f2l(["y' (R' U' R U) (R' U' R)", "(R' F R F') U (R U' R')"], true),
          f2l(["(R U R' U') (R U R')"]),
        ],
      },
      {
        name: 'Edge in Place, Corner in U Face',
        cases: [
          f2l(["(R U' R' U) y' (R' U R)", "U' (R' F R F') (R U' R')"], true),
          f2l(["(U R U' R') (U R U' R') (U R U' R')"]),
          f2l(["(U' R U' R') U2 (R U' R')"]),
          f2l(["U (R U R') U2 (R U R')"]),
          f2l(["(U' R U R') U y' (R' U' R)"], true),
          f2l(["U (F' U' F) U' (R U R')"], true),
        ],
      },
      {
        name: 'Edge and Corner in Place',
        cases: [
          f2l(["(R U' R') d (R' U2 R) U2' (R' U R)"], true),
          f2l(["(R U' R' U') R U R' U2 (R U' R')", "(R U R' U') R U2 R' U' (R U R')"]),
          f2l(["(R U' R' U) (R U2' R') U (R U' R')", "(R U R') U2' (R U' R' U) (R U R')"]),
          f2l(["(F' U F) U2 (R U R' U) (R U' R')", "(R U' R') F (R U R' U') F' (R U' R')"], true),
          f2l(["(R U R' U') (R U' R') U2 y' (R' U' R)"], true),
        ],
      },
    ],
  },
  {
    id: 'oll',
    title: 'OLL',
    long: 'Orientation of the Last Layer',
    diagram: 'top',
    mask: 'oll',
    groups: [
      {
        name: 'All Edges Oriented Correctly',
        cases: [
          oll('OCLL6', 26, '1/54', ["R U2 R' U' R U' R'", "y' R' U' R U' R' U2 R"]),
          oll('OCLL7', 27, '1/54', ["R U R' U R U2' R'", "y' R' U2' R U R' U R"]),
          oll('OCLL1', 21, '1/108', ["(R U2 R') (U' R U R') (U' R U' R')", "y (R U R' U) (R U' R' U) (R U2' R')"]),
          oll('OCLL2', 22, '1/54', ["R U2' R2' U' R2 U' R2' U2' R"]),
          oll('OCLL4', 24, '1/54', ["(r U R' U') (r' F R F')", "y (R U R D) (R' U' R D') R2'"]),
          oll('OCLL5', 25, '1/54', ["y F' (r U R' U') r' F R", "x (R' U R) D' (R' U' R) D x'"]),
          oll('OCLL3', 23, '1/54', ["R2 D (R' U2 R) D' (R' U2 R')", "y2 R2' D' (R U2 R') D (R U2 R)"]),
        ],
      },
      {
        name: 'T-Shapes',
        cases: [
          oll('T1', 33, '1/54', ["(R U R' U') (R' F R F')"]),
          oll('T2', 45, '1/54', ["F (R U R' U') F'"]),
        ],
      },
      {
        name: 'Squares',
        cases: [
          oll('S1', 5, '1/54', ["(r' U2' R U R' U r)"]),
          oll('S2', 6, '1/54', ["(r U2 R' U' R U' r')"]),
        ],
      },
      {
        name: 'C-Shapes',
        cases: [
          oll('C1', 34, '1/54', ["(R U R2' U') (R' F R U) R U' F'"]),
          oll('C2', 46, '1/54', ["R' U' (R' F R F') U R"]),
        ],
      },
      {
        name: 'W-Shapes',
        cases: [
          oll('W1', 36, '1/54', ["(R' U' R U') (R' U R U) l U' R' U x", "y2 (R U R' F') (R U R' U') (R' F R U') (R' F R F')"]),
          oll('W2', 38, '1/54', ["(R U R' U) (R U' R' U') (R' F R F')"]),
        ],
      },
      {
        name: 'Corners Correct, Edges Flipped',
        cases: [
          oll('E1', 28, '1/54', ["(r U R' U') M (U R U' R')"]),
          oll('E2', 57, '1/108', ["(R U R' U') M' (U R U' r')"]),
        ],
      },
      {
        name: 'P-Shapes',
        cases: [
          oll('P1', 31, '1/54', ["(R' U' F) (U R U' R') F' R"]),
          oll('P2', 32, '1/54', ["R U B' (U' R' U) (R B R')", "S (R U R' U') (R' F R f')"]),
          oll('P3', 43, '1/54', ["y R' U' F' U F R", "f' (L' U' L U) f"]),
          oll('P4', 44, '1/54', ["f (R U R' U') f'", "y2 F (U R U' R') F'"]),
        ],
      },
      {
        name: 'I-Shapes',
        cases: [
          oll('I1', 51, '1/54', ["f (R U R' U') (R U R' U') f'", "y2 F (U R U' R') (U R U' R') F'"]),
          oll('I4', 56, '1/108', ["r' U' r (U' R' U R) (U' R' U R) r' U r"]),
          oll('I2', 52, '1/54', ["(R' U' R U' R' U) y' (R' U R) B", "(R U R' U R U') y (R U' R') F'"]),
          oll('I3', 55, '1/108', ["y (R' F R U) (R U' R2' F') R2 U' R' (U R U R')"]),
        ],
      },
      {
        name: 'Fish Shapes',
        cases: [
          oll('F1', 9, '1/54', ["(R U R' U') R' F (R2 U R' U') F'", "(R' U' R) y r U' r' U r U r'"]),
          oll('F2', 10, '1/54', ["(R U R' U) (R' F R F') (R U2' R')", "(R U R') y (R' F R U') (R' F' R)"]),
          oll('F3', 35, '1/54', ["(R U2') (R2' F R F') (R U2' R')"]),
          oll('F4', 37, '1/54', ["F (R U' R' U') (R U R' F')"]),
        ],
      },
      {
        name: 'Knight Move Shapes',
        cases: [
          oll('K1', 13, '1/54', ["(r U' r') (U' r U r') (F' U F)", "F U R U' R2' F' R U (R U' R')"]),
          oll('K2', 14, '1/54', ["(R' F R) (U R' F' R) (F U' F')"]),
          oll('K4', 16, '1/54', ["(r U r') (R U R' U') (r U' r')"]),
          oll('K3', 15, '1/54', ["(r' U' r) (R' U' R U) (r' U r)"]),
        ],
      },
      {
        name: 'Awkward Shapes',
        cases: [
          oll('A1', 29, '1/54', ["y (R U R' U') (R U' R') (F' U' F) (R U R')", "M U (R U R' U') (R' F R F') M'"]),
          oll('A2', 30, '1/54', ["y' F U (R U2 R' U') (R U2 R' U') F'", "y' (F R' F) (R2 U' R' U') (R U R') F2"]),
          oll('A3', 41, '1/54', ["(R U R' U R U2' R') F (R U R' U') F'"]),
          oll('A4', 42, '1/54', ["(R' U' R U' R' U2 R) F (R U R' U') F'", "y (R' F R F') (R' F R F') (R U R' U') (R U R')"]),
        ],
      },
      {
        name: 'L-Shapes',
        cases: [
          oll('L2', 48, '1/54', ["F (R U R' U') (R U R' U') F'"]),
          oll('L1', 47, '1/54', ["F' (L' U' L U) (L' U' L U) F", "R' U' (R' F R F') (R' F R F') U R"]),
          oll('L3', 49, '1/54', ["r U' r2' U r2 U r2' U' r"]),
          oll('L4', 50, '1/54', ["r' U r2 U' r2' U' r2 U r'", "y' (R U2 R' U' R U' R') F (R U R' U') F'"]),
          oll('L5', 53, '1/54', ["(r' U' R U') (R' U R U') R' U2 r", "y r' U2' R (U R' U' R) (U R' U r)"]),
          oll('L6', 54, '1/54', ["(r U R' U) (R U' R' U) R U2' r'", "y' (r U2 R' U') (R U R' U') R U' r'"]),
        ],
      },
      {
        name: 'Lightning Bolts',
        cases: [
          oll('B1', 7, '1/54', ["(r U R' U R U2' r')"]),
          oll('B2', 8, '1/54', ["(r' U' R U' R' U2 r)", "y2 l' U' L U' L' U2 l"]),
          oll('B3', 11, '1/54', ["r' (R2 U R' U R U2 R') U M'"]),
          oll('B4', 12, '1/54', ["M' (R' U' R U' R' U2 R) U' M", "y F (R U R' U') F' U F (R U R' U') F'"]),
          oll('B5', 39, '1/54', ["(L F') (L' U' L U) F U' L'", "F (R U R' U') F' (R' U' R U' R' U2 R)"]),
          oll('B6', 40, '1/54', ["(R' F) (R U R' U') F' U R"]),
        ],
      },
      {
        name: 'No Edges Flipped Correctly',
        cases: [
          oll('O1', 1, '1/108', ["(R U2') (R2' F R F') U2' (R' F R F')"]),
          oll('O2', 2, '1/54', ["F (R U R' U') F' f (R U R' U') f'", "y (r U r') U2 R U2' R' U2 (r U' r')"]),
          oll('O3', 3, '1/54', ["f (R U R' U') f' U' F (R U R' U') F'"]),
          oll('O4', 4, '1/54', ["f (R U R' U') f' U F (R U R' U') F'"]),
          oll('O6', 18, '1/54', ["y R U2' (R2' F R F') U2' M' (U R U' r')", "(r U R' U R U2 r') (r' U' R U' R' U2 r)"]),
          oll('O7', 19, '1/54', ["M U (R U R' U') M' (R' F R F')"]),
          oll('O5', 17, '1/54', ["(R U R' U) (R' F R F') U2' (R' F R F')"]),
          oll('O8', 20, '1/216', ["M U (R U R' U') M2' (U R U' r')", "(r U R' U') M2' (U R U' R') U' M'"]),
        ],
      },
    ],
  },
  {
    id: 'pll',
    title: 'PLL',
    long: 'Permutation of the Last Layer',
    diagram: 'top',
    mask: 'pll',
    arrows: 'all',
    groups: [
      {
        name: 'Permutations of Edges Only',
        cases: [
          pll('Ub', '1/18', ["R2 U (R U R' U') R' U' (R' U R')", "y2 (R' U R' U') R' U' (R' U R U) R2'"]),
          pll('Ua', '1/18', ["(R U' R U) R U (R U' R' U') R2", "y2 (R U R' U) (R' U' R2 U') R' U R' U R [U2]", "y2 (R2 U' R' U') R U R U (R U' R)"]),
          pll('Z', '1/36', ["(M2' U M2' U) (M' U2) (M2' U2 M') [U2]", "y' M' U (M2' U M2') U (M' U2 M2) [U']"]),
          pll('H', '1/72', ["(M2' U M2') U2 (M2' U M2')"]),
        ],
      },
      {
        name: 'Permutations of Corners Only',
        cases: [
          pll('Aa', '1/18', ["x (R' U R') D2 (R U' R') D2 R2 x'", "y x' R2 D2 (R' U' R) D2 (R' U R') x"]),
          pll('Ab', '1/18', ["x R2' D2 (R U R') D2 (R U' R) x'", "y x' (R U' R) D2 (R' U R) D2 R2' x"]),
          pll('E', '1/36', ["x' (R U' R' D) (R U R' D') (R U R' D) (R U' R' D') x"]),
        ],
      },
      {
        name: 'Swap One Set of Adjacent Corners',
        cases: [
          pll('Ra', '1/18', [
            "(R U' R' U') (R U R D) (R' U' R D') (R' U2 R') [U']",
            "y' (L U2 L' U2) L F' (L' U' L U) L F L2' [U]",
            "(R U R' F') (R U2' R' U2') (R' F R U) (R U2' R') [U']",
          ]),
          pll('Rb', '1/18', ["(R' U2 R U2') R' F (R U R' U') R' F' R2 [U']", "(R' U2 R' D') (R U' R' D) (R U R U') (R' U' R) [U']"]),
          pll('Ja', '1/18', ["(R' U L' U2) (R U' R' U2 R) L [U']", "y' (L' U' L F) (L' U' L U) L F' L2' U L [U]"]),
          pll('Jb', '1/18', ["(R U R' F') (R U R' U') R' F R2 U' R' [U']"]),
          pll('T', '1/18', ["(R U R' U') (R' F R2 U') R' U' (R U R' F')"]),
          pll('F', '1/18', ["(R' U' F') (R U R' U') (R' F R2 U') (R' U' R U) (R' U R)", "y (R' U2 R' U') y (R' F' R2 U') (R' U R' F) R U' F"]),
        ],
      },
      {
        name: 'Swap One Set of Diagonal Corners',
        cases: [
          pll('V', '1/18', ["(R' U R' U') y (R' F' R2 U') (R' U R' F) R F"]),
          pll('Y', '1/18', ["F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')"]),
          pll('Na', '1/72', ["(R U R' U) (R U R' F') (R U R' U') (R' F R2 U') R' U2 (R U' R')", "z (U R' D) (R2 U' R D') (U R' D) (R2 U' R D') [R'] z'"]),
          pll('Nb', '1/72', ["(R' U R U') (R' F' U' F) (R U R' F) R' F' (R U' R)", "(R' U L' U2 R U' L) (R' U L' U2 R U' L) [U]"]),
        ],
      },
      {
        name: 'G Permutations (Double Cycles)',
        cases: [
          pll('Ga', '1/18', ["R2 U (R' U R' U') (R U' R2) D U' (R' U R D') [U]", "R2 u (R' U R' U') R u' R2 y' (R' U R)"]),
          pll('Gb', '1/18', [
            "(F' U' F) (R2 u R' U) (R U' R u') R2'",
            "y' R' U' y F (R2 u R' U) (R U' R u') R2'",
            "y' D (R' U' R U) D' (R2 U R' U) (R U' R U') R2' [U']",
          ]),
          pll('Gc', '1/18', ["R2 U' (R U' R U) (R' U R2 D') (U R U' R') D [U']", "y2 R2' F2 (R U2' R U2') R' F (R U R' U') R' F R2"]),
          pll('Gd', '1/18', ["D' (R U R' U') D (R2 U' R U') (R' U R' U) R2 [U]", "(R U R') y' (R2 u' R U') (R' U R' u) R2"]),
        ],
      },
    ],
  },
  {
    id: 'll',
    title: '4-Look LL',
    long: '4 Look Last Layer',
    diagram: 'top',
    groups: [
      {
        name: 'Edge Orientation',
        mask: 'eo',
        cases: [
          ll('L shape', '1/2', ["F (U R U' R') F'"]),
          ll('Line', '1/4', ["F (R U R' U') F'"]),
          ll('Dot', '1/8', ["F (R U R' U') F' U2 F (U R U' R') F'"]),
        ],
      },
      {
        name: 'Corner Orientation',
        mask: 'oll',
        cases: [
          ll('Sune', '4/27', ["(R U R' U R U2 R')"]),
          ll('Anti-Sune', '4/27', ["(R U2 R' U' R U' R')"]),
          ll('Headlights', '4/27', ["R2 D (R' U2 R) D' (R' U2 R')"]),
          ll('Chameleon', '4/27', ["(r U R' U') (r' F R F')"]),
          ll('Bowtie', '4/27', ["F' (r U R' U') r' F R"]),
          ll('Pi', '4/27', ["R U2' (R2' U') (R2 U') R2' U2' R"]),
          ll('Double Sune', '2/27', ["(R U R' U) (R U' R' U) R U2 R'"]),
        ],
      },
      {
        name: 'Corner Permutation',
        mask: 'cp',
        arrows: 'corners',
        autoAdjust: true,
        cases: [
          ll('Adjacent swap', '2/3', ["(R U R' U') (R' F R2 U') R' U' (R U R' F')"]),
          ll('Diagonal swap', '1/6', ["(R' U L' U2 R U' L) (R' U L' U2 R U' L)"]),
        ],
      },
      {
        name: 'Edge Permutation',
        mask: 'pll',
        arrows: 'all',
        autoAdjust: true,
        cases: [
          ll('Ub perm', '1/3', ["(R2 U) (R U) (R' U') (R' U') R' U R'"]),
          ll('Ua perm', '1/3', ["(R U') (R U) (R U) (R U') R' U' R2"]),
          ll('Z perm', '1/6', ["(M2' U M2' U) (M' U2) (M2' U2 M')"]),
          ll('H perm', '1/12', ["(M2' U M2') U2 (M2' U M2')"]),
        ],
      },
    ],
  },
];
