import { tokenizeWosy } from './wosy-highlight.mjs';

const byId = id => document.getElementById(id);
const code = byId('thrust-code');
const original = code.textContent;
const modified = original.replace('{ 80 } else', '{ 90 } else');

function highlight(target, source) {
    const fragment = document.createDocumentFragment();
    const rows = source.split('\n');
    const tokens = tokenizeWosy(source);
    let line = 0, row = newRow();
    function newRow() {
        const el = document.createElement('span');
        el.className = 'specimen-line';
        if (rows[line]?.includes('{ 90 } else')) el.classList.add('changed-line');
        return el;
    }
    for (const { kind, text } of tokens) {
        const parts = text.split('\n');
        parts.forEach((part, i) => {
            if (i > 0) {
                fragment.append(row, '\n');
                ++line;
                row = newRow();
            }
            if (!part) return;
            if (kind === 'plain') {
                row.append(part);
            } else {
                const span = document.createElement('span');
                span.className = 'tok-' + kind;
                span.textContent = part;
                row.append(span);
            }
        });
    }
    fragment.append(row);
    target.replaceChildren(fragment);
}

function setExample(isChanged) {
    byId('bounded').setAttribute('aria-pressed', String(!isChanged));
    byId('changed').setAttribute('aria-pressed', String(isChanged));
    highlight(code, isChanged ? modified : original);
    const state = byId('check-state');
    state.dataset.result = isChanged ? 'fail' : 'pass';
    state.textContent = isChanged ? 'Exit 1' : 'Exit 0';
    const output = byId('check-output');
    output.textContent = isChanged ? 'Thrust exceeds 80.' : 'For the call with 91, the bound holds. The compiler prints nothing.';
    output.classList.toggle('is-refutation', isChanged);
    byId('thrust-download').href = isChanged ? 'examples/thrust-changed.w' : 'examples/thrust.w';
}

byId('bounded').addEventListener('click', () => setExample(false));
byId('changed').addEventListener('click', () => setExample(true));
byId('show-change').addEventListener('click', () => setExample(true));
highlight(code, original);

byId('copy-start').addEventListener('click', async () => {
    const node = byId('start-commands');
    const status = byId('copy-result');
    try {
        await navigator.clipboard.writeText(node.textContent);
        status.textContent = 'Copied.';
    } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Selected. Press Ctrl+C or ⌘C to copy.';
    }
});
