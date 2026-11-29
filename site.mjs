import { tokenizeWosy } from './wosy-highlight.mjs';
import { games } from './games.mjs';

const byId = id => document.getElementById(id);
function highlight(node, source = node.textContent) {
    const fragment = document.createDocumentFragment();
    for (const { kind, text } of tokenizeWosy(source)) {
        if (kind === 'plain') {
            fragment.append(text);
            continue;
        }
        const span = document.createElement('span');
        span.className = 'tok-' + kind;
        span.textContent = text;
        fragment.append(span);
    }
    node.replaceChildren(fragment);
}
document.querySelectorAll('[data-highlight]').forEach(node => highlight(node));

const gamesBase = 'https://wosyai.github.io/demos-preview/';
let activeGame = null;
function setView(source) {
    byId('show-game').setAttribute('aria-pressed', String(!source));
    byId('show-source').setAttribute('aria-pressed', String(source));
    byId('game-panel').hidden = source;
    byId('source-panel').hidden = !source;
}
function selectGame(key) {
    if (key === activeGame) return;
    const data = games[key];
    if (!data) return;
    activeGame = key;
    document.querySelectorAll('[data-game]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.game === key));
    });
    const gameUrl = new URL(key + '/', gamesBase);
    byId('game-tag').textContent = data.tag;
    byId('game-name').textContent = data.name;
    byId('game-description').textContent = data.description;
    byId('launch-game').textContent = 'Launch ' + data.name + ' ↗';
    byId('open-game').href = gameUrl.href;
    byId('source-name').textContent = key + '/engine.w';
    byId('full-source').href = 'https://github.com/wosyai/demos/blob/' + data.ref + '/' + key + '/engine.w#L' + data.start + '-L' + data.end;
    byId('source-caption').textContent = data.caption;
    highlight(byId('game-source'), data.source);
    byId('game-frame').replaceChildren();
    byId('game-placeholder').hidden = false;
}
document.querySelectorAll('[data-game]').forEach(button => {
    button.addEventListener('click', () => selectGame(button.dataset.game));
});
byId('show-game').addEventListener('click', () => setView(false));
byId('show-source').addEventListener('click', () => setView(true));
byId('launch-game').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.src = byId('open-game').href;
    frame.title = 'Play ' + games[activeGame].name;
    frame.allow = 'fullscreen; gamepad';
    frame.allowFullscreen = true;
    frame.tabIndex = 0;
    byId('game-frame').replaceChildren(frame);
    byId('game-placeholder').hidden = true;
    frame.focus();
});
selectGame('orbital');

const unixInstall = [
    'mkdir -p "$HOME/.local/bin"',
    'install -m 755 ./wosy "$HOME/.local/bin/wosy"',
    'export PATH="$HOME/.local/bin:$PATH"',
    'wosy --help',
].join('\n');
const platforms = {
    linux: ['In a terminal, open the extracted Linux archive. These commands install wosy for your user and make it available in this shell.', unixInstall],
    macos: ['In a terminal, open the extracted macOS archive. Select the archive that matches your Mac’s processor.', unixInstall],
    windows: ['In PowerShell, open the extracted Windows archive. These commands install wosy for your user and make it available in this shell.', [
        '$bin = Join-Path $HOME ".local\\bin"',
        'New-Item -ItemType Directory -Force $bin | Out-Null',
        'Copy-Item .\\wosy.exe $bin',
        '$env:Path = "$bin;$env:Path"',
        'wosy --help',
    ].join('\n')],
};
document.querySelectorAll('[data-platform]').forEach(button => {
    button.addEventListener('click', () => {
        const key = button.dataset.platform;
        byId('platform-copy').textContent = platforms[key][0];
        byId('install-command').textContent = platforms[key][1];
        document.querySelectorAll('[data-platform]').forEach(item => {
            item.setAttribute('aria-pressed', String(item === button));
        });
    });
});
byId('copy-cli').addEventListener('click', async () => {
    const code = byId('cli-code');
    try {
        await navigator.clipboard.writeText(code.textContent);
        byId('copy-status').textContent = 'Commands copied.';
    } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        byId('copy-status').textContent = 'Commands selected. Copy them from the code block.';
    }
});
