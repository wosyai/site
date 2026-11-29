import { tokenizeWosy } from './wosy-highlight.mjs';

const byId = id => document.getElementById(id);
const code = byId('thrust-code');
const original = code.textContent;
const variants = {
    bounded: {
        source: original,
        file: 'thrust.w',
        note: 'The original thruster caps its output at 80. This check calls it with 91.',
    },
    changed: {
        source: original.replace('{ 80 } else', '{ 90 } else'),
        file: 'thrust-changed.w',
        note: 'The edit raises the cap to 90. The same call now breaks the rule.',
        rejected: true,
    },
    fixed: {
        source: original.replace('requested > 80) { 80 } else { requested }', 'requested > 75) { 80 } else { requested + 5 }'),
        file: 'thrust-fixed.w',
        note: 'The correction adds the boost below the cap and limits higher requests to 80.',
    },
};

function highlight(target, source, changedRowClass = '') {
    const fragment = document.createDocumentFragment();
    const rows = source.split('\n');
    const tokens = tokenizeWosy(source);
    let line = 0, row = newRow();
    function newRow() {
        const el = document.createElement('span');
        el.className = 'specimen-line';
        if (changedRowClass && rows[line]?.includes('u8 thrust = ')) el.classList.add(changedRowClass);
        return el;
    }
    for (const { kind, text } of tokens) {
        text.split('\n').forEach((part, i) => {
            if (i > 0) {
                fragment.append(row, '\n');
                ++line;
                row = newRow();
            }
            if (!part) return;
            if (kind === 'plain') row.append(part);
            else {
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

function setExample(key) {
    const example = variants[key];
    for (const id of Object.keys(variants)) byId(id).setAttribute('aria-pressed', String(id === key));
    highlight(code, example.source, key === 'changed' ? 'changed-line' : key === 'fixed' ? 'fixed-line' : '');
    byId('step-description').textContent = example.note;
    const state = byId('check-state');
    state.dataset.result = example.rejected ? 'fail' : 'pass';
    state.textContent = example.rejected ? 'Exit 1' : 'Exit 0';
    const output = byId('check-output');
    output.textContent = example.rejected ? 'Thrust exceeds 80.' : 'No diagnostics.';
    output.classList.toggle('is-refutation', !!example.rejected);
    byId('thrust-download').href = 'examples/' + example.file;
}
for (const key of Object.keys(variants)) byId(key).addEventListener('click', () => setExample(key));
highlight(code, original);
const memory = byId('memory-code');
highlight(memory, memory.textContent);

byId('copy-start').addEventListener('click', async () => {
    const node = byId('start-commands');
    const status = byId('copy-result');
    try {
        await navigator.clipboard.writeText(node.textContent);
        status.textContent = 'Prompt copied.';
    } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(node);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = 'Selected. Press Ctrl+C or ⌘C to copy.';
    }
});
