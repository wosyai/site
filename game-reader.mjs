import { games } from './games.mjs';
import { catalog } from './game-sources/catalog.mjs';
import { tokenizeWosy } from './wosy-highlight.mjs';

export const PAGE_SIZE=24;
export function splitLines(text){
  const lines=text.replace(/\r\n/g,'\n').split('\n');
  if(lines.length>1 && lines.at(-1)==='') lines.pop();
  return lines;
}
export function pageStarts(count, focus){
  // Place the interesting routine at the top, while keeping every source line reachable.
  const start=Math.max(0,Math.min(count-1,focus-1));
  const starts=[];
  for(let i=0;i<start;i+=PAGE_SIZE) starts.push(i);
  for(let i=start;i<count;i+=PAGE_SIZE) starts.push(i);
  return starts.length?starts:[0];
}
export function initGames(root){
  const get=s=>root.querySelector(s), files=get('[data-file]'), pages=get('[data-pages]'), code=get('[data-code]'), status=get('[data-reader-status]'), frame=get('iframe');
  const option=(value,text)=>new Option(text,String(value));
  let game='',version=0,rows=[],starts=[];
  function paint(){
    const i=pages.selectedIndex,a=starts[i],b=starts[i+1]??rows.length;
    const out=document.createDocumentFragment();
    for(let j=a;j<b;j++){
      const row=document.createElement('span');row.className='reader-row';row.dataset.line=j+1;
      for(const t of tokenizeWosy(rows[j])){
        if(['plain','ws'].includes(t.kind)){row.append(document.createTextNode(t.text));continue}
        const s=document.createElement('span');s.className='tok-'+t.kind;s.textContent=t.text;row.append(s);
      }
      out.append(row);if(j+1<b)out.append(document.createTextNode("\n"));
    }
    code.replaceChildren(out);code.parentElement.scrollTop=0;code.parentElement.scrollLeft=0;
  }
  async function load(){
    const id=++version,k=game,f=files.value,item=catalog[k].files[f],a=get('[data-download]');
    a.href=item.url;if(item.url.startsWith('./')){a.download=f.split('/').at(-1);a.textContent='Download file'}else{a.removeAttribute('download');a.textContent='Raw file'}
    pages.disabled=true;pages.replaceChildren();code.replaceChildren();status.textContent='Loading source…';
    try{
      const r=await fetch(item.url,{credentials:'omit'});
      if(!r.ok)throw new Error('fetch');
      const text=await r.text();if(id!==version)return;
      const focus=f==='engine.w'?games[k].start:1;
      rows=splitLines(text);starts=pageStarts(rows.length,focus);
      pages.replaceChildren(...starts.map((x,i)=>option(x,(x+1)+'–'+(starts[i+1]??rows.length))));
      pages.value=String(Math.max(0,Math.min(rows.length-1,focus-1)));pages.disabled=false;status.textContent='';paint();
    }catch{if(id===version)status.textContent='Could not load this file. Use the file link above to open the original.'}
  }
  function choose(k){
    if(!Object.hasOwn(catalog,k)||game===k)return;
    game=k;const g=games[k],rec=catalog[k],route='https://wosyai.github.io/demos-preview/'+k+'/';
    if(frame.getAttribute('src')!==route)frame.src=route;
    frame.title='Play '+g.name;get('[data-open]').href=route;
    get('[data-description]').textContent=g.description;get('[data-caption]').textContent=g.caption;
    const rev=get('[data-revision]');rev.href='https://github.com/wosyai/demos/tree/'+rec.ref+'/'+k;rev.textContent='Source @ '+rec.ref.slice(0,7);
    for(const tab of root.querySelectorAll('[data-game]')){if(tab.dataset.game===k)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current')}
    files.replaceChildren(...Object.keys(rec.files).map(x=>option(x,x)));files.disabled=files.options.length<2;
    load();
  }
  for(const tab of root.querySelectorAll('[data-game]'))tab.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();choose(tab.dataset.game)});
  files.addEventListener('change',()=>{get('[data-caption]').textContent=files.value==='engine.w'?games[game].caption:files.value;load()});
  // A driver may reject WebGL even when its API exists; release the test context immediately.
  let graphicsOK=false;
  try {
    const gl=document.createElement('canvas').getContext('webgl2');
    graphicsOK=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{}
  if(!graphicsOK){
    const note=get('[data-graphics]');note.hidden=false;note.textContent='WebGL 2 is unavailable in this browser. You can still read every line of the game engine here.';
  }
  pages.addEventListener('change',paint);choose('orbital');
}
if(typeof document!=='undefined'){const root=document.querySelector('#games');if(root)initGames(root)}
