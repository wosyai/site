import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import main, {tokenizeWosy as lex} from './wosy-highlight.mjs';
const kinds=(code,s)=>lex(code).filter(t=>t.text===s).map(t=>t.kind);
assert.equal(main,lex);
const sample=`%%start
math = namespace app "src/math.w";
struct copy Record { u8 value; }
generic T;
T(T) identity = fn(value){ value };
i32(i32) add_one = fn(value) { value + 1 };
proof grows for add_one(value) -> (out) ensures (out > value) { core.require(out > value); }
# TODO: inspect "syntax" / <script>
%%end`;
for(const [s,kind] of [['%%start','marker'],['%%end','marker'],['math','namespace'],['namespace','keyword'],['Record','type'],['T','type'],['u8','type'],['fn','keyword'],['add_one','function'],['proof','proof'],['ensures','proof'],['require','proof']]) assert(kinds(sample,s).every(x=>x===kind) && kinds(sample,s).length);
const strings=String.raw`"x#y\"z" '#' '\u{42}' "<img src=x>"`;
assert.equal(lex(strings).filter(t=>t.kind==='string').length,4);
assert(!lex(strings).some(t=>t.kind==='comment'));
for(const s of ['0xFF','0b1111','0o72','3_000.0','1e-12','0.28']) assert.deepEqual(lex(s),[{kind:'number',text:s}]);
for(const s of ['+@','!=','>>','&!','*?','::','->','=>']) assert.deepEqual(lex(s),[{kind:'operator',text:s}]);
assert.deepEqual(kinds('old_value = core.old(x);', 'old_value'),['plain']);
assert.deepEqual(kinds('point.x = core.int_extend<u64>(1);','int_extend'),['builtin']);
assert.deepEqual(kinds('point.x', 'x'),['field']);
assert.deepEqual(kinds('core.narrow(true);', 'true'),['literal']);
const fixtures=[sample,strings,'','"unterminated\\\r\n# still a comment','</script>\r\n👨🏼‍🚀',...process.argv.slice(2).map(p=>readFileSync(p,'utf8'))];
for(const src of fixtures){const tokens=lex(src);assert.equal(tokens.map(t=>t.text).join(''),src);assert(tokens.every(t=>t.text.length>0 && t.kind!=='id'));}
console.log('PASS: Wosy display lexer, token categories, exact source round trips; external source files:',process.argv.length-2);
