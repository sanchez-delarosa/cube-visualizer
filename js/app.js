// UI wiring: set tabs, case list, algorithm picker and playback.
import { SETS } from './data.js';
import { CASES_BY_SET, caseById, getAlg, MASKS } from './cases.js';
import { topViewSvg, isoViewSvg } from './diagram.js';
import { CubeViewer } from './viewer.js';

const $ = (id) => document.getElementById(id);
const el = {
  tabs: $('tabs'),
  sidebar: $('sidebar'),
  diagram: $('caseDiagram'),
  group: $('caseGroup'),
  name: $('caseName'),
  sub: $('caseSub'),
  algChoices: $('algChoices'),
  moves: $('moves'),
  scrub: $('scrub'),
  counter: $('counter'),
  play: $('play'),
  speed: $('speed'),
  maskToggle: $('maskToggle'),
};

const VIEWS = { iso: { yaw: 30, pitch: 26 }, top: { yaw: 30, pitch: 36 } };
const TURN_MS = 430;
const HALF_TURN_MS = 620;
const GAP_MS = 90;

const narrow = window.matchMedia('(max-width: 880px)');

const viewer = new CubeViewer($('viewport'));

const ui = {
  set: null,
  current: null, // case
  algIndex: 0,
  alg: null,
  pos: 0, // moves applied so far
  anim: null, // { to, index } while a turn is animating
  playing: false,
  token: 0, // bumped whenever playback is interrupted
  speed: 1,
};

const escapeHtml = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

function diagramSvg(c) {
  const state = getAlg(c, 0).states[0];
  const mask = MASKS[c.mask];
  return c.diagram === 'iso' ? isoViewSvg(state, mask) : topViewSvg(state, mask, { arrows: c.arrows, autoAdjust: c.autoAdjust });
}

// ---- Tabs and case list --------------------------------------------------

el.tabs.innerHTML = SETS.map(
  (s) => `<button type="button" class="tab" data-set="${s.id}" title="${escapeHtml(s.long)}">${escapeHtml(s.title)}<span class="count">${CASES_BY_SET[s.id].length}</span></button>`,
).join('');

const sidebarCache = {};
function sidebarHtml(set) {
  if (!sidebarCache[set.id]) {
    const cases = CASES_BY_SET[set.id];
    sidebarCache[set.id] =
      `<p class="set-title">${escapeHtml(set.long)}</p>` +
      set.groups
        .map((group) => {
          const items = cases
            .filter((c) => c.group === group.name)
            .map(
              (c) =>
                `<button type="button" class="case" data-id="${c.id}" title="${escapeHtml(c.name)}">` +
                `<span class="thumb">${diagramSvg(c)}</span><span class="label">${escapeHtml(c.label)}</span></button>`,
            )
            .join('');
          return `<section class="group"><h3>${escapeHtml(group.name)}</h3><div class="grid">${items}</div></section>`;
        })
        .join('');
  }
  return sidebarCache[set.id];
}

function selectSet(set, caseToShow) {
  ui.set = set;
  for (const tab of el.tabs.children) tab.setAttribute('aria-pressed', String(tab.dataset.set === set.id));
  el.sidebar.innerHTML = sidebarHtml(set);
  el.sidebar.dataset.set = set.id;
  el.sidebar.scrollTop = 0;
  viewer.resetView(VIEWS[set.diagram]);
  selectCase(caseToShow ?? CASES_BY_SET[set.id][0]);
}

function selectCase(c) {
  ui.current = c;
  for (const b of el.sidebar.querySelectorAll('.case')) {
    const on = b.dataset.id === c.id;
    b.setAttribute('aria-current', String(on));
    // On narrow screens the list is below the viewer and scrolls with the page.
    if (on && !narrow.matches) b.scrollIntoView({ block: 'nearest' });
  }
  el.diagram.innerHTML = diagramSvg(c);
  el.group.textContent = `${c.setTitle} · ${c.group}`;
  el.name.textContent = c.name;
  const details = [];
  if (c.code && c.setId === 'oll') details.push(c.code);
  if (c.prob) details.push(`Probability ${c.prob}`);
  if (c.setId === 'f2l') details.push('Numbered in sheet order');
  el.sub.textContent = details.join(' · ');
  if (location.hash.slice(1) !== c.id) history.replaceState(null, '', `#${c.id}`);
  applyMask();
  selectAlg(0);
}

function applyMask() {
  viewer.setMask(el.maskToggle.checked ? MASKS[ui.current.mask] : MASKS.none);
}

// ---- Algorithm picker and move list --------------------------------------

function selectAlg(index) {
  interrupt();
  const c = ui.current;
  ui.algIndex = index;
  ui.alg = getAlg(c, index);
  ui.pos = 0;

  el.algChoices.innerHTML = c.algTexts
    .map((text, i) => {
      const label = i === 0 ? 'Suggested' : c.algTexts.length > 2 ? `Alternative ${i}` : 'Alternative';
      return (
        `<button type="button" class="alg" role="radio" aria-checked="${i === index}" data-alg="${i}">` +
        `<span class="alg-label">${label}</span><span class="alg-text">${escapeHtml(text)}</span></button>`
      );
    })
    .join('');

  el.moves.innerHTML = ui.alg.items
    .map((item) => {
      if (item.type !== 'move') return `<span class="paren">${item.ch}</span>`;
      const m = ui.alg.moves[item.index];
      const cls = ['move', m.insert ? 'insert' : '', m.adjust ? 'adjust' : ''].join(' ').trim();
      return `<button type="button" class="${cls}" data-move="${item.index}" title="Jump to after ${escapeHtml(m.text)}">${escapeHtml(m.text)}</button>`;
    })
    .join('');

  el.scrub.max = String(ui.alg.moves.length);
  viewer.setState(ui.alg.states[0]);
  refresh();
}

function refresh() {
  const total = ui.alg.moves.length;
  const active = ui.anim ? ui.anim.index : -1;
  const shown = ui.anim ? Math.min(ui.pos, ui.anim.to) : ui.pos;
  for (const b of el.moves.querySelectorAll('.move')) {
    const i = Number(b.dataset.move);
    b.classList.toggle('done', i < shown);
    b.classList.toggle('active', i === active);
  }
  el.scrub.value = String(ui.anim ? ui.anim.to : ui.pos);
  el.counter.textContent = `${ui.anim ? ui.anim.to : ui.pos} / ${total}`;
  el.play.classList.toggle('playing', ui.playing);
  el.play.setAttribute('aria-label', ui.playing ? 'Pause' : 'Play');
}

// ---- Playback ------------------------------------------------------------

/** Stop playback and finish any turn in progress instantly. */
function interrupt() {
  ui.token++;
  ui.playing = false;
  if (ui.anim) {
    ui.pos = ui.anim.to;
    ui.anim = null;
    viewer.setState(ui.alg.states[ui.pos]);
  }
}

function jump(pos) {
  interrupt();
  ui.pos = Math.max(0, Math.min(ui.alg.moves.length, pos));
  viewer.setState(ui.alg.states[ui.pos]);
  refresh();
}

function turn(direction) {
  const from = ui.pos;
  const to = from + direction;
  if (to < 0 || to > ui.alg.moves.length) {
    ui.playing = false;
    refresh();
    return;
  }
  const index = direction > 0 ? from : to;
  const move = ui.alg.moves[index];
  const token = ++ui.token;
  ui.anim = { to, index };
  refresh();
  const duration = (Math.abs(move.turns) === 2 ? HALF_TURN_MS : TURN_MS) / ui.speed;
  viewer.animate(ui.alg.states[from], move, direction, duration, () => {
    if (token !== ui.token) return;
    ui.anim = null;
    ui.pos = to;
    viewer.setState(ui.alg.states[to]);
    if (ui.playing && to >= ui.alg.moves.length) ui.playing = false;
    refresh();
    if (ui.playing) {
      setTimeout(() => {
        if (token === ui.token && ui.playing) turn(1);
      }, GAP_MS / ui.speed);
    }
  });
}

function step(direction) {
  interrupt();
  turn(direction);
}

function togglePlay() {
  if (ui.playing) {
    // Let the current turn finish, then stop.
    ui.playing = false;
    refresh();
    return;
  }
  const restart = !ui.anim && ui.pos >= ui.alg.moves.length;
  if (restart) jump(0);
  ui.playing = true;
  refresh();
  if (ui.anim) return; // the running turn will continue the chain
  const token = ui.token;
  setTimeout(
    () => {
      if (token === ui.token && ui.playing && !ui.anim) turn(1);
    },
    restart ? 450 : 0,
  );
}

function neighbourCase(offset) {
  const list = CASES_BY_SET[ui.set.id];
  const i = list.indexOf(ui.current);
  selectCase(list[(i + offset + list.length) % list.length]);
}

// ---- Events --------------------------------------------------------------

el.tabs.addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (tab && tab.dataset.set !== ui.set.id) selectSet(SETS.find((s) => s.id === tab.dataset.set));
});
el.sidebar.addEventListener('click', (e) => {
  const b = e.target.closest('.case');
  if (!b) return;
  selectCase(caseById(b.dataset.id));
  if (narrow.matches) window.scrollTo({ top: 0, behavior: 'smooth' });
});
el.algChoices.addEventListener('click', (e) => {
  const b = e.target.closest('.alg');
  if (b) selectAlg(Number(b.dataset.alg));
});
el.moves.addEventListener('click', (e) => {
  const b = e.target.closest('.move');
  if (b) jump(Number(b.dataset.move) + 1);
});
el.scrub.addEventListener('input', () => jump(Number(el.scrub.value)));
el.speed.addEventListener('change', () => {
  ui.speed = Number(el.speed.value);
});
el.maskToggle.addEventListener('change', applyMask);
el.play.addEventListener('click', togglePlay);
$('toStart').addEventListener('click', () => jump(0));
$('toEnd').addEventListener('click', () => jump(ui.alg.moves.length));
$('stepBack').addEventListener('click', () => step(-1));
$('stepForward').addEventListener('click', () => step(1));
$('prevCase').addEventListener('click', () => neighbourCase(-1));
$('nextCase').addEventListener('click', () => neighbourCase(1));
$('resetView').addEventListener('click', () => viewer.resetView());

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target.tagName;
  const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  if (e.key === ' ') {
    if (tag === 'BUTTON' || typing) return;
    e.preventDefault();
    togglePlay();
  } else if (typing) {
    return;
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    step(1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    step(-1);
  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    neighbourCase(1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    neighbourCase(-1);
  } else if (e.key === 'Home') {
    e.preventDefault();
    jump(0);
  } else if (e.key === 'End') {
    e.preventDefault();
    jump(ui.alg.moves.length);
  }
});

function openFromHash() {
  const c = caseById(location.hash.slice(1));
  if (!c) return false;
  if (!ui.set || ui.set.id !== c.setId) selectSet(SETS.find((s) => s.id === c.setId), c);
  else if (ui.current !== c) selectCase(c);
  return true;
}
window.addEventListener('hashchange', openFromHash);

if (!openFromHash()) selectSet(SETS[0]);
