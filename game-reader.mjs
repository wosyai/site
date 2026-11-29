import { games } from './games.mjs';
import { catalog } from './game-sources/catalog.mjs';
import { tokenizeWosy } from './wosy-highlight.mjs';

export const LINE_HEIGHT = 22;
export function splitLines(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  if (lines.length > 1 && lines.at(-1) === '') lines.pop();
  return lines;
}

export function initGames(root) {
  const get = s => root.querySelector(s);
  const tabs = [...root.querySelectorAll('[data-mode]')];
  const frame = get('iframe');
  const play = get('#game-panel-play');
  const source = get('#game-panel-source');
  const code = get('[data-code]');
  const scroller = get('.reader-code');
  const status = get('[data-reader-status]');
  const choices = [...root.querySelectorAll('[data-game]')];
  const docs = new Map();
  let game = '', mode = 'play', version = 0;
  const probe = () => {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (gl) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return true;
      }
    } catch {}
    return false;
  };
  function draw(lines, focus) {
    const fragment = document.createDocumentFragment();
    // Source is mounted only when selected. Keep the full file in the DOM
    // for browser find, keyboard navigation and copying; no per-token JS events.
    for (const [i, line] of lines.entries()) {
      const row = document.createElement('span');
      row.className = i === focus - 1 ? 'reader-row reader-focus' : 'reader-row';
      row.dataset.line = i + 1;
      for (const t of tokenizeWosy(line)) {
        if (t.kind === 'plain' || t.kind === 'ws') row.append(t.text);
        else {
          const token = document.createElement('span');
          token.className = 'tok-' + t.kind;
          token.textContent = t.text;
          row.append(token);
        }
      }
      if (i < lines.length - 1) row.append('\n');
      fragment.append(row);
    }
    code.replaceChildren(fragment);
    scroller.scrollTop = (focus - 1) * LINE_HEIGHT;
    scroller.scrollLeft = 0;
  }
  async function load() {
    const request = ++version, k = game;
    const g = games[k], item = catalog[k].files['engine.w'];
    get('[data-caption]').textContent = g.caption;
    get('[data-download]').href = item.url;
    const rev = get('[data-revision]'), ref = catalog[k].ref;
    rev.href = 'https://github.com/wosyai/demos/tree/' + ref + '/' + k;
    rev.textContent = 'Repository @ ' + ref.slice(0, 7);
    if (code.dataset.game === k) return;
    code.replaceChildren();
    code.dataset.game = '';
    status.textContent = 'Loading source…';
    try {
      if (!docs.has(k)) {
        const response = await fetch(item.url);
        if (!response.ok) throw new Error('Source unavailable');
        docs.set(k, splitLines(await response.text()));
      }
      if (request !== version || mode !== 'source') return;
      draw(docs.get(k), g.start);
      code.dataset.game = k;
      status.textContent = '';
    } catch {
      if (request === version) status.textContent = 'Could not load this file. Use Download engine.w to open it directly.';
    }
  }
  function show(next) {
    if (next === mode) return;
    mode = next;
    play.hidden = next !== 'play';
    source.hidden = next !== 'source';
    for (const tab of tabs) {
      const active = tab.dataset.mode === next;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    if (next === 'source') load();
  }
  function choose(k) {
    if (!Object.hasOwn(catalog,k) || game === k) return;
    game = k;
    const route = 'https://wosyai.github.io/demos-preview/' + k + '/';
    if (frame.getAttribute('src') !== route) frame.src = route;
    frame.title = 'Play ' + games[k].name;
    get('[data-open]').href = route;
    get('[data-description]').textContent = games[k].description;
    for (const tab of choices) {
      if (tab.dataset.game === k) tab.setAttribute('aria-current','true');
      else tab.removeAttribute('aria-current');
    }
    if (mode === 'source') load();
  }
  for (const link of choices) link.addEventListener('click', e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    choose(link.dataset.game);
  });
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => show(tab.dataset.mode));
    tab.addEventListener('keydown', e => {
      const next = {ArrowLeft:1-i, ArrowRight:1-i, Home:0, End:1}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      show(tabs[next].dataset.mode);
      tabs[next].focus();
    });
  });
  get('.game-modes').hidden = false;
  get('[data-graphics]').hidden = probe();
  choose('orbital');
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('#games');
  if (root?.querySelector('.game-modes')) initGames(root);
}
