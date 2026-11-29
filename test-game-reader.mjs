import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalog} from './game-sources/catalog.mjs';
import {games} from './games.mjs';
import {splitLines} from './game-reader.mjs';
const fragment = readFileSync(new URL('./games-section.html', import.meta.url), 'utf8');
assert.equal(fragment.match(/<iframe /g)?.length,1);
assert.doesNotMatch(fragment, /<select[ >]/);
assert.match(fragment, /<iframe[^>]*src="https:\/\/wosyai\.github\.io\/demos-preview\/orbital\/"[^>]*loading="lazy"/);
assert.equal(fragment.match(/ role="tab" /g)?.length,2);
assert.deepEqual(splitLines('a\r\nb\r\n'), ['a','b']);
for (const [id,entry] of Object.entries(catalog)) {
  const raw = readFileSync(new URL(entry.files['engine.w'].url,import.meta.url));
  assert.equal(createHash('sha256').update(raw).digest('hex'),entry.files['engine.w'].sha256);
  const lines=splitLines(raw.toString());
  assert.equal(lines.slice(games[id].start-1,games[id].end).join('\n').trim(),games[id].source.trim());
  console.log(id,raw.length+' bytes, '+lines.length+' lines.');
}

import {initGames, LINE_HEIGHT} from './game-reader.mjs';
class Element {
  dataset = {};
  attrs = {};
  children = [];
  events = {};
  writes = 0;
  set src(value) {this.setAttribute('src',value); this.writes++}
  getAttribute(k){return this.attrs[k] ?? null}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  addEventListener(k,f){this.events[k]=f}
  append(item){this.children.push(item)}
  replaceChildren(...items){this.children=items}
  focus(){this.focused=true}
  getContext(){return null}
  click(extra={}){
    const e={button:0,preventDefault(){this.prevented=true},...extra};
    this.events.click(e);return e;
  }
}
const playTab=new Element(),sourceTab=new Element();
playTab.dataset.mode='play';sourceTab.dataset.mode='source';
const titleLinks=Object.keys(catalog).map(game=>Object.assign(new Element(),{dataset:{game}}));
const elements=new Map();
const get=k=>{if(!elements.has(k))elements.set(k,new Element());return elements.get(k)};
const root={querySelector:get,querySelectorAll:s=>s==='[data-mode]'?[playTab,sourceTab]:titleLinks};
const frame=get('iframe');
frame.setAttribute('src','https://wosyai.github.io/demos-preview/orbital/');
const fetches=[];
globalThis.document={createElement:()=>new Element(),createDocumentFragment:()=>new Element()};
globalThis.fetch=async url=>{fetches.push(url);return {ok:true,text:async()=>readFileSync(new URL(url,import.meta.url),'utf8')}};
const tick=()=>new Promise(r=>setImmediate(r));
initGames(root);
assert.equal(frame.writes,0);
assert.equal(fetches.length,0);
sourceTab.click();await tick();
assert.equal(frame.writes,0);
assert.equal(fetches.length,1);
assert.equal(get('[data-code]').children[0].children.length,2544);
assert.equal(get('.reader-code').scrollTop,(games.orbital.start-1)*LINE_HEIGHT);
playTab.click();sourceTab.click();await tick();
assert.equal(frame.writes,0);
assert.equal(fetches.length,1);
const flight=titleLinks.find(el=>el.dataset.game==='flight');
assert.equal(flight.click({ctrlKey:true}).prevented,undefined);
assert.equal(frame.writes,0);
assert.equal(flight.click().prevented,true);await tick();
assert.equal(frame.getAttribute('src'),'https://wosyai.github.io/demos-preview/flight/');
assert.equal(frame.writes,1);
assert.equal(fetches.length,2);
assert.equal(get('[data-code]').children[0].children.length,2843);
sourceTab.events.keydown({key:'Home',preventDefault(){}});
assert.equal(playTab.focused,true);
assert.equal(get('#game-panel-play').hidden,false);
assert.equal(frame.writes,1);
console.log('Navigation: lazy source, keyboard tab, no frame reload on mode change, title switch.');
