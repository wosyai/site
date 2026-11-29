import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalog} from './game-sources/catalog.mjs';
import {games} from './games.mjs';
import {pageStarts,splitLines,PAGE_SIZE} from './game-reader.mjs';
for(const [id,entry] of Object.entries(catalog)){
 const raw=readFileSync(new URL(entry.files['engine.w'].url,import.meta.url));
 assert.equal(createHash('sha256').update(raw).digest('hex'),entry.files['engine.w'].sha256);
 const lines=splitLines(raw.toString()),starts=pageStarts(lines.length,games[id].start);
 assert.ok(starts.includes(games[id].start-1));assert.equal(starts[0],0);
 assert.deepEqual(starts.flatMap((v,i)=>{let arr=lines.slice(v,starts[i+1]);assert.ok(arr.length<=PAGE_SIZE);return arr}),lines);
 assert.equal(lines.slice(games[id].start-1,games[id].end).join('\n').trim(),games[id].source.trim());
 console.log(id,raw.length+' bytes, '+lines.length+' lines, '+Object.keys(entry.files).length+' files.');
}
