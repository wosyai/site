// Display lexer for read-only examples. Syntax source: wosyai/lang,
// crates/wosy-syntax/src/grammar.pest. Not a checker or a Wosy parser.
// Tokens are unescaped source: render with textContent, never innerHTML.
const keywords = new Set('fn if else struct enum copy namespace extern generic overload unsafe match'.split(' '));
const proofWords = new Set('proof for where forall exists ensures decreases'.split(' '));
const primitive = new Set('unit bool char i8 i16 i32 i64 i128 u8 u16 u32 u64 u128 f32 f64'.split(' '));
const contracts = new Set(['require', 'narrow', 'old']);

// In particular: comments begin with #, not //; quoted literals preserve #.
// Quoted fragments that are missing a closing quote stop before the next line.
const lex = /(?<ws>[ \t\r\n]+)|(?<comment>#[^\r\n]*)|(?<string>"(?:\\[^\r\n]|[^"\\\r\n])*(?:"|\\?(?=[\r\n]|$))|'(?:\\[^\r\n]|[^'\\\r\n])*(?:'|\\?(?=[\r\n]|$)))|(?<marker>%%(?:start|end)\b)|(?<id>[A-Za-z_][A-Za-z_0-9]*)|(?<number>0[xXbBoO][A-Za-z\d_]*|\d[\d_]*(?:\.[\d_]*(?:[eE][+-]?[A-Za-z\d_]*)?|[eE][+-]?[A-Za-z\d_]*|[A-Za-z\d_]*))|(?<operator>::|->|=>|\+@|&&|\|\||<<|>>|<=|>=|!=|==|[&*][?!]|[=+*/%&|^~!<>-])|(?<punctuation>[.,;:(){}\[\]])|(?<plain>[\s\S])/gy;

export function tokenizeWosy(source) {
  if (typeof source !== 'string') throw new TypeError('Expected Wosy source text');
  const tokens = [], code = [], names = new Set(), modules = new Set(['core']);
  lex.lastIndex = 0;
  let match;
  while ((match = lex.exec(source)) !== null) {
    const g = match.groups;
    const kind = g.ws ? 'plain' : g.comment ? 'comment' : g.string ? 'string' :
      g.marker ? 'marker' : g.id ? 'id' : g.number ? 'number' : g.operator ? 'operator' :
      g.punctuation ? 'punctuation' : 'plain';
    const token = {kind, text: match[0]};
    tokens.push(token);
    if (!g.ws && !g.comment) code.push(token);
  }
  // Linear passes so declarations can color later and earlier uses alike.
  for (let i = 0; i < code.length; ++i) {
    if (code[i].kind !== 'id') continue;
    const prev = code[i-1]?.text, twice = code[i-2]?.text, next = code[i+1]?.text, after = code[i+2]?.text;
    if (['struct','enum','generic'].includes(prev) || (prev === 'copy' && ['struct','enum'].includes(twice))) names.add(code[i].text);
    if (next === '=' && ['extern','namespace'].includes(after)) modules.add(code[i].text);
  }
  for (let i = 0; i < code.length; ++i) {
    const t = code[i];
    if (t.kind !== 'id') continue;
    const s=t.text, prev=code[i-1]?.text, next=code[i+1]?.text, after=code[i+2]?.text;
    const coreMember = prev === '.' && code[i-2]?.text === 'core';
    t.kind = coreMember && contracts.has(s) ? 'proof' : coreMember ? 'builtin' :
      s === 'true' || s === 'false' ? 'literal' : primitive.has(s) ? 'type' :
      keywords.has(s) ? 'keyword' : proofWords.has(s) ? 'proof' :
      names.has(s) ? 'type' : modules.has(s) ? 'namespace' :
      next === '(' || next === '=' && (after === 'fn' || after === 'overload') ? 'function' :
      prev === '.' || prev === '::' ? 'field' : 'plain';
  }
  return tokens;
}
export default tokenizeWosy;
