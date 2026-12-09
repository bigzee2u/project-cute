/* Sheets, popup, lists, decks, leaders, settings, events */
let SEARCH_SESSION=null;
function dismissSheet(d){
  if(!d)return;
  const restore=d.dataset.sheet==='lq'&&SEARCH_SESSION;
  d.remove();
  if(restore){SEARCH_SESSION=null;S=restore.S;VIEW=restore.VIEW;PTGT=restore.PTGT;CUR=restore.CUR;SHOWN=restore.SHOWN;CURCARD=restore.CURCARD;CARDSEQ=restore.CARDSEQ;CSI=restore.CSI;FSL=null;if(['search','results','adv'].includes(stack[stack.length-1]?.name))render(true)}
}
function sheet(title,html,id){
  closeSheet(id);
  const d=document.createElement('div');d.className='sheetbg';d.dataset.sheet=id||'s';
  const under=document.querySelector('.sheetbg');
  d.innerHTML=`<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="grab"></div><div class="hd">${under?'<button class="sback" data-act="closesheet" aria-label="Back">‹</button>':''}<h2>${esc(title)}</h2><button class="x" data-act="closesheet" aria-label="Close">×</button></div><div class="bd">${html}</div></div>`;
  d.addEventListener('click',e=>{if(e.target===d)dismissSheet(d)});
  document.body.appendChild(d);return d}
function closeSheet(id){[...document.querySelectorAll('.sheetbg'+(id?`[data-sheet="${id}"]`:''))].reverse().forEach(dismissSheet)}
/* ---- list helpers ---- */
const listById=id=>ST.lists.find(l=>l.id===id);
const maxCopies=c=>/you may have any number of this card in your deck/i.test(c.text||'')?Infinity:4;
function addCard(lid,cid,d){
  const L=listById(lid);if(!L)return 0;
  if(L.type==='buy'){const x=L.cards[cid]||(L.cards[cid]={need:0,have:0});x.need=Math.max(0,x.need+d);x.have=Math.min(x.have,x.need);L.ts=Date.now();save();return x.need}
  let n=(L.cards[cid]||0)+d;
  if(L.type==='deck'&&d>0)n=Math.min(Math.max(maxCopies(BY[cid]),L.cards[cid]||0),n);
  if(L.type==='loop')n=Math.min(n,1);
  if(n<=0)delete L.cards[cid];else L.cards[cid]=n;
  L.ts=Date.now();save();return Math.max(n,0)}
function ownedN(id){return ST.owned[id]||0}
/* ---- tappable card text ---- */
let NAMESET=null;
const tl=(k,v,label,cls)=>`<a href="#" class="tlink ${cls||''}" data-act="tlink" data-k="${k}" data-v="${esc(v)}">${label==null?esc(v):label}</a>`;
function linkText(s){
  if(!NAMESET)NAMESET=new Set(CARDS.map(c=>c.name));
  return esc(s).replace(/\[([^\]]+)\]|\{([^}]+)\}/g,(m,b,t)=>{
    if(t){const v=t.replace(/&#39;/g,"'").replace(/&amp;/g,'&');return '{'+tl('type',v,esc(v))+'}'}
    const v=b.replace(/&#39;/g,"'").replace(/&amp;/g,'&');
    const k=HAS.includes(v)?'has':NAMESET.has(v)?'nameinc':'mention';
    return '['+tl(k,v,esc(v))+']'})}
const typeLinks=ts=>ts.map(t=>tl('type',t)).join(' / ');
/* ---- card popup ---- */
function legalWhy(c){
  const b=c.block==null?'no block listed':'Block '+c.block+' (highest of all printings)';
  if(BANNED.has(c.id))return {ok:false,t:'Not legal — on Bandai’s banned list'};
  if(c.block!=null&&c.block>=2)return {ok:true,t:'Legal in Standard — '+b};
  if(c.block==null)return {ok:true,t:'Legal in Standard — '+b};
  if(STILL.has(c.id))return {ok:true,t:'Legal in Standard — '+b+', but on Bandai’s permitted list'};
  return {ok:false,t:'Not legal in Standard — '+b+', not on Bandai’s permitted lists'}}
let PTGT='';
function addBar(id,ctx){
  const tg=PTGT&&listById(PTGT)&&!listById(PTGT).archived?PTGT:'';const l=tg?listById(tg):null;
  if(l&&l.type!=='deck')PTAB=l.type;else if(l)PTAB='deck';
  const pp=pickerParts(id,'inline',l&&l.leader);
  const st=l?`<span class="pst lg"><button data-act="pstep" data-l="${tg}" data-id="${id}" data-d="-1" aria-label="Remove one">−</button><b data-pn="${tg}">${qtyIn(l,id)}</b><button data-act="pstep" data-l="${tg}" data-id="${id}" data-d="1" aria-label="Add one">+</button></span>`:'';
  return `<div class="addbar"><button class="addhd ${l?'':'open'}" data-act="addtoggle" aria-expanded="${l?'false':'true'}"><span class="lft"><span class="tl">${l?'Adding to':'Add to a list'}</span>${l?`<b class="tn">${esc(l.name)}</b>`:''}</span><span class="more"><em class="mo">More builds</em><em class="mc">Hide</em><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button>${st}</div>
  <div class="addpanel" id="apanel" ${l?'hidden':''}>${pp.th}<div class="pbody">${pp.body}</div>${BY[id].cat!=='Leader'?`<button class="btn line mt" data-act="cardnewbuild" data-id="${id}" style="height:44px;font-size:15px">＋ Add to a new build</button>`:''}</div>`}
let CURCARD=null;
function cardPopup(id,v,ctx={}){CURCARD={id,v,ctx};
  const c=BY[id];v=v||(ctx.deck?dver(listById(ctx.deck),id):c.ver[0][0]);
  const own=ownedN(id);
  const tg=Object.entries(ST.tags).filter(([l,a])=>a.includes(id)).map(([l])=>l);
  const dseq=ctx.deck?[listById(ctx.deck).leader,...deckCards(listById(ctx.deck)).map(x=>x.c.id)]:[];const di=dseq.indexOf(id);
  const nav=(dseq.length>1||(!ctx.deck&&CARDSEQ&&CARDSEQ.length>1))?`<button class="cnav l" data-act="cnav" data-d="-1" aria-label="Previous card">‹</button><button class="cnav r" data-act="cnav" data-d="1" aria-label="Next card">›</button>`:'';
  const T=PTGT&&listById(PTGT)&&!listById(PTGT).archived?listById(PTGT):null;
  const vlab=x=>{const p=priceOf(x[0]);return p&&p.m!=null?money(p.m):(artLabel(x[0])||'').split(' · ')[0]||x[1]||''};
  const thumb=x=>`<button class="cwt ${x[0]===v?'on':''}" data-act="pv" data-id="${id}" data-v="${x[0]}" aria-label="${esc(artLabel(x[0])||'Version')}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(x[0])}" alt=""><small>${esc(vlab(x))}</small></button>`;
  const vs=c.ver,show=vs.length>4?vs.slice(0,3):vs;
  const w=legalWhy(c);
  const html=`<div class="cw2">
   <div class="cwl"><div class="cwrap">${nav}<img referrerpolicy="no-referrer" class="cardimg" id="pimg" src="${img(v)}" alt="${esc(c.name)}" onerror="this.style.opacity=.3"></div>
    ${T&&T.type==='loop'?`<button class="btn line loopbtn" data-act="loopadd" data-id="${id}">🔁 Add to loop${loopsWith(id)?` · in ${loopsWith(id)}`:''}</button>`:''}
    ${c.cat!=='Leader'?(T?`<div class="cwadd"><div class="lft"><small>Adding to</small><b>${esc(T.name)}</b></div><span class="pst lg"><button data-act="pstep" data-l="${T.id}" data-id="${id}" data-d="-1" aria-label="Remove one">−</button><b data-pn="${T.id}">${qtyIn(T,id)}</b><button data-act="pstep" data-l="${T.id}" data-id="${id}" data-d="1" aria-label="Add one">+</button></span></div>`:'')+`<div class="cwbtns"><button class="cwb" data-act="cwother" aria-expanded="${T?'false':'true'}">${T?'Add to other builds':'Add to a build or list'}</button><button class="cwb" data-act="cardnewbuild" data-id="${id}">＋ Add to new</button></div>`:`<button class="btn" data-act="leader" data-id="${id}">See cards for this Leader</button>`}
   </div>
   <div class="cwr">
    ${vs.length>1?`<div class="cwths">${show.map(thumb).join('')}${vs.length>4?`<button class="cwt cwall" data-act="cwall">View all<br>${vs.length}</button>`:''}</div>`:''}
    ${c.text?`<div class="efx">${linkText(c.text)}</div>`:''}${c.trig?`<div class="efx">${linkText(c.trig)}</div>`:''}
    ${c.types.length?`<div class="hint cwtypes">${typeLinks(c.types)}</div>`:''}
   </div></div>
  ${vs.length>4?`<div class="cwallg" id="cwallg" hidden>${vs.map(thumb).join('')}</div>`:''}
  ${c.cat!=='Leader'?`<div class="addpanel" id="apanel" ${T?'hidden':''}>${(()=>{if(T&&T.type!=='deck')PTAB=T.type;else if(T)PTAB='deck';const pp=pickerParts(id,'inline',T&&T.leader);return pp.th+'<div class="pbody">'+pp.body+'</div>'})()}</div>`:''}
  ${w.ok?'':`<div class="warn" style="margin:8px 0">✗ ${esc(w.t)}</div>`}
  ${c.alias.length?`<div class="hint">Also counts as: ${c.alias.map(esc).join(', ')}</div>`:''}
  <div class="efx ownrow"><span>I own</span><span class="v stepper"><button data-act="own" data-id="${id}" data-d="-1">−</button><b id="ownn">${own}</b><button data-act="own" data-id="${id}" data-d="1">+</button></span></div>
  ${tg.length?`<div class="hint mt">Tagged to: ${tg.map(l=>`<a href="#" data-act="leader" data-id="${l}">${esc(BY[l].name)}</a>`).join(', ')}</div>`:''}
  <div class="acts">
    ${c.cat==='Leader'?'':`<button class="btn sec" data-act="tagleader" data-id="${id}">Tag to a Leader</button>`}
    ${ctx.deck?`<button class="btn sec" data-act="cover" data-deck="${ctx.deck}" data-v="${v}">Use this art as the deck cover</button>`:''}
    <a class="btn sec" href="${tcg(c)}" target="_blank" rel="noopener">TCGplayer ›</a>
  </div>`;
  const sh=sheet(c.name,html,'card');sh.querySelector('.sheet').classList.add('glass','cardsheet');{const h=sh.querySelector('.hd h2');if(h)h.innerHTML=`${esc(c.name)} <small class="cnum">${c.id}</small>`}
  const bd=$('.sheetbg[data-sheet="card"] .bd');bd.dataset.ctx=JSON.stringify(ctx)}
let CARDSEQ=null,CSI=0;
function cardNav(dir){
  const bd=document.querySelector('.sheetbg[data-sheet="card"] .bd');if(!bd)return;
  let ctx={};try{ctx=JSON.parse(bd.dataset.ctx||'{}')}catch(e){}
  if(!ctx.deck){
    if(!CARDSEQ||CARDSEQ.length<2)return;
    CSI=(CSI+dir+CARDSEQ.length)%CARDSEQ.length;const x=CARDSEQ[CSI];cardPopup(x[0],x[1]||undefined,ctx);return}
  const l=listById(ctx.deck);if(!l)return;
  const seq=[l.leader,...deckCards(l).map(x=>x.c.id)];if(seq.length<2)return;
  const cur=(document.querySelector('.sheetbg[data-sheet="card"] [data-act="own"]')||{dataset:{}}).dataset.id;
  const i=seq.indexOf(cur);cardPopup(seq[(i+dir+seq.length)%seq.length],undefined,ctx)}
/* ---- pickers ---- */
let PTAB='deck';
const qtyIn=(l,cid)=>{const q=l.cards[cid];return typeof q==='object'?q.need:(q||0)};
const cdots=cols=>[...cols].map(x=>`<i class="cd" style="background:${HEX[x]}"></i>`).join('');
function pickerParts(cid,mode,openL){
  const c=BY[cid];const ls=ST.lists.filter(l=>!l.archived);
  const tabs=[['deck','Decks'],['loop','Loops'],['wish','Wish lists'],['buy','Buy lists']];
  const th=`<div class="ptabs">${tabs.map(t=>`<button class="${PTAB===t[0]?'on':''}" data-act="${mode==='inline'?'atab':'ptab'}" data-id="${cid}" data-v="${t[0]}">${t[1]}<small>${ls.filter(l=>l.type===t[0]).length}</small></button>`).join('')}</div>`;
  const stepper=l=>`<span class="pst"><button data-act="pstep" data-l="${l.id}" data-id="${cid}" data-d="-1" aria-label="Remove one">−</button><b data-pn="${l.id}">${qtyIn(l,cid)}</b><button data-act="pstep" data-l="${l.id}" data-id="${cid}" data-d="1" aria-label="Add one">+</button></span>`;
  const drow=d=>`<div class="prow"><span class="mid"><span class="pn">${esc(d.name)}</span>${d.type==='deck'?`<span class="ps">${dprog(d)}/50</span>`:''}</span>${stepper(d)}</div>`;
  let body='';
  if(PTAB==='deck'){
    const decks=ls.filter(l=>l.type==='deck'&&l.leader&&BY[l.leader]);
    const groups={};decks.forEach(d=>(groups[d.leader]=groups[d.leader]||[]).push(d));
    const fits=L=>[...c.col].every(x=>BY[L].col.includes(x));
    const keys=Object.keys(groups).sort((a,b)=>BY[a].name.localeCompare(BY[b].name));
    const grp=(L,open)=>{const ds=groups[L].sort((a,b)=>(b.ts||0)-(a.ts||0));const has=ds.some(d=>qtyIn(d,cid))||L===openL;
      return `<details class="pgrp" ${open||has?'open':''}><summary><span class="cds">${cdots(BY[L].col)}</span><span class="pn">${esc(BY[L].name)}</span><span class="ps">${ds.length} deck${ds.length>1?'s':''}</span><span class="chev">›</span></summary>${ds.map(drow).join('')}</details>`};
    const match=keys.filter(fits),other=keys.filter(k=>!fits(k));
    body=!keys.length?'<div class="pempty">No deck builds yet</div>':
      (match.length?match.map((L,i)=>grp(L,i===0)).join(''):'<div class="pempty">No decks with matching colors</div>')+
      (other.length?`<details class="pother" ${!match.length?'open':''}><summary>Decks in other colors <span class="ps">${other.reduce((n,k)=>n+groups[k].length,0)}</span><span class="chev">›</span></summary>${other.map(L=>grp(L,false)).join('')}</details>`:'');
  }else{
    const ws=ls.filter(l=>l.type===PTAB).sort((a,b)=>a.name.localeCompare(b.name));
    body=ws.length?ws.map(drow).join(''):`<div class="pempty">No ${({wish:'wish lists',buy:'buy lists',loop:'loops'})[PTAB]} yet</div>`}
  return {th,body}}
function listPicker(cid,tab){
  PTAB=tab||PTAB;const c=BY[cid];const {th,body}=pickerParts(cid,'sheet');
  const d=sheet('',`${th}<div class="pbody">${body}</div><div class="pfoot" id="pfoot"><button class="link" data-act="pnew" data-id="${cid}">+ New ${PTAB==='deck'?'build':PTAB==='loop'?'loop':PTAB==='wish'?'wish list':'buy list'}</button><button class="link" data-act="closesheet" style="font-weight:600">Done</button></div>`,'pick');
  const sh=d.querySelector('.sheet');sh.classList.add('glass');
  d.querySelector('.hd').outerHTML=`<div class="phead"><img referrerpolicy="no-referrer" src="${img(c.ver[0][0])}" alt="" onerror="this.style.visibility='hidden'"><div class="mid"><b>${esc(c.name)}</b><span>${c.id} · ${c.cat}${c.cost!=null?' · cost '+c.cost:''}</span><span>${esc(colorNames(c))}${c.types&&c.types.length?' · '+esc(c.types.slice(0,2).join(', ')):''}</span></div><button class="x sm" data-act="closesheet" aria-label="Close">×</button></div>`}
function leaderPicker(next,pre){
  const L=CARDS.filter(c=>c.cat==='Leader');
  window._lp={L,next};
  sheet(pre||'Pick a Leader',`<div class="inp plain"><span>🔍</span><input id="lq" placeholder="Leader name" autocomplete="off"></div><div id="ll" class="mt"></div>`,'leader');
  paintLeaders('')}
function paintLeaders(q){
  const w=norm(q);const L=window._lp.L.filter(c=>!w||c.n.includes(w)||c.an.some(a=>a.includes(w)));
  const mine=new Set(ST.lists.filter(l=>l.leader).map(l=>l.leader));
  const sorted=[...L].sort((a,b)=>(mine.has(b.id)-mine.has(a.id))||a.name.localeCompare(b.name));
  $('#ll').innerHTML=sorted.slice(0,60).map(c=>`<div class="row"><span class="bar" style="background:${HEX[c.col[0]]}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(c.ver[0][0])}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="pickl" data-id="${c.id}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id} · ${colorNames(c)}${mine.has(c.id)?' · your leader':''}</span></div></div>`).join('')||'<div class="empty">No Leader found.</div>'}
/* ---- lists screens ---- */
let LT='all',DT='all',LV='decks';
const dprog=l=>listCount(l);
function leaderGroups(decks){
  const m={};[...decks].sort((x,y)=>(y.ts||0)-(x.ts||0)).forEach(d=>{(m[d.leader]=m[d.leader]||[]).push(d)});
  return Object.entries(m).sort((a,b)=>(b[1][0].ts||0)-(a[1][0].ts||0)||BY[a[0]].name.localeCompare(BY[b[0]].name))}
function tileHTML(d){
  const n=dprog(d);const cv=d.cover||BY[d.leader].ver[0][0];
  return `<div class="tw"><button class="tile" data-act="open" data-id="${d.id}"><span class="tph"><img referrerpolicy="no-referrer" loading="lazy" src="${img(cv)}" alt="" onerror="this.style.display='none'"><span class="sh"></span><span class="st ${d.status==='completed'?'c':''}">${d.status==='completed'?'COMPLETED':'COOKING'}</span><span class="bt"><b>${esc(d.name)}</b></span></span><span class="pb"><i style="width:${Math.min(100,n*2)}%"></i></span><span class="tct">${n}/50 · ${d.date||''}</span></button></div>`}
function groupHTML(lid,decks){
  const c=BY[lid];
  return `<div class="grp"><div class="ghead" data-act="leader" data-id="${lid}">${skull(c.col.split(''))}<div><h2>${esc(c.name)}</h2><small>${c.col.split('').map(x=>`<span style="color:${HEX[x]}">${CNAME[x]}</span>`).join(' <span style="color:#888">·</span> ')}</small></div><button class="gmg" data-act="gmanage" data-ids="${decks.map(d=>d.id).join(',')}" aria-label="Manage ${esc(c.name)} builds">Manage</button></div><div class="tiles">${decks.map(tileHTML).join('')}</div></div>`}
SCREENS.lists=()=>{
  const act=ST.lists.filter(l=>!l.archived);
  const decks=act.filter(l=>l.type==='deck'),buys=act.filter(l=>l.type==='buy'),wish=act.filter(l=>l.type==='wish'),loops=act.filter(l=>l.type==='loop');
  const chip=(k,t)=>`<button class="tab ${LT===k?'on':''}" data-act="ltab" data-v="${k}">${t}</button>`;
  let body='';
  const dk=DT==='all'?decks:decks.filter(d=>d.status===DT);
  const sub=(LT==='deck')?`<div class="chips" style="padding-top:8px">${[['all','All'],['cooking','Cooking'],['completed','Completed']].map(a=>`<button class="tab ${DT===a[0]?'on':''}" data-act="dtab" data-v="${a[0]}">${a[1]}<small>${a[0]==='all'?decks.length:decks.filter(d=>d.status===a[0]).length}</small></button>`).join('')}</div>`:'';
  const arch=ST.lists.filter(l=>l.archived).length;
  if(LV==='decks')LT='deck';else if(LV==='buy')LT='buy';else if(LT==='deck'||LT==='buy')LT='all';
  if(LV==='decks'){body+=leaderGroups(dk).map(([l,d])=>groupHTML(l,d)).join('')||(LT==='deck'?'<div class="empty">No deck builds here yet.</div>':'')}
  if(LT==='all'||LT==='loop')body+=(LT==='all'&&loops.length?'<div class="lbl">Loops</div>':'')+[...loops].sort((x,y)=>(y.ts||0)-(x.ts||0)).map(listRow).join('')+(LT==='loop'&&!loops.length?'<div class="empty">No loops yet.<br>Open any card and tap “Add to loop”.</div>':'');
  if(LT==='buy')body+=[...buys].sort((x,y)=>(y.ts||0)-(x.ts||0)).map(listRow).join('')+(!buys.length?'<div class="empty">No buy lists yet.<br><button class="btn mt" data-act="mkbuy" style="max-width:240px">New buy list</button></div>':'');
  if(LT==='all'||LT==='wish')body+=(LT==='all'&&wish.length?'<div class="lbl">Wish lists</div>':'')+[...wish].sort((x,y)=>(y.ts||0)-(x.ts||0)).map(listRow).join('')+(LT==='wish'&&!wish.length?'<div class="empty">No wish lists yet.</div>':'');
  if(LV==='other'&&LT==='all'&&!loops.length&&!wish.length)body='<div class="empty">Nothing here yet.<br>Tap “New” to start a loop or wish list.</div>';
  return `<div class="top"><button class="back" data-act="back">‹</button><h1>${LV==='decks'?'Your decks':LV==='buy'?'Buy lists':'Lists &amp; loops'}</h1>${LV==='buy'?'<button class="btn small" data-act="mkbuy">New</button>':'<button class="btn small" data-act="new">New</button>'}</div>
  <div class="seg" style="margin:8px 20px 0"><button class="${LV==='decks'?'on':''}" data-act="lview" data-v="decks">Decks</button><button class="${LV==='other'?'on':''}" data-act="lview" data-v="other">Lists &amp; loops</button><button class="${LV==='buy'?'on':''}" data-act="lview" data-v="buy">Buy lists</button></div>
  ${LV==='other'?`<div class="chips">${chip('all','All')}${chip('loop','Loops')}${chip('wish','Wish lists')}</div>`:''}${sub}
  <div class="pad" style="padding-bottom:30px">${body}${arch&&LV==='decks'?`<div class="cell mt" data-act="archive"><span>Archive</span><span class="v">${arch} ›</span></div>`:''}</div>`};
SCREENS.archive=()=>`<div class="top"><button class="back" data-act="back">‹</button><h1>Archive</h1></div><div class="pad mt">${ST.lists.filter(l=>l.archived).map(l=>`<div class="lrow"><span class="mid"><b>${esc(l.name)}</b></span><button class="btn small sec" data-act="unarchive" data-id="${l.id}">Restore</button><button class="btn small danger" data-act="del" data-id="${l.id}">Delete</button></div>`).join('')||'<div class="empty">Nothing archived.</div>'}</div>`;
SCREENS.new=()=>`<div class="top"><button class="back" data-act="back">‹</button><h1>Create new</h1></div><div class="pad newc">
  <button class="big s" data-act="mk" data-t="deck"><span class="ic">🃏</span><span><b>Deck build</b><small>Pick a Leader, build 50 cards</small></span></button>
  <button class="big s" data-act="mkll"><span class="ic">🔁</span><span><b>Lists &amp; loops</b><small>A loop (combo to remember) or a wish list</small></span></button>
  <button class="big s" data-act="mkbuy"><span class="ic">🛒</span><span><b>Buy list</b><small>Cards you need to get</small></span></button></div>`;
function mkList(type,leader,name){
  const l={id:uid(),type,name:name||'Untitled',cards:{},ts:Date.now(),date:today()};
  if(type==='deck'){l.leader=leader;l.status='cooking';l.name=name||BY[leader].name+' build'}
  ST.lists.push(l);save();return l}
/* ---- deck page ---- */
let DTAB='cards',HAND=null;
const dver=(d,id)=>{const c=BY[id],v=d&&d.vers&&d.vers[id];return v&&c.ver.some(x=>x[0]===v)?v:c.ver[0][0]};
function deckCards(d){return Object.entries(d.cards).map(([id,n])=>({c:BY[id],n,v:dver(d,id)})).sort((a,b)=>(a.c.cost??99)-(b.c.cost??99)||a.c.name.localeCompare(b.c.name))}
function deckCheck(d){
  const issues=[];const n=dprog(d);const ld=BY[d.leader];
  if(n!==50)issues.push(`${n} of 50 cards${n<50?` — ${50-n} to go`:` — ${n-50} too many`}`);
  const lc=ld.col.split('');
  Object.entries(d.cards).forEach(([id,k])=>{const c=BY[id];
    if(k>maxCopies(c))issues.push(`${c.name}: ${k} copies (the limit is 4)`);
    if(!c.col.split('').some(x=>lc.includes(x)))issues.push(`${c.name} (${colorNames(c)}) doesn't match the Leader's colors`);
    if(BANNED.has(id))issues.push(`${c.name} is banned`);else if(!legal(c))issues.push(`${c.name} isn't legal in Standard`)});
  const ids=new Set([d.leader,...Object.keys(d.cards)]);
  PAIRS.forEach(([a,b])=>{if(ids.has(a)&&ids.has(b))issues.push(`Banned pair: ${BY[a]?.name} + ${BY[b]?.name}`)});
  if(BANNED.has(d.leader))issues.push(`${ld.name} (Leader) is banned`);
  return issues}
function deckStats(d){
  const cs=deckCards(d);const curve=Array(11).fill(0);let ch=0,ev=0,st=0,trig=0,c1=0,c2=0,blk=0,rush=0,pw=0,pn=0;
  cs.forEach(({c,n})=>{if(c.cost!=null)curve[Math.min(10,c.cost)]+=n;if(c.cat==='Character'){ch+=n;if(c.power){pw+=c.power*n;pn+=n}}if(c.cat==='Event')ev+=n;if(c.cat==='Stage')st+=n;if(c.has.includes('Trigger'))trig+=n;if(c.counter===1000)c1+=n;if(c.counter===2000)c2+=n;if(c.has.includes('Blocker'))blk+=n;if(c.has.includes('Rush'))rush+=n});
  const mx=Math.max(1,...curve);
  const pill=(a,b)=>`<span class="pill">${a} ${b}</span>`;
  return `<div class="lbl">Cost curve</div><div class="curve">${curve.map((v,i)=>`<div>${v||''}<i style="height:${v/mx*80}px"></i>${i===10?'10+':i}</div>`).join('')}</div>
  <div class="lbl">Card types</div><div class="stats">${pill('Characters',ch)}${pill('Events',ev)}${pill('Stages',st)}</div>
  <div class="lbl">Counters & abilities</div><div class="stats">${pill('+1000 counter',c1)}${pill('+2000 counter',c2)}${pill('Trigger',trig)}${pill('Blocker',blk)}${pill('Rush',rush)}</div>
  ${pn?`<div class="hint mt">Average Character power: ${Math.round(pw/pn).toLocaleString()}</div>`:''}`}
function shuffleHand(d){const a=[];Object.entries(d.cards).forEach(([id,n])=>{for(let i=0;i<n;i++)a.push(id)});for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,5)}

SCREENS.gallery=p=>{
  const d=listById(p.id);const ld=BY[d.leader];const n=dprog(d);const iss=deckCheck(d);
  const cards=deckCards(d);
  const tile=({c,n,v})=>`<div class="ct gt" data-act="card" data-id="${c.id}" data-deck="${d.id}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(v)}" alt="${esc(c.name)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="gfb" style="display:none">${esc(c.name)}</span>${n>1?`<b class="gb">×${n}</b>`:''}</div>`;
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">${esc(d.name)}</h1>${syncChip()}<button class="x" data-act="deckmenu" data-id="${d.id}" aria-label="More">⋯</button></div>
  <div class="pad"><div class="ghead mt" data-act="leader" data-id="${d.leader}">${skull(ld.col.split(''),38)}<div><h2 style="font-size:20px">${esc(ld.name)}</h2><small style="font-size:13px">${esc(colorNames(ld))}${d.status==='completed'?' · ✓ Completed':''}</small></div></div>
  <div style="display:flex;align-items:center;gap:10px;margin-top:12px"><div style="flex:1;height:8px;border-radius:4px;background:#E5E5EA;overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100,n*2)}%;background:${n===50?'#1D7F45':'var(--accent)'}"></i></div><b>${n}/50</b></div>
  ${cards.length&&iss.length?`<div class="hint mt" style="color:#B54708">⚠ ${iss.length} thing${iss.length>1?'s':''} to check — open Edit to see ${iss.length>1?'them':'it'}</div>`:''}
  ${cards.length?`<div class="acts2 mt"><button class="btn" data-act="editdeck" data-id="${d.id}">Edit this deck</button><button class="btn sec" data-act="expdeck" data-id="${d.id}">Export</button></div>`:''}</div>
  <div class="pad" style="padding-bottom:30px">${cards.length?`<div class="ggrid"><div class="ct gt lead" data-act="card" data-id="${d.leader}" data-deck="${d.id}"><img referrerpolicy="no-referrer" src="${img(dver(d,d.leader))}" alt="${esc(ld.name)}" onerror="this.style.opacity=.2"><b class="gb">Leader</b></div>${cards.map(tile).join('')}</div>`:`<div class="empty" style="padding:26px 16px"><b style="font-size:18px">No cards in this deck yet</b><div class="acts mt"><button class="btn" data-act="adddeck" data-id="${d.id}">Add cards</button><button class="btn sec" data-act="impdeck" data-id="${d.id}">Import a list</button></div></div>`}</div>`};
let DCHK=false;
SCREENS.deck=p=>{
  const d=listById(p.id);const ld=BY[d.leader];const n=dprog(d);const iss=deckCheck(d);
  const tab=(k,t)=>`<button class="tab ${DTAB===k?'on':''}" data-act="dtabsw" data-v="${k}">${t}</button>`;
  let body='';
  const tiles=ST.deckView!=='list';
  if(DTAB==='cards'&&tiles&&deckCards(d).length)body=`<div class="dtgrid"><div class="dtile"><button class="dtimg" data-act="card" data-id="${d.leader}" data-deck="${d.id}"><img referrerpolicy="no-referrer" src="${img(dver(d,d.leader))}" alt="${esc(ld.name)}" onerror="this.style.visibility='hidden'"></button><span class="dtlead">Leader</span></div>${deckCards(d).map(({c,n,v})=>`<div class="dtile"><button class="dtimg" data-act="card" data-id="${c.id}" data-deck="${d.id}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(v)}" alt="${esc(c.name)}" onerror="this.style.visibility='hidden'"></button><span class="stepper dtst"><button data-act="dec" data-deck="${d.id}" data-id="${c.id}" aria-label="Remove one">−</button><b>${n}</b><button data-act="inc" data-deck="${d.id}" data-id="${c.id}" aria-label="Add one">+</button></span></div>`).join('')}</div>`;
  else if(DTAB==='cards')body=(deckCards(d).map(({c,n,v})=>`<div class="row"><span class="bar" style="background:${HEX[c.col[0]]}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(v)}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="card" data-id="${c.id}" data-deck="${d.id}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id} · ${c.cat}${c.cost!=null?' · cost '+c.cost:''}</span></div><span class="stepper"><button data-act="dec" data-deck="${d.id}" data-id="${c.id}">−</button><b>${n}</b><button data-act="inc" data-deck="${d.id}" data-id="${c.id}">+</button></span></div>`).join('')||'<div class="empty">No cards yet.<br>Tap “Add cards”.</div>');
  else if(DTAB==='stats')body=deckStats(d);
  else{if(!HAND)HAND=shuffleHand(d);body=n<5?'<div class="empty">Add at least 5 cards to try a sample hand.</div>':`<div class="hand">${HAND.map(id=>`<div data-act="card" data-id="${id}" data-deck="${d.id}"><img referrerpolicy="no-referrer" src="${img(dver(d,id))}" alt="${esc(BY[id].name)}" onerror="this.style.opacity=.2"></div>`).join('')}</div><div class="hint c">${HAND.map(id=>esc(BY[id].name)).join(' · ')}</div><div class="acts2 mt"><button class="btn sec" data-act="hand">New hand</button><button class="btn sec" data-act="hand">Mulligan</button></div><div class="hint c mt">Mulligan: you may reshuffle and draw 5 new cards once.</div>`}
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">${esc(d.name)}</h1>${syncChip()}<button class="x" data-act="deckmenu" data-id="${d.id}" aria-label="More">⋯</button></div>
  <div class="pad"><div class="ghead mt" data-act="leader" data-id="${d.leader}">${skull(ld.col.split(''),38)}<div><h2 style="font-size:20px">${esc(ld.name)}</h2><small style="font-size:13px">${esc(colorNames(ld))} · see this Leader’s cards ›${d.status==='completed'?' · ✓ Completed':''}</small></div></div>
  <div style="display:flex;align-items:center;gap:10px;margin-top:12px"><div style="flex:1;height:8px;border-radius:4px;background:#E5E5EA;overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100,n*2)}%;background:${n===50?'#1D7F45':'var(--accent)'}"></i></div><b>${n}/50</b></div>
  <div class="acts2 mt"><button class="btn sec" data-act="impdeck" data-id="${d.id}">Import</button><button class="btn sec" data-act="expdeck" data-id="${d.id}">Export</button><button class="btn sec" data-act="buyhave" data-id="${d.id}">📦 Cards I have${haveStale(d)?' <span class="unsdot">!</span>':''}</button></div>
  <div class="dchkrow">${iss.length?`<button class="dchk bad" data-act="dchk">⚠ ${iss.length} to fix ${DCHK?'▴':'▾'}</button>`:`<span class="dchk ok" title="Standard, ${esc(DATA.asOf)} list">✓ Legal deck</span>`}${DTAB==='cards'?`<div class="seg dview"><button class="${tiles?'on':''}" data-act="dview" data-v="tiles" aria-label="Tiles">▦ Tiles</button><button class="${tiles?'':'on'}" data-act="dview" data-v="list" aria-label="List">☰ List</button></div>`:''}</div>
  ${iss.length&&DCHK?`<div class="warn">${iss.map(esc).join('<br>')}</div>`:''}</div>
  <div class="tabs">${tab('cards','Cards')}${tab('stats','Stats')}${tab('hand','Sample hand')}</div>
  <div class="pad" style="padding-bottom:110px">${body}</div>
  <div class="foot"><button class="btn" data-act="adddeck" data-id="${d.id}">Add cards to this build</button></div>`};
function deckMenu(id){
  const d=listById(id);
  sheet('Deck options',`<div class="acts"><button class="btn sec" data-act="status" data-id="${id}" data-v="${d.status==='completed'?'cooking':'completed'}">${d.status==='completed'?'Move back to Cooking':'Mark as Completed'}</button><button class="btn sec" data-act="rename" data-id="${id}">Rename</button><button class="btn sec" data-act="dupit" data-id="${id}">Duplicate this deck</button><button class="btn sec" data-act="pickcover" data-id="${id}">Choose cover card</button><button class="btn sec" data-act="copylist" data-id="${id}">Copy deck list (text)</button><button class="btn sec" data-act="buyfrom" data-id="${id}">Make a buy list for what I’m missing</button><button class="btn danger" data-act="archiveit" data-id="${id}">Move to archive</button></div>`,'menu')}

/* ---- import / export ---- */
let EXPF='sim';
const NAMEIDX=(()=>{const m={},sc=c=>(c.cat!=='Leader')*4+legal(c)*2+(c.ver.length>2);for(const c of CARDS){const k=norm(c.name);if(!m[k]||sc(c)>sc(m[k]))m[k]=c}return m})();
function normId(s){s=String(s).toUpperCase().replace(/_[PR]\d+$/,'');const m=s.match(/^([A-Z]{1,3})(\d{1,2})-(\d{3})$/);if(m)return m[1]+m[2].padStart(2,'0')+'-'+m[3];return s}
function parseDeckText(text){
  const out={cards:{},leader:null,bad:[]};const bump=(c,n)=>{if(c.cat==='Leader'){if(!out.leader)out.leader=c.id}else out.cards[c.id]=(out.cards[c.id]||0)+n};
  let arr=null;try{const j=JSON.parse(text);if(Array.isArray(j))arr=j}catch(e){}
  if(arr){for(const x of arr){const id=normId(typeof x==='string'?x:(x&&(x.id||x.cardNumber||x.card))||'');const c=BY[id];if(c)bump(c,(x&&x.count)||1);else out.bad.push(String(typeof x==='string'?x:JSON.stringify(x)).slice(0,40))}return out}
  for(let line of text.split(/\r?\n/)){
    line=line.trim().replace(/(\d)\s*[x×]\s*(?=[A-Za-z])/g,'$1 ');if(!line||/^(\/\/|#)/.test(line))continue;
    if(/^(leader|characters?|events?|stages?|deck|main deck|extra|sideboard|don.*)\b[^a-z0-9]*[\d()\s]*$/i.test(line))continue;
    const im=line.toUpperCase().match(/(?<![A-Z])([A-Z]{1,3}\d{1,2}-\d{3})(?:_[PR]\d+)?(?!\d)/);
    let rest=im?line.replace(im[0],' ').replace(/\(\s*\)/g,' '):line;
    const cm=rest.match(/(\d+)\s*[x×]|[x×]\s*(\d+)\b|^\s*(\d+)\b|\b(\d+)\s*$/i);
    const n=cm?+(cm[1]||cm[2]||cm[3]||cm[4]):1;
    let c=im?BY[normId(im[1])]:null;
    if(!c){const nm=rest.replace(/(\d+)\s*[x×]|[x×]\s*(\d+)\b|^\s*\d+\b|\b\d+\s*$/gi,' ').replace(/[()\[\]:,]/g,' ');c=NAMEIDX[norm(nm.trim())]}
    if(c)bump(c,Math.max(1,Math.min(n,50)));else out.bad.push(line.slice(0,40))}
  return out}
function importSheet(id){
  sheet('Import a deck list',`<div class="hint">Paste a list from a deck builder or simulator. These all work: <b>4xOP01-016</b> · <b>4 OP01-016</b> · <b>4 Nami (OP01-016)</b> · <b>4 Nami</b> · a JSON list of card numbers. Put the Leader in the list too.</div>
  <textarea id="imp" placeholder="1xOP11-040&#10;4xOP11-041&#10;..." style="width:100%;height:200px;margin-top:10px;border:1px solid #D2D2D7;border-radius:12px;padding:10px;font:14px ui-monospace,Menlo,monospace;background:rgba(255,255,255,.9);color:#1D1D1F"></textarea>
  <div class="acts mt"><button class="btn" data-act="doimport" data-id="${id}" data-m="add">Add to this build</button><button class="btn sec" data-act="doimport" data-id="${id}" data-m="replace">Replace this build</button></div><div class="hint mt" id="impmsg"></div>`,'imp')}
function runImport(id,mode){
  const d=listById(id);const t=$('#imp').value;if(!t.trim()){$('#impmsg').textContent='Paste a list first.';return}
  const r=parseDeckText(t);const ids=Object.keys(r.cards);
  if(!ids.length&&!r.leader){$('#impmsg').textContent='I couldn’t read any cards. Try the 4xOP01-016 style.';return}
  if(mode==='replace')d.cards={};
  let n=0,capped=0;for(const cid of ids){const want=r.cards[cid];const have=d.cards[cid]||0;const to=have+want;if(to>maxCopies(BY[cid]))capped++;d.cards[cid]=to;n+=want}
  let lmsg='';
  if(r.leader&&r.leader!==d.leader){if(mode==='replace'||!Object.keys(d.cards).length||true){d.leader=r.leader;lmsg=` Leader set to ${BY[r.leader].name}.`}}
  d.ts=Date.now();save();closeSheet('imp');render(true);
  toast(`Added ${n} card${n===1?'':'s'}.${lmsg}`);
  if(r.bad.length||capped)setTimeout(()=>sheet('Import notes',`${r.bad.length?`<div class="warn"><b>${r.bad.length} line${r.bad.length>1?'s':''} not recognised</b><br>${r.bad.slice(0,8).map(esc).join('<br>')}${r.bad.length>8?'<br>…':''}</div>`:''}${capped?`<div class="warn"><b>${capped} card${capped>1?'s have':' has'} more than 4 copies</b><br>I kept them all so nothing is lost. Cards that say you may have any number are fine. Anything else is flagged under “Check” on your deck.</div>`:''}`,'impnotes'),300)}
function expText(d,f){
  const L=d.leader?[{c:BY[d.leader],n:1}]:[];const rows=[...L,...deckCards(d)];
  if(f==='sim')return rows.map(({c,n})=>`${n}x${c.id}`).join('\n');
  if(f==='names')return rows.map(({c,n})=>`${n} ${c.name} (${c.id})`).join('\n');
  return rows.map(({c,n})=>`${n} ${c.name}`).join('\n')}
function exportSheet(id,f){
  const d=listById(id);EXPF=f||EXPF;
  const T=[['sim','Sim (4xOP01-016)'],['names','Names + numbers'],['plain','Names only'],['image','Image']];
  const tabs=`<div class="tabs" style="padding:0 0 10px;overflow-x:auto">${T.map(t=>`<button class="tab ${EXPF===t[0]?'on':''}" data-act="expfmt" data-id="${id}" data-v="${t[0]}">${t[1]}</button>`).join('')}</div>`;
  let body;
  if(EXPF==='image'){
    const cards=deckCards(d);
    body=`<div id="expimg" style="background:#fff;color:#1D1D1F;border-radius:14px;padding:12px"><div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><img referrerpolicy="no-referrer" src="${img(dver(d,d.leader))}" style="width:64px;border-radius:6px"><div><b style="font-size:18px">${esc(d.name)}</b><br><span style="font-size:13px;color:#6E6E73">${esc(BY[d.leader].name)} · ${dprog(d)}/50 cards</span></div></div>
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px">${cards.map(({c,n,v})=>`<div style="position:relative"><img referrerpolicy="no-referrer" src="${img(v)}" style="width:100%;border-radius:4px;display:block;background:#E9E9ED;aspect-ratio:5/7;object-fit:cover"><b style="position:absolute;right:2px;bottom:2px;background:#000c;color:#fff;border-radius:9px;padding:0 6px;font-size:12px">×${n}</b></div>`).join('')}</div></div>
    <div class="hint mt">Take a screenshot of the box above to save or share your deck. Card art is marked SAMPLE in this preview.</div>`}
  else body=`<textarea id="exp" readonly style="width:100%;height:240px;border:1px solid #D2D2D7;border-radius:12px;padding:10px;font:14px ui-monospace,Menlo,monospace;background:rgba(255,255,255,.9);color:#1D1D1F">${esc(expText(d,EXPF))}</textarea><button class="btn mt" data-act="docopy">Copy</button>`;
  sheet('Export deck',tabs+body,'exp')}
function exportText(d){const ld=BY[d.leader];return `1x${d.leader}\n`+deckCards(d).map(({c,n})=>`${n}x${c.id}`).join('\n')}

/* ---- builds hub for a Leader ---- */
SCREENS.builds=p=>{
  const ld=BY[p.leader];const ds=ST.lists.filter(l=>l.type==='deck'&&l.leader===p.leader&&!l.archived).sort((a,b)=>(b.ts||0)-(a.ts||0));
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">Pick a build</h1></div>
  <div class="pad"><div class="ghead mt" style="cursor:default">${skull(ld.col.split(''))}<div><h2>${esc(ld.name)}</h2><small>${ld.col.split('').map(x=>`<span style="color:${HEX[x]}">${CNAME[x]}</span>`).join(' <span style="color:#888">·</span> ')}</small></div></div>
  <button class="big p mt" data-act="newbuild" data-l="${p.leader}" style="height:78px"><span class="ic">＋</span><span><b>New build</b><small>Start a fresh ${esc(ld.name)} deck</small></span></button>
  <div class="lbl">${ds.length?'Or continue one of your builds':'No builds with this Leader yet'}</div>
  ${ds.map(d=>`<div class="lrow" data-act="open" data-id="${d.id}"><span class="mid"><b style="font-size:16px">${esc(d.name)}</b><span class="hint">${dprog(d)}/50 cards · ${d.status==='completed'?'Completed':'Cooking'} · ${d.date||''}</span></span><span class="tag deck">Open ›</span></div>`).join('')}</div>`};
/* ---- leader page ---- */
SCREENS.leader=p=>{
  const ld=BY[p.id];const decks=ST.lists.filter(l=>l.type==='deck'&&l.leader===p.id&&!l.archived);
  const map={};
  (ST.tags[p.id]||[]).forEach(id=>{(map[id]=map[id]||{tag:false,decks:[]}).tag=true});
  decks.forEach(d=>Object.keys(d.cards).forEach(id=>{(map[id]=map[id]||{tag:false,decks:[]}).decks.push(d.name)}));
  const items=Object.entries(map).map(([id,x])=>({c:BY[id],x})).sort((a,b)=>(a.c.cost??99)-(b.c.cost??99)||a.c.name.localeCompare(b.c.name));
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">${esc(ld.name)}</h1><button class="btn small sec" data-act="card" data-id="${ld.id}">Leader card</button></div>
  <div class="pad"><div class="ghead mt" style="cursor:default">${skull(ld.col.split(''))}<div><h2>${esc(ld.name)}</h2><small>${ld.col.split('').map(x=>`<span style="color:${HEX[x]}">${CNAME[x]}</span>`).join(' · ')}</small></div></div>
  <div class="linfo"><div class="stats">${ld.cost!=null?`<span class="pill">Life ${ld.cost}</span>`:''}${ld.power?`<span class="pill">Power ${ld.power}</span>`:''}${(ld.attrs||[]).map(x=>tl('attr',x,esc(x),'pill')).join('')}</div>${ld.types&&ld.types.length?`<div class="hint" style="margin:6px 2px">${typeLinks(ld.types)}</div>`:''}${ld.text?`<div class="efx">${linkText(ld.text)}</div>`:''}${ld.trig?`<div class="efx">${linkText(ld.trig)}</div>`:''}${ld.alias&&ld.alias.length?`<div class="hint" style="margin:6px 2px">Also counts as: ${ld.alias.map(esc).join(', ')}</div>`:''}</div>
  <button class="btn mt" data-act="newbuild" data-l="${p.id}">＋ New build with ${esc(ld.name)}</button>
  ${decks.length?`<div class="lbl">Deck builds</div><div class="tiles">${decks.map(tileHTML).join('')}</div>`:''}
  <div class="lbl">Cards for this Leader (${items.length})</div><div class="hint">Everything tagged to ${esc(ld.name)} plus every card in a deck build under this Leader.</div>
  ${items.map(({c,x})=>`<div class="row"><span class="bar" style="background:${HEX[c.col[0]]}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(c.ver[0][0])}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="card" data-id="${c.id}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id} · ${c.cat}${c.cost!=null?' · cost '+c.cost:''}</span><span class="sub" style="color:var(--accent2)">${[x.tag?'Tagged':'',...x.decks.map(n=>'In '+n)].filter(Boolean).join(' · ')}</span></div>${x.tag?`<button class="plus" data-act="untag" data-l="${p.id}" data-id="${c.id}" aria-label="Remove tag" title="Remove tag">×</button>`:''}</div>`).join('')||'<div class="empty">Nothing yet.<br>Open any card and tap “Tag to a Leader”.</div>'}
  <button class="btn line mt" data-act="tagsearch" data-id="${p.id}" style="margin-bottom:30px">Find cards to tag</button></div>`};
/* ---- buy / wish ---- */
/* buy and wish lists key cards by the exact version (e.g. OP08-118_p1) or by the card number for the regular print */
const verLabel=k=>{if(k===baseOf(k))return '';if(tcgPid(k))return (EXLAB[k]||'TCGplayer version')+' · TCGplayer';const v=VI[k];if(!v)return '';return (EXNAME[k]||(/_p\d/.test(k)?'Alt art':/_r\d/.test(k)?'Reprint':'Version'))+' · '+v[2]};
let PRICES=null;try{PRICES=JSON.parse(localStorage.getItem('skypiedia.prices')||'null')}catch(e){}
const PRICE_URL=(location.hostname.endsWith('.github.io') && location.pathname.split('/')[1] ? 'https://raw.githubusercontent.com/'+location.hostname.slice(0,-10)+'/'+location.pathname.split('/')[1]+'/main/prices.json' : 'prices.json');
const money=n=>n==null?'':'$'+(+n).toFixed(2);
function priceOf(k){if(!PRICES)return null;const tp=tcgPid(k);if(tp){const c=tcgCands(k).find(x=>x[0]===tp);return {pid:tp,m:c?c[2]:null}}const p=PRICES.v&&PRICES.v[k];if(p)return {pid:p[0],m:p[1]!=null?p[1]:p[2]};
  const pk=ST.tcgpick&&ST.tcgpick[k];if(pk){const c=tcgCands(k).find(x=>x[0]===pk);return {pid:pk,m:c?c[2]:null,picked:true}}return null}
const tcgCands=k=>(PRICES&&PRICES.c&&PRICES.c[baseOf(k)])||[];
const tcgImg=pid=>`https://tcgplayer-cdn.tcgplayer.com/product/${pid}_200w.jpg`;
/* ---- added arts: TCGplayer listings people add to a card. Yours show for you right away; ones the admin approves show for everyone ---- */
let ADDED=[];try{ADDED=JSON.parse(localStorage.getItem('skypiedia.added')||'[]')}catch(e){}
const ARTTOUCH=new Set();
const artName=n=>{const t=[...String(n).matchAll(/\(([^()]*)\)|\[([^\[\]]*)\]/g)].map(m=>(m[1]||m[2]||'').trim()).filter(x=>x&&!/^(\d{3}|[A-Z]{1,3}\d{0,2}-\d{3})$/.test(x));return t.join(' · ')};
const shortSet=s=>/Promotion/.test(s||'')?'Promo':(s||'TCGplayer');
function applyArts(){
  ARTTOUCH.forEach(cid=>{const c=BY[cid];if(c&&c.ver.length>VER0[cid]){c.ver.slice(VER0[cid]).forEach(v=>{delete VB[v[0]];delete VI[v[0]]});c.ver.length=VER0[cid]}});ARTTOUCH.clear();
  const seen=new Set();const add=(cid,pid,lab,set,mine)=>{const c=BY[cid],k=cid+'~t'+pid;if(!c||seen.has(k)||(ST.tcgpick&&Object.values(ST.tcgpick).map(Number).includes(+pid)))return;seen.add(k);const v=[k,mine?'Your art':'Added',shortSet(set)];c.ver.push(v);VB[k]=cid;VI[k]=v;if(lab)EXLAB[k]=lab;ARTTOUCH.add(cid)};
  ADDED.forEach(a=>add(a.card_id,a.tcg_pid,a.label,a.set_name,false));
  Object.entries(ST.myarts||{}).forEach(([cid,arr])=>arr.forEach(([pid,lab,set])=>add(cid,pid,lab,set,true)))}
const isGlobalArt=(cid,pid)=>ADDED.some(a=>a.card_id===cid&&+a.tcg_pid===+pid);
const isMyArt=(cid,pid)=>((ST.myarts||{})[cid]||[]).some(a=>+a[0]===+pid);
async function loadAdded(){try{const r=await sbf('/rest/v1/sky_added_arts?select=card_id,tcg_pid,label,set_name');ADDED=r||[];try{localStorage.setItem('skypiedia.added',JSON.stringify(ADDED))}catch(e){}applyArts()}catch(e){}}
/* add an art for yourself now, and ask the admin to add it for everyone (admin adds it straight away) */
async function addArt(cid,pid,lab,set){ST.myarts=ST.myarts||{};const arr=ST.myarts[cid]=ST.myarts[cid]||[];if(!arr.some(a=>+a[0]===+pid))arr.push([+pid,lab,set]);save();applyArts();
  if(!AUTH){toast('Added for you. Sign in to send the request');return}
  try{if(ISADMIN){await sbf('/rest/v1/sky_added_arts',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},json:{card_id:cid,tcg_pid:+pid,label:lab,set_name:set}});await loadAdded();toast('Added to Skypiedia for everyone')}
  else{await sbf('/rest/v1/sky_art_requests',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},json:{card_id:cid,tcg_pid:+pid,label:lab,set_name:set}});toast('Added for you · request sent')}}
  catch(e){toast(/duplicate|409/i.test(e.message)?'Added for you · already requested':'Added for you · request didn’t send ('+e.message+')')}}
function removeMyArt(cid,pid){const arr=(ST.myarts||{})[cid];if(!arr)return;ST.myarts[cid]=arr.filter(a=>+a[0]!==+pid);if(!ST.myarts[cid].length)delete ST.myarts[cid];save();applyArts()}
/* admin: review requests and added arts */
let ARTQ=null;
SCREENS.artreq=()=>{const g={};(ARTQ||[]).forEach(r=>{const k=r.card_id+'|'+r.tcg_pid;(g[k]=g[k]||{...r,n:0}).n++});const reqs=Object.values(g).sort((a,b)=>b.n-a.n);
  const row=(a,btns)=>{const c=BY[a.card_id];const pr=PRICES&&tcgCands(a.card_id).find(x=>x[0]===+a.tcg_pid);return `<div class="row artrow"><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${tcgImg(a.tcg_pid)}" alt="" onerror="this.style.visibility='hidden'"><div class="mid"><span class="nm">${esc(c?c.name:a.card_id)}</span><span class="sub">${esc(a.card_id)} · ${esc(a.label||'TCGplayer version')}</span><span class="sub">${esc(shortSet(a.set_name))}${pr&&pr[2]!=null?' · '+money(pr[2]):''}${a.n?` · <b>${a.n} request${a.n===1?'':'s'}</b>`:''} · <a href="https://www.tcgplayer.com/product/${a.tcg_pid}" target="_blank" rel="noopener">TCGplayer ↗</a></span></div><div class="artbtns">${btns}</div></div>`};
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">Art requests</h1></div><div class="pad mt">
  ${ARTQ===null?'<div class="hint">Loading…</div>':reqs.length?reqs.map(a=>row(a,`<button class="btn small" data-act="artok" data-c="${a.card_id}" data-p="${a.tcg_pid}" data-lab="${esc(a.label)}" data-set="${esc(a.set_name)}">Approve</button><button class="btn small sec" data-act="artno" data-c="${a.card_id}" data-p="${a.tcg_pid}">Ignore</button>`)).join(''):'<div class="empty">No open requests.</div>'}
  <div class="lbl" style="margin-top:24px">Added for everyone (${ADDED.length})</div>
  ${ADDED.map(a=>row(a,`<button class="btn small sec" data-act="artdel" data-c="${a.card_id}" data-p="${a.tcg_pid}">Remove</button>`)).join('')||'<div class="hint">None yet.</div>'}</div>`};
async function loadArtQ(){try{ARTQ=await sbf('/rest/v1/sky_art_requests?select=card_id,tcg_pid,label,set_name,created_at&status=eq.open&order=created_at.desc')}catch(e){ARTQ=[];toast('Couldn’t load requests: '+e.message)}await loadAdded();if(stack[stack.length-1].name==='artreq')render(true)}

/* every TCGplayer version of a card, cheapest first; add the ones that match an art we know */
function tcgOwnVer(cid,pid){if(VB[cid+'~t'+pid])return cid+'~t'+pid;const v=PRICES&&PRICES.v||{};for(const k in v)if(baseOf(k)===cid&&v[k][0]===pid)return k;const t=ST.tcgpick||{};for(const k in t)if(baseOf(k)===cid&&t[k]===pid)return k;return null}
function tcgAllSheet(cid,lid){const c=BY[cid];
  if(!PRICES){sheet('Prices for '+c.name,`<div class="hint">Prices aren’t loaded yet.</div><button class="btn mt" data-act="tcgload" data-l="${lid}" data-id="${cid}">Get TCGplayer prices</button>`,'tpa');return}
  const cs=[...tcgCands(cid)].sort((a,b)=>(a[2]??1e9)-(b[2]??1e9)),L=listById(lid);
  sheet(c.name+' · '+cid,`<div class="hint">Every version on TCGplayer, cheapest first. Market prices as of ${esc(PRICES.asOf||'')}. If an art is missing from Skypiedia, tap “${ISADMIN?'Add to Skypiedia':'Add & request'}” under it.</div>
  ${cs.length?`<div class="tpgrid">${cs.map(x=>{const vk=tcgOwnVer(cid,x[0]),q=vk&&L&&L.type==='buy'&&L.cards[vk]?L.cards[vk].need:0;
    return `<div class="tpc tpcol"><a href="https://www.tcgplayer.com/product/${x[0]}" target="_blank" rel="noopener"><img referrerpolicy="no-referrer" loading="lazy" src="${tcgImg(x[0])}" alt="" onerror="this.style.visibility='hidden'"></a><b>${esc(x[1])}</b><span>${esc(x[3])}</span><strong>${x[2]!=null?money(x[2]):'No price'}</strong>${L?(vk?`<button class="av-p ${q?'on':''}" data-act="tcgadd" data-l="${lid}" data-k="${esc(vk)}" data-c="${cid}">${q?'＋ ('+q+')':'＋ Add'}</button>`:`<button class="av-p" data-act="tcgaddpick" data-l="${lid}" data-c="${cid}" data-p="${x[0]}">＋ Add</button>`):''}${tcgPid(vk||'')?(isGlobalArt(cid,x[0])?'<small class="artst">✓ In Skypiedia</small>':`<small class="artst">Your art${ISADMIN?'':' · requested'} · <button class="link" data-act="artrm" data-c="${cid}" data-p="${x[0]}" data-l="${lid||''}">remove</button></small>`):vk?'':`<button class="link artreqb" data-act="artadd" data-c="${cid}" data-p="${x[0]}" data-lab="${esc(artName(x[1]))}" data-set="${esc(x[3])}" data-l="${lid||''}">${ISADMIN?'Missing? Add to Skypiedia':'Missing art? Add & request'}</button>`}</div>`}).join('')}</div>`:'<div class="empty">TCGplayer doesn’t list this card yet.</div>'}`,'tpa')}
/* pick which TCGplayer listing is your exact printing: their picture next to yours */
function tcgPickSheet(k){const c=BY[baseOf(k)],cs=tcgCands(k),cur=ST.tcgpick&&ST.tcgpick[k],vl=verLabel(k);
  sheet('Which one on TCGplayer?',`<div class="tpyou"><img referrerpolicy="no-referrer" src="${img(k)}" alt="" onerror="this.style.visibility='hidden'"><div><b>Your card</b><div class="hint">${esc(c.name)} · ${c.id}${vl?' · '+esc(vl):' · regular print'}</div><div class="hint">Tap the TCGplayer listing with the same art. Skypiedia remembers it.</div></div></div>
  <div class="tpgrid">${cs.map(x=>`<button class="tpc ${x[0]===cur?'on':''}" data-act="tcgset" data-k="${esc(k)}" data-p="${x[0]}"><img referrerpolicy="no-referrer" loading="lazy" src="${tcgImg(x[0])}" alt="" onerror="this.style.visibility='hidden'"><b>${esc(x[1])}</b><span>${esc(x[3])}${x[2]!=null?' · '+money(x[2]):''}</span></button>`).join('')}</div>
  <div class="acts2 mt">${cur?`<button class="btn sec" data-act="tcgset" data-k="${esc(k)}" data-p="">Clear match</button>`:''}<a class="btn line" href="${tcgLink(k,null)}" target="_blank" rel="noopener" style="display:flex;align-items:center;justify-content:center;text-decoration:none">None of these — search ↗</a></div>`,'tp')}
const tcgLink=(k,p)=>p&&p.pid?`https://www.tcgplayer.com/product/${p.pid}`:`https://www.tcgplayer.com/search/one-piece-card-game/product?q=${encodeURIComponent(BY[baseOf(k)].name+' '+baseOf(k))}`;
async function loadPrices(lid){
  toast('Getting TCGplayer prices…');
  try{const r=await fetch(PRICE_URL+'?d='+new Date().toISOString().slice(0,13),{cache:'no-store'});if(!r.ok)throw new Error(r.status);
    const j=await r.json();PRICES=j;try{localStorage.setItem('skypiedia.prices',JSON.stringify(j))}catch(e){}
    const l=listById(lid);const n=l?Object.keys(l.cards).filter(k=>priceOf(k)).length:0;toast('Prices updated · '+n+' of '+(l?Object.keys(l.cards).length:0)+' cards priced')}
  catch(e){toast(String(e.message)==='404'?'Prices aren’t set up yet — try again tomorrow':'Couldn’t get prices — check your connection')}
  if(listById(lid)&&$('#buyrows'))render(true)}
function needNote(k,x){const own=ownedN(baseOf(k));return x.of?`Need ${x.need} · deck runs ${x.of}, you own ${own}`:own?`Need ${x.need} · you own ${own}`:`Need ${x.need}`}
function buyRowHTML(l,k,x,mode){
  const c=BY[baseOf(k)],vl=verLabel(k),done=x.have>=x.need;
  if(!l.shop&&mode!=='edit'){const own=ownedN(baseOf(k));return `<div class="row bv"><span class="bar" style="background:${HEX[c.col[0]]}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(k)}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="card" data-id="${c.id}" data-v="${k}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id}${vl?' · '+esc(vl):''}${x.unsure?' · <b class="unst">! Not confirmed</b>':''}</span>${x.of?`<span class="sub" style="color:var(--accent2)">Deck runs ${x.of} · you own ${own}</span>`:''}${x.have?`<span class="sub bfound">${x.have} found so far</span>`:''}</div><div class="bvn"><b>${Math.max(0,x.need-x.have)}</b><small>to buy</small></div></div>`}
  if(!l.shop)return `<div class="row"><span class="bar" style="background:${HEX[c.col[0]]}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(k)}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="card" data-id="${c.id}" data-v="${k}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id}${vl?' · '+esc(vl):''}</span><span class="sub" style="color:var(--accent2)">${needNote(k,x)}</span></div><span class="stepper">${x.need?`<button data-act="bneed" data-l="${l.id}" data-id="${esc(k)}" data-d="-1" aria-label="Need one fewer">−</button>`:`<button class="bdel" data-act="bdel" data-l="${l.id}" data-id="${esc(k)}">Delete</button>`}<b>${x.need}</b><button data-act="bneed" data-l="${l.id}" data-id="${esc(k)}" data-d="1" aria-label="Need one more">+</button></span></div>`;
  const p=priceOf(k),left=Math.max(0,x.need-x.have);
  return `<div class="stile ${done?'done':''}"><button class="stimg" data-act="card" data-id="${c.id}" data-v="${k}" aria-label="${esc(c.name)}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(k)}" onerror="this.style.visibility='hidden'" alt="">${done?'<span class="stok">✓</span>':''}</button>
  <div class="stneed">${done?'<b>Got all</b>':`<b>Need ${left}</b>`}${x.have&&!done?`<small>${x.have} found</small>`:''}</div>
  <div class="stname">${x.unsure?'<b class="unst">!</b> ':''}${esc(c.name)}</div><div class="stid">${c.id}</div>${vl?`<div class="stvl">${esc(vl)}</div>`:''}
  ${p?`<div class="stid"><a href="${tcgLink(k,p)}" target="_blank" rel="noopener">${p.m!=null?money(p.m):'TCGplayer'} ↗</a>${p.picked?` · <button class="link stlink" data-act="tcgpick" data-id="${esc(k)}">change</button>`:''}</div>`:PRICES&&tcgCands(k).length?`<div class="stid"><button class="link stlink" data-act="tcgpick" data-id="${esc(k)}">Match price ›</button></div>`:PRICES?`<div class="stid"><a href="${tcgLink(k,null)}" target="_blank" rel="noopener">Search TCGplayer ↗</a></div>`:''}
  <div class="stbtns">${done?`<button class="stundo" data-act="have" data-l="${l.id}" data-id="${esc(k)}" data-d="-1">Undo</button>`:`<button class="stfound" data-act="have" data-l="${l.id}" data-id="${esc(k)}" data-d="1">Found 1</button>${x.have?`<button class="stundo" data-act="have" data-l="${l.id}" data-id="${esc(k)}" data-d="-1" aria-label="Undo one">↺</button>`:''}`}</div></div>`}
/* ---- buy list linked to a deck: you enter what you HAVE, it works out what to buy and follows the deck ---- */
function mkBuySheet(stage){const ds=ST.lists.filter(x=>x.type==='deck'&&!x.archived&&BY[x.leader]).sort((a,b)=>(b.ts||0)-(a.ts||0));
  if(stage!=='decks')return sheet('New buy list',`<div class="newc2"><button class="big s" data-act="mkbuyd"><span class="ic">🃏</span><span><b>From a deck</b><small>Lists what you’re missing for one of your decks. Keeps up when you change the deck.</small></span></button><button class="big s" data-act="mkbuye"><span class="ic">🔍</span><span><b>Start empty</b><small>Add cards yourself with search</small></span></button></div>`,'mkb');
  sheet('Which deck?',ds.length?ds.map(dk=>{const L=linkedBuy(dk.id);return `<button class="bfb gmrow" data-act="mkbuyp" data-id="${dk.id}"><span class="bfbh"><b>${esc(dk.name)}</b><small>${esc(BY[dk.leader].name)} · ${dprog(dk)}/50${L?' · has a buy list ›':dk.haveSnap?' ›':' · cards I have not entered yet ›'}</small></span></button>`}).join(''):'<div class="empty">No decks yet.</div>','mkbd')}
function linkedBuy(did,any){return ST.lists.find(x=>x.type==='buy'&&x.link&&x.from===did&&(any||!x.archived))}
function deckRows(dk){const r=[];if(dk.leader&&BY[dk.leader])r.push([dk.leader,1]);deckCards(dk).forEach(({c,n})=>{if(n>0)r.push([c.id,n])});return r}
function haveStale(dk){const h=dk.haveSnap;if(!h)return false;return deckRows(dk).some(([cid,n])=>h[cid]!==n)}
function syncLinked(L){const dk=listById(L.from);if(!dk||dk.type!=='deck')return;
  if(L.own){for(const k in L.own)ST.owned[k]=Math.max(ownedN(k),L.own[k]);if(L.snap&&Object.keys(L.snap).length&&!dk.haveSnap)dk.haveSnap=L.snap;delete L.own;delete L.snap}
  const snap=dk.haveSnap,out={};
  deckRows(dk).forEach(([cid,n])=>{const h=Math.min(ownedN(cid),n),need=n-h;if(need<=0)return;const prev=L.cards[cid]||{};out[cid]={need,have:Math.min(prev.have||0,need),of:n,...(snap&&snap[cid]!==n?{unsure:1}:{})}});
  L.cards=out}
function syncAllLinked(){const seen={};let drop=false;for(const L of ST.lists)if(L.type==='buy'&&L.link){const k=L.from;if(seen[k]&&(!L.archived||seen[k].archived)){L._dup=1;drop=true;continue}if(seen[k]&&seen[k].archived&&!L.archived){seen[k]._dup=1;drop=true}seen[k]=L;syncLinked(L)}
  if(drop){ST.lists=ST.lists.filter(x=>!x._dup);save()}}
function mkLinked(did){const dk=listById(did);let L=linkedBuy(did,true);if(L){if(L.archived){L.archived=false;save()}return L}L=mkList('buy',null,'Buy: '+dk.name);L.from=did;L.link=1;syncLinked(L);save();return L}
let HD=null;
SCREENS.buyhave=p=>{const dk=listById(p.id);const rows=deckRows(dk);const st=dk.haveSnap||{};
  if(!HD||HD.deck!==dk.id){HD={deck:dk.id,v:{}};rows.forEach(([cid])=>HD.v[cid]=ownedN(cid))}
  return `<div class="top"><button class="back" data-act="hvback">‹</button><h1 style="font-size:24px">Cards I have</h1></div>
  <div class="pad"><div class="hint mt"><b>${esc(dk.name)}</b> · Type how many of each card you own, then Save.${dk.haveSnap&&haveStale(dk)?' <b class="unst">!</b> marks cards that changed in the deck since you last saved.':''}</div>
  ${rows.map(([cid,n])=>{const c=BY[cid],h=HD.v[cid]||0,un=dk.haveSnap&&st[cid]!==n;return `<div class="row hvrow"><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(dver(dk,cid))}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="card" data-id="${cid}"><span class="nm">${un?'<b class="unst">!</b> ':''}${esc(c.name)}</span><span class="sub">${c.cat==='Leader'?'Leader':'Deck runs '+n}</span><span class="sub hvneed" data-hvn="${cid}" data-n="${n}">${h>=n?'✓ Enough':'Short '+(n-h)}</span></div>
    <div class="hvbox"><span>Have:</span><button data-act="hvd" data-id="${cid}" data-d="-1" aria-label="One fewer">−</button><input type="number" inputmode="numeric" min="0" value="${h}" data-in="hv" data-id="${cid}" data-n="${n}" aria-label="How many you have"><button data-act="hvd" data-id="${cid}" data-d="1" aria-label="One more">+</button></div></div>`}).join('')}
  <div class="hint c mt">These counts are your collection. Every deck and buy list uses them.</div>
  <div style="height:110px"></div></div>
  <div class="foot"><button class="btn" data-act="hvsave" data-id="${dk.id}">Save</button></div>`};
SCREENS.simple=p=>{
  const l=listById(p.id);const buy=l.type==='buy';
  const ent=Object.entries(l.cards).filter(([k,x])=>BY[baseOf(k)]&&!(l.shop&&l.type==='buy'&&!x.need));
  const byName=(a,b)=>BY[baseOf(a[0])].name.localeCompare(BY[baseOf(b[0])].name)||a[0].localeCompare(b[0]);
  if(!buy){
    const rows=ent.sort(byName);
    return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">${esc(l.name)}</h1><button class="x" data-act="deckmenu2" data-id="${l.id}">⋯</button></div>
    <div class="pad"><div class="hint mt">Cards you want someday.</div>
    ${rows.map(([k])=>{const c=BY[baseOf(k)],vl=verLabel(k);return `<div class="row"><span class="bar" style="background:${HEX[c.col[0]]}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(k)}" onerror="this.style.visibility='hidden'" alt=""><div class="mid" data-act="card" data-id="${c.id}" data-v="${k}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id} · ${c.cat}${vl?' · '+esc(vl):''}</span></div><button class="plus" data-act="rmcard" data-l="${l.id}" data-id="${esc(k)}" aria-label="Remove">×</button></div>`}).join('')||'<div class="empty">Empty so far.</div>'}
    <div style="height:100px"></div></div><div class="foot"><button class="btn" data-act="loopmore" data-l="${l.id}">＋ Add cards</button></div>`}
  const mode=l.shop?'shop':(p.mode||'view');
  const rows=ent.sort((a,b)=>l.shop?((a[1].have>=a[1].need)-(b[1].have>=b[1].need))||byName(a,b):byName(a,b));
  const left=ent.reduce((s,[k,x])=>s+Math.max(0,x.need-x.have),0),tot=ent.reduce((s,[k,x])=>s+x.need,0);
  let est=0,unp=0;ent.forEach(([k,x])=>{const m=Math.max(0,x.need-x.have);if(!m)return;const p=priceOf(k);if(p&&p.m!=null)est+=m*p.m;else unp++});
  const head=l.shop?`<div class="shopbar"><div><b>🛒 Shop mode</b><span>${left?left+' card'+(left===1?'':'s')+' left':'All done!'}${PRICES&&left?' · about '+money(est)+(unp?' (+'+unp+' unpriced)':''):''}</span></div><button class="btn line small" data-act="shopoff" data-id="${l.id}">Done</button></div>
    <div class="hint" style="margin:8px 2px">${PRICES&&PRICES.asOf?'TCGplayer market prices as of '+esc(PRICES.asOf)+'. ':'No prices loaded. '}<button class="link" data-act="prices" data-id="${l.id}">${PRICES?'Refresh prices':'Get prices'}</button></div>`
    :mode==='edit'?`<div class="hint mt">Change how many to buy. Take a card to 0 to delete it.</div>`
    :`<button class="btn line mt" data-act="shopon" data-id="${l.id}">🛒 Shop mode</button><div class="hint mt">${left?left+' card'+(left===1?'':'s')+' to buy':''}</div>`;
  const LK=l.link&&listById(l.from),uns=ent.filter(([k,x])=>x.unsure).length;
  const lkb=LK?`<div class="lkban"><span>🔗 Follows the deck <b>${esc(LK.name)}</b></span><button class="link" data-act="lkdeck" data-id="${LK.id}">Open deck ›</button></div>${uns&&!l.shop?`<div class="warn">! ${uns} card${uns===1?'':'s'} changed in the deck since you last saved Cards I have. They show what the deck runs now, but you haven’t confirmed what you have. <button class="link" data-act="buyhave" data-id="${LK.id}">Update cards I have ›</button></div>`:''}${!LK.haveSnap&&!l.shop?`<div class="hint mt">You haven’t entered the cards you have for this deck yet, so the whole deck is on the list. <button class="link" data-act="buyhave" data-id="${LK.id}" style="padding:0">Enter cards I have ›</button></div>`:''}`:'';
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">${esc(l.name)}</h1><button class="btn line small" data-act="manage" data-id="${l.id}">Manage</button></div>
  <div class="pad">${lkb}${head}<div id="buyrows" class="${mode==='shop'?'shopgrid':''}">${rows.map(([k,x])=>buyRowHTML(l,k,x,mode)).join('')||(mode==='edit'?'<div class="empty">Empty so far. Add cards below.</div>':'<div class="empty">Empty so far. Tap Edit list to add cards.</div>')}</div>
  <div style="height:110px"></div></div>${l.shop?'':mode==='edit'?`<div class="foot"><div class="buyadd"><button class="btn sec" data-act="loopmore" data-l="${l.id}">＋ Add cards</button><button class="btn" data-act="bopen" data-id="${l.id}" data-v="view">Done</button></div></div>`:LK?`<div class="foot"><button class="btn sec" data-act="buyhave" data-id="${LK.id}">📦 Cards I have</button></div>`:`<div class="foot"><button class="btn sec" data-act="bopen" data-id="${l.id}" data-v="edit">✏️ Edit list</button></div>`}`};
/* Manage from a Leader banner: one build goes straight to its options, several ask which */
function gManage(ids){const ds=ids.map(listById).filter(Boolean);if(ds.length===1){const b=document.createElement('button');b.dataset.act='manage';b.dataset.id=ds[0].id;b.hidden=true;document.body.appendChild(b);b.click();b.remove();return}
  sheet('Which build?',ds.map(dk=>{const cs=deckCards(dk).slice(0,6);return `<button class="bfb gmrow" data-act="manage" data-id="${dk.id}"><span class="bfbh"><b>${esc(dk.name)}</b><small>${dprog(dk)}/50 · ${dk.status==='completed'?'Completed':'Cooking'} ›</small></span><span class="bfth">${cs.map(({c,v})=>`<img referrerpolicy="no-referrer" loading="lazy" src="${img(v||c.ver[0][0])}" alt="" onerror="this.style.visibility='hidden'">`).join('')}</span></button>`}).join(''),'gm')}
/* add from decks: one build at a time. Add all, or pick cards in a picture grid. Cards already on the list get a short check afterwards. */
let BF={stage:'builds',did:null,pick:{},ov:[]};
function bfRows(dk){const r=[];if(dk.leader&&BY[dk.leader])r.push([dk.leader,1]);Object.entries(dk.cards).forEach(([k,n])=>{if(BY[k]&&n>0)r.push([k,n])});
  return r.map(([k,n])=>({k,n,want:Math.max(0,n-ownedN(k))})).sort((a,b)=>(BY[b.k].cat==='Leader')-(BY[a.k].cat==='Leader')||(BY[a.k].cost??99)-(BY[b.k].cost??99)||BY[a.k].name.localeCompare(BY[b.k].name))}
function bfDecksHTML(lid){const ds=ST.lists.filter(x=>x.type==='deck'&&!x.archived&&BY[x.leader]);
  if(!ds.length)return '<div class="empty">No decks yet.</div>';
  const gs=leaderGroups(ds);
  return gs.map(([L,builds])=>{const c=BY[L];
    return `<details class="bfl" ${gs.length===1?'open':''}><summary><img referrerpolicy="no-referrer" src="${img(c.ver[0][0])}" alt="" onerror="this.style.visibility='hidden'"><span class="mid"><b>${esc(c.name)}</b><small>${c.col.split('').map(x=>`<span style="color:${x==='K'?'#A1A1A6':HEX[x]}">${CNAME[x]}</span>`).join(' · ')} · ${builds.length} build${builds.length===1?'':'s'}</small></span><i>▾</i></summary>
    ${builds.map(dk=>{const cs=deckCards(dk).slice(0,8),need=bfRows(dk).reduce((a,r)=>a+r.want,0);
      return `<div class="bfb"><span class="bfbh"><b>${esc(dk.name)}</b><small>${dprog(dk)}/50 · ${need?'you need '+need+' more':'you have everything'}</small></span><span class="bfth">${cs.map(({c,v})=>`<img referrerpolicy="no-referrer" loading="lazy" src="${img(v||c.ver[0][0])}" alt="" onerror="this.style.visibility='hidden'">`).join('')||'<small class="hint">No cards yet</small>'}</span>
      <span class="bfbtns"><button class="btn small" data-act="bfaddall" data-l="${lid}" data-d="${dk.id}" ${need?'':'disabled'}>Add all ${need||''}</button><button class="btn small sec" data-act="bfpick" data-l="${lid}" data-d="${dk.id}">Pick cards</button></span></div>`}).join('')}</details>`}).join('')}
function bfPickHTML(lid){const dk=listById(BF.did);if(!dk)return bfDecksHTML(lid);const rows=bfRows(dk);
  const sel=Object.entries(BF.pick).filter(([k,q])=>q>0),copies=sel.reduce((a,[k,q])=>a+q,0);
  return `<div class="bfacts"><button class="link" data-act="bfback" data-id="${lid}">‹ All decks</button><button class="link" data-act="bfselall">Select all I need</button></div>
  <div class="bfph"><b>${esc(dk.name)}</b></div><div class="hint">Tap the cards you need to buy. Cards you don’t tap are ones you already have.</div>
  <div class="bfgrid">${rows.map(r=>{const c=BY[r.k],q=BF.pick[r.k]||0;return `<div class="bfg ${q?'on':''} ${r.want?'':'have'}"><button class="bfgi" data-act="bfgt" data-k="${r.k}" aria-label="${esc(c.name)}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(dver(dk,r.k))}" alt="" onerror="this.style.visibility='hidden'">${q?'<span class="bfck">✓</span>':''}</button>
    ${q?`<span class="stepper bfgs"><button data-act="bfgq" data-k="${r.k}" data-d="-1" aria-label="One fewer">−</button><b>${q}</b><button data-act="bfgq" data-k="${r.k}" data-d="1" aria-label="One more">+</button></span>`:`<small>${r.want?'need '+r.want:'have all'}</small>`}</div>`}).join('')}</div>
  <button class="btn mt" data-act="bfpickadd" data-l="${lid}" ${sel.length?'':'disabled'}>${sel.length?`Add ${sel.length} card${sel.length===1?'':'s'} · ${copies} cop${copies===1?'y':'ies'}`:'Tap the cards you need'}</button>`}
/* put cards on the list; anything already there is held back for a quick check */
function bfMerge(lid,dk,items){const L=listById(lid);let add=0;BF.ov=[];
  items.forEach(([k,q,n])=>{if(!q)return;const x=L.cards[k];if(!x||!x.need){L.cards[k]={need:q,have:x?x.have:0,of:n};add++;return}
    const keep=Math.max(x.need,q),both=x.need+q;if(keep===both){x.need=keep;add++;return}
    BF.ov.push({k,on:x.need,q,keep,both,pick:keep})});
  L.ts=Date.now();save();render(true);
  if(BF.ov.length){BF.stage='ov';BF.added=add;BF.from=dk.name;addTab(lid,'decks')}
  else{closeSheet('lq');BF.stage='builds';toast(add?'Added '+add+' card'+(add===1?'':'s'):'Nothing new to add')}}
function bfOvHTML(lid){return `<div class="bfph"><b>Added ${BF.added} card${BF.added===1?'':'s'}</b></div><div class="hint">${BF.ov.length} ${BF.ov.length===1?'was':'were'} already on your list. How many do you want in total?</div>
  ${BF.ov.map((o,i)=>{const c=BY[o.k];return `<div class="clrow"><b>${esc(c.name)}</b><span class="hint">${c.cat==='Leader'?'Leader · ':''}On list ${o.on} · ${esc(BF.from)} ${o.q}</span><div class="seg"><button class="${o.pick===o.keep?'on':''}" data-act="bfov" data-i="${i}" data-v="${o.keep}">${o.keep===o.on?'Keep '+o.keep:'Top up to '+o.keep}</button><button class="${o.pick===o.both?'on':''}" data-act="bfov" data-i="${i}" data-v="${o.both}">Make ${o.both}</button></div></div>`}).join('')}
  <button class="btn mt" data-act="bfovdone" data-l="${lid}">Done</button>`}
function bfCount(){}
function bfNextLabel(){}

/* ---- themes ---- */
const THEMES=[
 {id:'default',name:'Plain white',bg:'#fff',dim:0,panel:'245,245,247',op:1,text:'dark',accent:'#0066CC',plain:true},
 {id:'night',name:'Night',bg:'#0F0F12',dim:0,panel:'30,30,36',op:.92,text:'light',accent:'#4DA3FF'},
 {id:'sky',name:'Sky',bg:'linear-gradient(160deg,#BFE3FF 0%,#FFF3D6 100%)',dim:0,panel:'255,255,255',op:.72,text:'dark',accent:'#0066CC'},
 {id:'sunset',name:'Sunset',bg:'linear-gradient(160deg,#FF9A76 0%,#7A4C9B 100%)',dim:.1,panel:'24,14,44',op:.6,text:'light',accent:'#FFB454'},
 {id:'sea',name:'Deep sea',bg:'linear-gradient(170deg,#0B3C5D 0%,#0B1F33 100%)',dim:0,panel:'8,28,48',op:.7,text:'light',accent:'#3DD6C6'},
 {id:'paper',name:'Paper',bg:'#EFE6D3',dim:0,panel:'250,244,230',op:.9,text:'dark',accent:'#B3472B'}];
const ACCENTS=['#0066CC','#D92D20','#2E9E5B','#8A4FC7','#E8B400','#1D1D1F'];
let DEFTHEME=null;try{DEFTHEME=JSON.parse(localStorage.getItem('skypiedia.deftheme')||'null')}catch(e){}
const FALLBACK_THEME=()=>THEMES.find(t=>t.id==='sunset');
function curTheme(){return ST.theme||DEFTHEME||FALLBACK_THEME()}
function applyTheme(t){
  t=t||curTheme();const h=document.documentElement,s=h.style;
  h.classList.toggle('themed',!t.plain);
  const bg=t.img?`url(${t.img})`:t.bg;
  s.setProperty('--bgimg',bg);s.setProperty('--bgpos',`${t.px??50}% ${t.py??50}%`);s.setProperty('--zoom',t.zoom||1);s.setProperty('--dim',t.dim||0);s.setProperty('--panelrgb',t.panel);s.setProperty('--panelop',t.op);s.setProperty('--accent',t.accent||'#0066CC');
  s.setProperty('--text',t.textc||(t.text==='light'?'#F5F5F7':'#1D1D1F'));s.setProperty('--muted',t.mutedc||(t.textc?'color-mix(in srgb,'+t.textc+' 72%,transparent)':(t.text==='light'?'#C7C7CC':'#6E6E73')));s.setProperty('--line',t.text==='light'?'rgba(255,255,255,.22)':'rgba(0,0,0,.12)');
  const ov=!t.plain&&t.sstyle==='overlay';
  h.classList.toggle('sheetimg',!t.plain&&(!!t.simg||ov));h.classList.toggle('sover',ov);
  s.setProperty('--simg',t.simg?`url(${t.simg})`:'none');if(t.simg||ov){s.setProperty('--sheetov',t.sov??.72);s.setProperty('--spos',`${t.spx??50}% ${t.spy??50}%`);s.setProperty('--sblur',(t.sblur||0)+'px')}
  if(ov){const base=t.scol||rgbHex(t.panel),tx=t.textc||(t.text==='light'?'#F5F5F7':'#1D1D1F'),ok=contrast(base,tx)>=3.5,lt=hexLum(base)<.4;
    s.setProperty('--sbase',base);s.setProperty('--sstr',t.sstr??.18);
    s.setProperty('--stext',ok?tx:(lt?'#F5F5F7':'#1D1D1F'));s.setProperty('--smuted',ok?'var(--muted)':(lt?'#C7C7CC':'#6E6E73'));
    const darkTx=hexLum(ok?tx:(lt?'#F5F5F7':'#1D1D1F'))<.3,pl=hexLum(rgbHex(t.panel));
    s.setProperty('--spanel',darkTx?(pl>.6?t.panel:'255,255,255'):(pl<.3?t.panel:'20,20,24'))}
  const tc=document.querySelector('meta[name=theme-color]');if(tc)tc.content=t.plain?'#ffffff':(t.text==='light'?'#111111':'#ffffff')}
function setTheme(t){ST.theme=t;save();applyTheme(t)}
const swatchBg=t=>t.img?`url(${t.img}) ${t.px??50}% ${t.py??50}%/cover`:t.bg;
SCREENS.theme=()=>{
  const cur=curTheme();const my=ST.myTheme;
  const tile=t=>`<button class="swatch ${cur.id===t.id?'on':''}" style="background:${swatchBg(t)};${t.text==='dark'?'color:#1D1D1F;text-shadow:none':''}" data-act="pickthemeid" data-id="${t.id}">${esc(t.name)}${cur.id===t.id?' ✓':''}</button>`;
  const c=my||{id:'custom',name:'My theme',bg:'#444',dim:.25,panel:'20,20,24',op:.6,text:'light',accent:'#0066CC'};
  return `<div class="top"><button class="back" data-act="back">‹</button><h1>Theme</h1></div>
  <div class="pad" style="padding-bottom:40px">${ISADMIN?(()=>{const all=[...THEMES,...DBTHEMES],cur=all.find(x=>(x.dbid||x.id)===DEFID);return `<div class="defbox"><span class="defsw" style="background:${swatchBg(DEFTHEME||FALLBACK_THEME())}"></span><div class="mid"><small>Site default · what everyone sees</small><b>${esc(cur?cur.name:(DEFTHEME&&DEFTHEME.name)||'Built-in')}</b></div><button class="btn small" data-act="defpick">Change</button></div>`})():''}<div class="lbl">Pick a theme</div><div class="tg"><button class="swatch newth" data-act="thnew"><span class="nplus">＋</span>New theme</button>${(()=>{const sd={...(DEFTHEME||FALLBACK_THEME()),id:'sitedefault',name:'Site default'};const on=!ST.theme;return `<button class="swatch ${on?'on':''}" style="background:${swatchBg(sd)};${sd.text==='dark'?'color:#1D1D1F;text-shadow:none':''}" data-act="pickthemeid" data-id="sitedefault">Site default${on?' ✓':''}</button>`})()}${[...THEMES,...DBTHEMES].map(tile).join('')}</div>${ISADMIN&&DBTHEMES.length?`<button class="btn line mt" data-act="thmanage">Manage themes · rename or delete</button>`:''}
  <div class="lbl" id="mkown">Make your own</div>
  <button class="swatch ${cur.id==='custom'?'on':''}" style="height:120px;background:${swatchBg(c)}" data-act="pickthemeid" data-id="custom">${my?'My theme':'My theme (add a photo below)'}${cur.id==='custom'?' ✓':''}</button>
  ${c.img?`<div class="lbl">Move the photo to pick what shows</div><div class="crop" id="crop"><div class="cl" style="--bgimg:url(${c.img});--bgpos:${c.px??50}% ${c.py??50}%;--zoom:${c.zoom||1}"></div></div><div class="hint c">Drag the picture. Use zoom to get closer.</div><div class="lbl">Zoom</div><input type="range" min="100" max="300" value="${Math.round((c.zoom||1)*100)}" data-th="zoom">`:''}
  <label class="btn sec mt" style="cursor:pointer">Choose a photo<input type="file" accept="image/*" data-in="tfile" style="display:none"></label>
  <div class="lbl">Photo dimming</div><input type="range" min="0" max="80" value="${Math.round((c.dim||0)*100)}" data-th="dim">
  <div class="lbl">Box color</div><div class="cpick"><input type="color" value="${rgbHex(c.panel)}" data-col="panel"><span>The boxes behind your text</span></div>
  <div class="lbl">Box see-through</div><input type="range" min="30" max="100" value="${Math.round((c.op||.6)*100)}" data-th="op"><div class="hint">Lower = more of your photo shows through the boxes.</div>
  <div class="lbl">Pop-up background</div><div class="hint">How pop-up windows like Add cards, Edit search and card options look.</div>
  <div class="seg mt"><button class="${c.sstyle!=='overlay'?'on':''}" data-act="sstyle" data-v="behind">Photo behind</button><button class="${c.sstyle==='overlay'?'on':''}" data-act="sstyle" data-v="overlay">Solid + overlay</button></div>
  <div class="hint">${c.sstyle==='overlay'?'A solid color in back, with your photo floating see-through in front of everything. Any regular photo works, and taps go right through it. Leave the photo off for plain solid.':'Your photo sits behind the pop-up with a see-through wash over it.'}</div>
  ${c.sstyle==='overlay'?`<div class="lbl">Pop-up color</div><div class="cpick"><input type="color" value="${c.scol||rgbHex(c.panel)}" data-col="scol"><span>The solid color under the overlay</span></div>`:''}
  ${c.simg?`<div class="hint c" style="margin-top:8px">Drag to choose what shows. The photo stays put and pop-ups open over it from the bottom, so short pop-ups show the bottom part.</div><div class="crop scrop" id="scrop"><div class="cl" style="--bgimg:url(${c.simg});--bgpos:${c.spx??50}% ${c.spy??50}%"></div><div class="scov"></div><div class="sbar s1"></div><div class="sbar s2"></div></div>`:''}
  <div class="acts2 mt"><label class="btn sec" style="cursor:pointer;display:flex;align-items:center;justify-content:center">${c.simg?'Change photo':'Choose a photo'}<input type="file" accept="image/*" data-in="sfile" style="display:none"></label>${c.simg?'<button class="btn line" data-act="srm">Remove</button>':''}</div>
  ${c.simg?`<button class="btn mt" data-act="spreview">Preview a pop-up</button>
  ${c.sstyle==='overlay'?`<div class="lbl">Overlay strength</div><input type="range" min="5" max="50" value="${Math.round((c.sstr??.18)*100)}" data-th="sstr"><div class="hint">Lower = fainter layer, easier to read.</div>`:`<div class="lbl">Pop-up photo fade</div><input type="range" min="20" max="95" value="${Math.round((c.sov??.72)*100)}" data-th="sov"><div class="hint">Higher = easier to read, lower = more photo.</div>`}
  <div class="lbl">Pop-up photo blur</div><input type="range" min="0" max="20" value="${c.sblur||0}" data-th="sblur"><div class="hint">Softens a busy photo so text stands out.</div>`:''}
  <div class="lbl">Text style</div><div class="seg"><button class="${c.text==='dark'?'on':''}" data-act="ttext" data-v="dark">Dark text</button><button class="${c.text==='light'?'on':''}" data-act="ttext" data-v="light">Light text</button></div><div class="hint">A quick start. Fine-tune with the colors below.</div>
  <div class="lbl">Main text</div><div class="cpick"><input type="color" value="${c.textc||(c.text==='light'?'#F5F5F7':'#1D1D1F')}" data-col="textc"><span>Titles, names and card text</span></div>
  <div class="lbl">Secondary text</div><div class="cpick"><input type="color" value="${c.mutedc||(c.text==='light'?'#C7C7CC':'#6E6E73')}" data-col="mutedc"><span>Small labels, hints and counts</span></div><button class="link" data-act="tmuted0" style="padding:4px 0">Match main text automatically</button><div></div>
  <div class="lbl">Accent</div><div class="cpick"><input type="color" value="${c.accent||'#0066CC'}" data-col="accent"><span>Buttons, links and highlights</span></div><div class="adots mt">${ACCENTS.map(a=>`<button class="${(c.accent||'#0066CC')===a?'on':''}" style="background:${a};--c:${a}" data-act="tacc" data-v="${a}" aria-label="${a}"></button>`).join('')}</div>
  ${ISADMIN?`<div class="lbl">Admin: publish for everyone</div>${(()=>{const src=c.srcDb&&DBTHEMES.find(x=>x.dbid===c.srcDb);return `<label class="inp plain"><input id="pubname" placeholder="Theme name" maxlength="40" value="${esc(src?src.name:(c.srcName||''))}"></label>${src?`<button class="btn mt" data-act="pubsave">Save changes to “${esc(src.name)}”</button><button class="btn sec mt" data-act="publish">Save as a new copy</button><div class="hint">Saving changes updates it for everyone. A new copy keeps the original as it is.</div>`:`<button class="btn mt" data-act="publish">Publish as a new built-in theme</button>`}`})()}`:`<div class="hint mt">Your own theme saves on this device${AUTH?' and your account':''}. Sign in under Settings to sync it.</div>`}</div>`};
function hexLum(h){const c=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function contrast(a,b){const x=hexLum(a),y=hexLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
const rgbHex=p=>'#'+(p||'20,20,24').split(',').map(n=>(+n).toString(16).padStart(2,'0')).join('');
const hexRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(',');
function popPreview(){const c=customBase(),cs=CARDS.filter(x=>x.cat==='Character'&&legal(x)).slice(40,46);
  sheet('Add cards to “Preview”',`<div class="seg addtabs"><button class="on">Quick search</button><button>Full search</button></div>
  <label class="inp plain"><span>🔍</span><input value="luffy" readonly></label>
  <div class="dots lqdots">${Object.keys(HEX).map(k=>`<span class="dot" style="--c:${HEX[k]}"></span>`).join('')}</div>
  ${cs.map(x=>`<div class="lqrow"><img referrerpolicy="no-referrer" src="${img(x.ver[0][0])}" alt="" onerror="this.style.visibility='hidden'"><span class="mid"><b>${esc(x.name)}</b><span class="hint">${x.id} · cost ${x.cost}</span></span><span class="av-p">＋ Add</span></div>`).join('')}
  <div class="pvctl">${c.sstyle==='overlay'?`<div class="lbl">Overlay strength</div><input type="range" min="5" max="50" value="${Math.round((c.sstr??.18)*100)}" data-th="sstr">`:`<div class="lbl">Fade</div><input type="range" min="20" max="95" value="${Math.round((c.sov??.72)*100)}" data-th="sov">`}<div class="lbl">Blur</div><input type="range" min="0" max="20" value="${c.sblur||0}" data-th="sblur"><div class="hint">Changes save as you slide.</div></div>`,'spv')}
function defPicker(){const all=[...THEMES.filter(t=>!t.plain||true),...DBTHEMES];
  sheet('Pick the site default',`<div class="hint">Everyone who hasn’t picked their own theme sees this one.</div><div class="tg mt">${all.map(t=>{const k=t.dbid||t.id,on=k===DEFID;return `<button class="swatch ${on?'on':''}" style="background:${swatchBg(t)};${t.text==='dark'?'color:#1D1D1F;text-shadow:none':''}" data-act="defset" data-id="${k}" data-n="${esc(t.name)}">${esc(t.name)}${on?' ✓ Default':''}</button>`}).join('')}</div><div class="hint mt">Want your own theme as the default? Publish it below first, then pick it here.</div>`,'defp')}
function themeManager(){sheet('Manage themes',`<div class="hint">Themes you published for everyone. Deleting one removes it for everyone.</div>`+DBTHEMES.map(x=>`<div class="throw"><span class="thsw" style="background:${swatchBg(x)}"></span><span class="mid"><b>${esc(x.name)}</b>${DEFID===x.dbid?'<small>Default for everyone</small>':''}</span><span class="thbtns"><button class="link" data-act="thedit" data-id="${x.dbid}">Edit look</button><button class="link" data-act="threname" data-id="${x.dbid}">Rename</button>${DEFID===x.dbid?'':`<button class="link" data-act="setdefault" data-id="${x.dbid}">Make default</button>`}<button class="link dz" data-act="thdel" data-id="${x.dbid}">Delete</button></span></div>`).join('')+`<div class="hint mt">Edit look loads a theme into the editor below. Change it, then tap “Save changes”.</div>`,'thm')}
function customBase(){return ST.myTheme||{id:'custom',name:'My theme',bg:'#444',dim:.25,panel:'20,20,24',op:.6,text:'light',accent:'#0066CC'}}
function updateCustom(patch){const t={...customBase(),...patch,id:'custom'};ST.myTheme=t;setTheme(t);const keep=$('.screen',app()).scrollTop;render();$('.screen',app()).scrollTop=keep}
function photoToTheme(file,field){field=field||'img';
  const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1400/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    const keepAlpha=field==='simg'&&/png|svg|webp|gif/.test(file.type);let u=keepAlpha?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.78);try{updateCustom(field==='simg'?{simg:u,sov:customBase().sov??.72}:{img:u,px:50,py:50,zoom:1,dim:Math.max(customBase().dim,.2)})}catch(e){toast('That photo is too big to save')}};im.src=r.result};r.readAsDataURL(file)}
SCREENS.settings=()=>`<div class="top"><button class="back" data-act="back">‹</button><h1>Settings</h1></div><div class="pad mt">
  <div class="lbl">You</div><label class="inp plain"><input id="nm" placeholder="Your name" value="${esc(ST.name)}"></label>
  <div class="lbl">Account</div><div class="cell" data-act="account"><span>${AUTH?'Signed in':'Sign in to sync'}</span><span class="v">${AUTH?esc(AUTH.user.email):'optional'} ›</span></div>
  <div class="lbl">Look</div><div class="cell" data-act="theme"><span>Theme</span><span class="v">${esc(curTheme().name)} ›</span></div>
  <div class="lbl">App</div><div class="cell" style="cursor:default"><span>Version</span><span class="v">${esc(window.BUILD||'dev')}</span></div>
  <div class="lbl">Card data</div><div class="cell" style="cursor:default"><span>Cards in the app</span><span class="v">${CARDS.length.toLocaleString()}</span></div><div class="cell" style="cursor:default"><span>Legal list checked</span><span class="v">${esc(DATA.asOf)}</span></div>
  <div class="cell" style="cursor:default"><span>Cards I own</span><span class="v">${Object.values(ST.owned).reduce((a,b)=>a+b,0)}</span></div>
  <div class="hint mt">${AUTH?'Your lists sync to your account.':'Your lists are saved on this device. Sign in to sync them across devices.'}</div></div>`;
AFTER.settings=scr=>{$('#nm',scr).addEventListener('input',e=>{ST.name=e.target.value;save()})};

/* ---------- Loops: combos worth remembering, without making a deck ---------- */
const loopsAll=()=>ST.lists.filter(l=>l.type==='loop'&&!l.archived).sort((a,b)=>(b.ts||0)-(a.ts||0));
const loopsWith=id=>loopsAll().filter(l=>l.cards[id]).length;
let LOOPCUR=null;
function toggleLoopCard(lid,cid,force){const l=listById(lid);if(!l)return false;const has=!!l.cards[cid];const want=force===undefined?!has:force;if(want&&!has)l.cards[cid]=1;else if(!want&&has)delete l.cards[cid];l.ts=Date.now();save();LOOPCUR=lid;return want}
SCREENS.loop=p=>{
  const l=listById(p.id);if(!l)return'<div class="top"><button class="back" data-act="back">‹</button><h1>Loop</h1></div>';
  const ids=Object.keys(l.cards).filter(i=>BY[i]);
  return `<div class="top"><button class="back" data-act="back">‹</button><h1 style="font-size:22px">${esc(l.name)}</h1><button class="x" data-act="manage" data-id="${l.id}" aria-label="Manage loop">⋯</button></div>
  <div class="pad"><div class="av-lab">How it works</div><label class="inp plain" style="height:auto;padding:10px 12px;align-items:flex-start"><textarea id="lnotes" rows="4" placeholder="Write the steps, e.g. play A, activate B, rest C to replay…" style="flex:1;border:0;outline:0;font:inherit;font-size:16px;background:transparent;resize:vertical;min-width:0;color:inherit">${esc(l.notes||'')}</textarea></label>
  <div class="av-lab">${ids.length} card${ids.length===1?'':'s'} in this loop</div>
  <div class="lgrid" id="loopgrid">${ids.map(i=>`<div class="lc"><img referrerpolicy="no-referrer" loading="lazy" data-act="lcard" data-id="${i}" src="${img(BY[i].ver[0][0])}" alt="${esc(BY[i].name)}" onerror="this.style.opacity=.3"><button class="lx" data-act="loopt" data-l="${l.id}" data-id="${i}" aria-label="Remove ${esc(BY[i].name)}">×</button><small>${esc(BY[i].name)}</small></div>`).join('')||'<div class="empty" style="grid-column:1/-1">No cards yet — add the pieces of your loop.</div>'}</div>
  <div style="height:100px"></div></div><div class="foot"><div style="display:flex;gap:10px"><button class="btn" data-act="loopmore" data-l="${l.id}" style="flex:1">＋ Add cards</button></div></div>`};
function loopSheetBody(cid){
  const ls=loopsAll(),rec=ls.slice(0,3),rest=ls.slice(3),c=BY[cid];
  const row=l=>{const on=!!l.cards[cid],n=Object.keys(l.cards).length;return `<button class="lprow ${on?'on':''}" data-act="loopt" data-l="${l.id}" data-id="${cid}"><span class="mid"><b>${esc(l.name)}</b><span class="hint">${n} card${n===1?'':'s'}</span></span><span class="lpst">${on?'✓ Added':'Add'}</span></button>`};
  const cur=LOOPCUR&&listById(LOOPCUR);
  return `${ls.length?`<div class="av-lab" style="margin-top:0">Most recent</div>${rec.map(row).join('')}`:'<div class="hint">No loops yet — name your first one below.</div>'}
  ${rest.length?`<select id="lpmore" class="av-sel" style="width:100%;margin-top:8px" data-cid="${cid}"><option value="">More loops (${rest.length})…</option>${rest.map(l=>`<option value="${l.id}">${esc(l.name)}${l.cards[cid]?' ✓':''}</option>`).join('')}</select>`:''}
  <div class="av-lab">Or start a new loop</div><div class="av-add"><label class="inp plain"><input id="lpname" placeholder="e.g. Nami infinite" maxlength="40" autocomplete="off"></label><button class="btn" data-act="lpcreate" data-id="${cid}" style="width:auto;padding:0 16px;height:48px;white-space:nowrap">Create</button></div>
  ${cur&&cur.type==='loop'?`<button class="btn line mt" data-act="loopmore" data-l="${cur.id}">＋ Add more cards to “${esc(cur.name)}”</button>`:''}`}
function loopSheet(cid){const d=sheet('Add '+BY[cid].name+' to a loop',`<div id="lpbody">${loopSheetBody(cid)}</div>`,'loop');return d}
function loopSheetPaint(cid){const b=$('#lpbody');if(b)b.innerHTML=loopSheetBody(cid)}

function lqFiltHTML(){return cardCategoryHTML()+`<div class="dots lqdots">`+Object.keys(HEX).map(k=>`<button class="dot ${S.colors.includes(k)?'on':''}" style="--c:${HEX[k]}" data-act="lqcol" data-k="${k}" aria-label="${CNAME[k]}">${S.colors.includes(k)?'✓':''}</button>`).join('')+`</div><div class="lqcost">`+[0,1,2,3,4,5,6,7,8,9,10].map(n=>`<button class="${S.quickCosts.includes(n)?'on':''}" data-act="lqcost" data-k="${n}" aria-label="Cost ${n}${n===10?' or more':''}">${n}</button>`).join('')+`</div>`}
let LQSORT='cost',LQDIR=1,LQSHOWN=60;
const LQCO='RGBPKY',lqc=(a,b)=>(a.cost??99)-(b.cost??99),lqk=(a,b)=>LQCO.indexOf(a.col[0])-LQCO.indexOf(b.col[0])||a.col.length-b.col.length,lqn=(a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id);
/* set release order, newest first (TCGplayer's publish order) */
const RELORDER=['OP-18','EB-05','OP-17','ST-31','ST-32','ST-33','ST-34','ST-35','ST-36','OP-16','ST-30','OP15-EB04','EB-03','OP14-EB04','ST-29','OP-13','PRB-02','ST-22','OP-12','OP-11','ST-23','ST-24','ST-25','ST-26','ST-27','ST-28','EB-02','OP-10','ST-21','OP-09','PRB-01','ST-15','ST-16','ST-17','ST-18','ST-19','ST-20','OP-08','ST-14','OP-07','EB-01','ST-13','OP-06','ST-12','ST-11','OP-05','ST-10','OP-04','ST-08','ST-09','OP-03','ST-07','OP-02','ST-06','ST-05','OP-01','ST-01','ST-02','ST-03','ST-04'];
const lqDirLabel=()=>{const t={cost:['↑ Low to high','↓ High to low'],color:['↑ Red first','↓ Yellow first'],name:['↑ A to Z','↓ Z to A'],newest:['↓ Newest first','↑ Oldest first']}[LQSORT];return t[LQDIR>0?0:1]};
const lqDirArrow=()=>lqDirLabel().slice(0,1);
let RELR=null;function relRank(c){if(!RELR){RELR={};const bmax={};CARDS.forEach(x=>{const i=RELORDER.indexOf(x.ver[0][2]);if(i>=0)bmax[x.block]=Math.max(bmax[x.block]??-1,i)});CARDS.forEach(x=>{const i=RELORDER.indexOf(x.ver[0][2]);RELR[x.id]=i>=0?i:(bmax[x.block]??RELORDER.length)+0.5})}return RELR[c.id]}
const lqnum=c=>{const m=c.id.match(/-(\d+)/);return m?+m[1]:0};
const LQSORTS={cost:['cost','Cost',(a,b)=>lqc(a,b)||lqk(a,b)||lqn(a,b)],color:['color','Color',(a,b)=>lqk(a,b)||lqc(a,b)||lqn(a,b)],name:['name','Name',(a,b)=>lqn(a,b)],newest:['newest','Newest',(a,b)=>relRank(a)-relRank(b)||lqnum(b)-lqnum(a)||lqn(a,b)]};
const artLabel=v=>{if(tcgPid(v))return EXLAB[v]||'TCGplayer version';const vi=VI[v];if(!vi)return '';const base=baseOf(v);if(v===base||v.split('@')[0]===base)return 'Regular';return (EXNAME[v]||(/_r\d/.test(v)?'Reprint':'Alt art'))+' · '+vi[2]};
function lqOneRow(l,c){
  const typ=l&&l.type,entry=l&&l.cards[c.id],q=typ==='buy'?(entry&&entry.need)||0:typ==='deck'?entry||0:typ==='wish'?entry||l.cards[c.ver[0][0]]||0:typ==='loop'?entry||0:S.tagTo?(ST.tags[S.tagTo]||[]).includes(c.id):0;
  const toggle=typ==='wish'||typ==='loop'||!!S.tagTo;
  return `<div class="lqrow"><img referrerpolicy="no-referrer" loading="lazy" data-act="card" data-id="${c.id}" data-v="${esc(c.ver[0][0])}" src="${img(c.ver[0][0])}" alt="" onerror="this.style.visibility='hidden'"><span class="mid" data-act="card" data-id="${c.id}" data-v="${esc(c.ver[0][0])}"><b>${esc(c.name)}</b><span class="hint">${c.id} · ${colorNames(c)} · ${c.cat}${c.cat==='Leader'?'':' · cost '+(c.cost??'—')}</span></span><button class="av-p ${q?'on':''}" data-act="lqt" data-l="${l?l.id:''}" data-id="${c.id}">${q?(toggle?'✓ Added':'＋ ('+q+')'):'＋ Add'}</button></div>`}
function lqArtsRow(l,c){const buyL=l.type==='buy',vs=c.ver.filter((v,i,a)=>a.findIndex(x=>x[0].split('@')[0]===v[0].split('@')[0])===i);
  return `<div class="lqarts"><div class="lqah"><span><b>${esc(c.name)}</b> <span class="hint">${c.id} · ${c.cat}${c.cat==='Leader'?'':' · cost '+(c.cost??'—')} · ${vs.length} art${vs.length===1?'':'s'}</span></span><button class="lqpbtn" data-act="tcgall" data-l="${l.id}" data-id="${c.id}">$ Prices</button></div>
  <div class="lqstrip">${vs.map(v=>{const k=v[0],q=buyL?(l.cards[k]?l.cards[k].need:0):l.type==='wish'?(l.cards[k]?1:0):(l.cards[c.id]&&k===c.ver[0][0]?1:0);
    return `<div class="lqa ${q?'on':''}"><button class="lqai" data-act="lqv" data-l="${l.id}" data-k="${esc(k)}" aria-label="Add ${esc(c.name)} ${esc(artLabel(k))}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(k)}" alt="" onerror="this.style.visibility='hidden'"><span class="lqap">${q?(buyL?q:'✓'):'＋'}</span></button><small>${esc(artLabel(k))}</small>${(()=>{const pr=priceOf(k);return pr&&pr.m!=null?`<small class="lqpr">${money(pr.m)}</small>`:''})()}</div>`}).join('')}</div></div>`}
let ADDTAB='quick',FSV='build',FSL=null;
function defaultSearchMode(l){return l&&l.type==='deck'?'full':'quick'}
function searchDefaults(l,tagTo){return {addTo:l?l.id:null,tagTo:tagTo||null,legal:!(l&&(l.type==='buy'||l.type==='wish')),versions:false,colors:lockCols(l?l.id:null,tagTo)}}
function loopSearch(lid,tab,tagTo,seed){
  const l=lid?listById(lid):null;if(lid&&!l)return;
  closeSheet('lq');SEARCH_SESSION={S,VIEW,PTGT,CUR,SHOWN,CURCARD,CARDSEQ,CSI};
  FSL=lid||null;if(l)LOOPCUR=lid;
  setSearch({...searchDefaults(l,tagTo),...(seed||{})});
  if(!Array.isArray(S.quickCosts))S.quickCosts=[];
  PTGT=lid||'';
  VIEW=defaultSearchMode(l)==='full'?'grid':'list';LQSHOWN=60;FSV='build';BF.stage='builds';
  const tabs=[['quick','Quick search'],['full','Full search']].concat(l&&l.type==='buy'?[['decks','From decks']]:[]);
  sheet(l?'Add cards to “'+l.name+'”':tagTo?'Find cards to tag':'Search cards',`<div class="seg addtabs" id="addtabs">${tabs.map(t=>`<button data-act="lqtab" data-l="${lid||''}" data-v="${t[0]}">${t[1]}</button>`).join('')}</div><div id="lqbody"></div>`,'lq');
  addTab(lid,tab||defaultSearchMode(l))
}
function addTab(lid,t){
  ADDTAB=t;document.querySelectorAll('#addtabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===t));const B=$('#lqbody');if(!B)return;
  const l=lid?listById(lid):null;
  if(t==='quick'){
    B.innerHTML=`<label class="inp plain"><span>🔍</span><input id="lqs" value="${esc(S.quick||'')}" placeholder="Name, color, card number or effect…" autocomplete="off" autocapitalize="off"></label><div id="lqf">${lqFiltHTML()}</div><div class="lqctl"><div class="seg mini"><button data-act="lqleg" data-v="1" class="${S.legal?'on':''}">Legal</button><button data-act="lqleg" data-v="0" class="${S.legal?'':'on'}">All</button></div>${l&&(l.type==='buy'||l.type==='wish'||l.type==='loop')?`<div class="seg mini"><button data-act="lqart" data-v="0" class="${S.versions?'':'on'}">1 art</button><button data-act="lqart" data-v="1" class="${S.versions?'on':''}">All arts</button></div>`:''}<label class="dd lqsort mini"><b id="lqsortl">${LQSORTS[LQSORT][1]}</b><i>▾</i><select data-lqsort="1" aria-label="Sort by">${Object.values(LQSORTS).map(x=>`<option value="${x[0]}" ${x[0]===LQSORT?'selected':''}>${x[1]}</option>`).join('')}</select></label><button class="lqdir mini" id="lqdir" data-act="lqdir" aria-label="${lqDirLabel()}" title="${lqDirLabel()}">${lqDirArrow()}</button></div>${l&&(l.type==='buy'||l.type==='wish')&&!PRICES?`<button class="link" data-act="tcgloadq" data-l="${lid}" style="margin-top:8px">Show TCGplayer prices</button>`:''}<div class="hint" id="lqsummary" style="margin:8px 2px"></div><div class="hint" id="lqc" style="margin:8px 2px"></div><div id="lqr"></div>`;
    lqPaint(lid)
  }else if(t==='full'){FSV==='res'?fsResults(lid):FSV==='adv'?fsAdvanced(lid):fsBuilder(lid)}
  else if(l&&l.type==='buy'){B.innerHTML=BF.stage==='pick'?bfPickHTML(lid):BF.stage==='ov'?bfOvHTML(lid):bfDecksHTML(lid)}
}
function fsBuilder(lid){FSV='build';const B=$('#lqbody');if(!B)return;B.innerHTML=`<div class="c"><button class="link" data-act="fsadv">Advanced search ›</button></div><div id="sbody">${searchBody()}</div><button class="btn mt" id="showbtn" data-act="fsshow" data-l="${lid||''}">Show ${runSearch(S).length.toLocaleString()} cards</button>`}
function fsAdvanced(lid){FSV='adv';const B=$('#lqbody');if(!B)return;B.innerHTML=`<button class="link" data-act="fsedit" data-l="${lid||''}">‹ Full search</button><div id="advbody">${advBody()}</div><button class="btn mt" id="showbtn" data-act="fsshow" data-l="${lid||''}">Show ${runSearch(S).length.toLocaleString()} cards</button>`}
function fsResults(lid){FSV='res';const B=$('#lqbody');if(!B)return;const r=resultsInner();
  B.innerHTML=`<div class="fshead"><button class="back" data-act="fsedit" data-l="${lid||''}" aria-label="Back to search">‹</button><button class="link" data-act="fsedit" data-l="${lid||''}">Edit search</button><button class="link" data-act="fsadv">Advanced ›</button></div><div class="hint">${esc(readsAs(S))}</div><div class="seg mt"><button class="${VIEW==='grid'?'on':''}" data-act="view" data-v="grid">Cards</button><button class="${VIEW==='list'?'on':''}" data-act="view" data-v="list">List</button></div><div style="margin:8px 0">${resToggles()}${cardCategoryHTML()}</div><div id="fsres"><div id="tabs">${r.tabs}</div><div id="rows"></div><div class="more" id="more"></div></div>`;
  SHOWN=60;paintRows($('#fsres'))
}
function lqPaint(lid){
  const l=lid?listById(lid):null,inp=$('#lqs');if(!inp||!$('#lqr'))return;
  const results=runSearch(S).sort((a,b)=>LQDIR*LQSORTS[LQSORT][2](a,b));
  $('#lqsummary').textContent=readsAs(S);
  $('#lqc').textContent=results.length.toLocaleString()+' matching cards'+(l?' · '+listCount(l)+' in '+l.name:'');
  const arts=!!(l&&S.versions&&['buy','wish','loop'].includes(l.type));
  $('#lqr').innerHTML=results.length?results.slice(0,LQSHOWN).map(c=>arts?lqArtsRow(l,c):lqOneRow(l,c)).join(''):'<div class="empty">No cards found. Try changing your search or filters.</div>';
  if(results.length>LQSHOWN)$('#lqr').insertAdjacentHTML('beforeend',`<button class="btn sec mt" data-act="lqmore">Show more (${(results.length-LQSHOWN).toLocaleString()} left)</button>`)
}
