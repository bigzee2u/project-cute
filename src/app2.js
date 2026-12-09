/* Screens: home, search, results, edit, advanced, popup */
const app=()=>$('#app');
/* Split skull & crossbones (same drawing as Bounty Board): left half and right half in the Leader's two colors. */
const JOLLY_BONES=(()=>{const C=20,E=14.5,k=[];
  for(const [sx,sy] of [[-1,-1],[1,1],[1,-1],[-1,1]]){const ex=C+sx*E,ey=C+sy*E,px=-sy/Math.SQRT2,py=sx/Math.SQRT2;
    for(const m of [-1,1])k.push(`<circle cx="${(ex+px*2.3*m).toFixed(2)}" cy="${(ey+py*2.3*m).toFixed(2)}" r="2.5"/>`)}
  return `<g stroke-width="3.8" stroke-linecap="round" fill="none" stroke="currentColor"><line x1="${C-E}" y1="${C-E}" x2="${C+E}" y2="${C+E}"/><line x1="${C+E}" y1="${C-E}" x2="${C-E}" y2="${C+E}"/></g><g fill="currentColor">${k.join('')}</g>`})();
const JOLLY_HEAD='<circle cx="20" cy="18.2" r="8.6"/><rect x="14.5" y="22.5" width="11" height="7.5" rx="2.6"/>';
const JOLLY_HEX={R:'#D92D20',Y:'#E8B400',G:'#2E9E5B',B:'#2F6FD6',P:'#8A4FC7',K:'#3A4047'};
const jollyCache=new Map();
function skull(cols,size=44){
  const a=JOLLY_HEX[cols[0]]||'#888',b=JOLLY_HEX[cols[1]||cols[0]]||'#888',key=a+b;
  if(!jollyCache.has(key)){
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><defs><clipPath id="l"><rect width="20" height="40"/></clipPath><clipPath id="r"><rect x="20" width="20" height="40"/></clipPath><mask id="mb"><rect width="40" height="40" fill="#fff"/><circle cx="20" cy="18.2" r="10.2" fill="#000"/><rect x="12.9" y="20.9" width="14.2" height="10.7" rx="4" fill="#000"/></mask><mask id="mh"><rect width="40" height="40" fill="#fff"/><ellipse cx="16.7" cy="18.6" rx="2.3" ry="2.6" fill="#000"/><ellipse cx="23.3" cy="18.6" rx="2.3" ry="2.6" fill="#000"/><path d="M20 21.6l-1.3 2.1h2.6z" fill="#000"/><path d="M17.7 26.4v3.1M20 26.4v3.1M22.3 26.4v3.1" stroke="#000" stroke-width="1.1" stroke-linecap="round"/></mask><g id="s"><g mask="url(#mb)">${JOLLY_BONES}</g><g mask="url(#mh)" fill="currentColor">${JOLLY_HEAD}</g></g></defs><g clip-path="url(#l)"><use href="#s" style="color:${a}"/></g><g clip-path="url(#r)"><use href="#s" style="color:${b}"/></g></svg>`;
    jollyCache.set(key,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))}
  return `<img class="jolly" alt="" aria-hidden="true" width="${size}" height="${size}" src="${jollyCache.get(key)}">`}
function render(keep){
  if(typeof applyArts==='function')applyArts();
  if(typeof syncAllLinked==='function')syncAllLinked();
  const t=stack[stack.length-1];const old=$('.screen',app());const sc=keep&&old?old.scrollTop:0;
  const scr=document.createElement('div');scr.className='screen';
  const f=SCREENS[t.name];scr.innerHTML=(t.name==='home'?'':'<button class="homelink" data-act="gohome" aria-label="Home"><span>⌂</span> Skypiedia</button>')+f(t.p);
  if(old)old.remove();app().appendChild(scr);if(sc)scr.scrollTop=sc;
  const after=AFTER[t.name];if(after)after(scr,t.p);
  if(typeof syncHist==='function')syncHist()}
const SCREENS={},AFTER={};
/* ---------- Home ---------- */
SCREENS.home=()=>{
  const uname=()=>ST.name||(AUTH&&AUTH.user&&AUTH.user.email?AUTH.user.email.split('@')[0]:'');
  if(!AUTH){
    return `<div class="top"><h1>Skypiedia</h1><button class="x pill" data-act="account" aria-label="Log in">Log in</button></div>
  <div class="pad homebtns">
    <button class="big p" data-act="account"><span class="ic">👤</span><span><b>Log in or sign up</b><small>Free · saves and syncs your lists</small></span></button>
    <button class="big s" data-act="search"><span class="ic">🔍</span><span><b>Search cards</b><small>Browse the whole card library</small></span></button>
    <button class="link" data-act="new" style="align-self:center;padding:8px">Or start a list on this device only</button>
  </div>`}
  const nl=ST.lists.filter(l=>!l.archived);const nd=nl.filter(l=>l.type==='deck').length,nb=nl.filter(l=>l.type==='buy').length,nw=nl.filter(l=>l.type==='wish').length,nlp=nl.filter(l=>l.type==='loop').length;
  return `<div class="top"><h1>Hi, ${esc(uname())}</h1><button class="x pill" data-act="settings" aria-label="Settings">${esc(uname())}</button></div>
  <div class="pad homebtns">
    <button class="big p" data-act="search"><span class="ic">🔍</span><span><b>Search cards</b><small>Browse the whole card library</small></span></button>
    <div class="homepair"><button class="big s" data-act="new"><span><b>Create new</b><small>Deck, loop or list</small></span></button>
    <button class="big s" data-act="lists"><span><b>Your decks</b><small>${nd} deck${nd===1?'':'s'} · ${nlp} loop${nlp===1?'':'s'}</small></span></button></div>
  </div>`};
function listRow(l){
  const n=listCount(l);const T={deck:'Deck build',buy:'Buy list',wish:'Wish list',loop:'Loop'}[l.type];
  const sub=l.type==='deck'?`${n}/50 · ${l.leader?esc(BY[l.leader].name):''}`:`${n} cards`;
  if(l.type==='buy'){const LK=l.link&&listById(l.from),un=LK&&Object.values(l.cards).some(x=>x.unsure);return `<div class="lrow" data-act="open" data-id="${l.id}"><span class="mid"><b style="font-size:16px">${un?'<span class="unsdot" style="margin:0 4px 0 0">!</span>':''}${esc(l.name)}</b><span class="hint">${LK?'🔗 '+esc(LK.name)+' · ':''}${n} card${n===1?'':'s'} to buy</span></span><button class="mng" data-act="manage" data-id="${l.id}" aria-label="Manage ${esc(l.name)}">Manage</button></div>`}
  return `<div class="lrow" data-act="open" data-id="${l.id}"><span class="mid"><b style="font-size:16px">${esc(l.name)}</b><span class="hint">${sub}</span></span><span class="tag ${l.type}">${T}</span><button class="mng" data-act="manage" data-id="${l.id}" aria-label="Manage ${esc(l.name)}">Manage</button></div>`}
const listCount=l=>l.type==='buy'?Object.values(l.cards).reduce((a,x)=>a+x.need,0):Object.values(l.cards).reduce((a,x)=>a+x,0);

const AUTHED_OR_LOCAL=()=>true;
function addBanner(){
  if(!S.addTo&&!S.tagTo&&AUTHED_OR_LOCAL())return `<div class="addrow"><button class="btn line" data-act="mk" data-t="deck">＋ New build</button><button class="btn line" data-act="editbuild">Edit a build</button></div>`;
  if(!S.addTo)return'';const l=ST.lists.find(x=>x.id===S.addTo);if(!l)return'';
  const T={deck:'build',buy:'buy list',wish:'wish list',loop:'loop'}[l.type];
  return `<div class="mode" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 20px 0;padding:10px 12px;border-radius:12px;background:#EAF3FF;color:#0B3F8C">Adding to ${T}: <b>${esc(l.name)}</b><button class="link" data-act="changebuild" style="padding:0;margin-left:auto">Change</button></div>`}
/* ---------- Search ---------- */
function dotsHTML(){return `<div class="dots">`+Object.keys(HEX).map(k=>`<button class="dot ${S.colors.includes(k)?'on':''}" style="--c:${HEX[k]}" data-act="color" data-k="${k}" aria-label="${CNAME[k]}">${S.colors.includes(k)?'✓':''}</button>`).join('')+`</div>`}
function ddsHTML(){
  const cl=(S.cost[0]>0||S.cost[1]<10||(S.quickCosts||[]).length),pw=!!S.power,ct=S.counter!=='any';
  const cs=(S.quickCosts||[]).length?'Cost '+S.quickCosts.slice().sort((a,b)=>a-b).join(', '):cl?'Cost '+(S.cost[0]===S.cost[1]?S.cost[0]:S.cost[0]+'–'+S.cost[1]):'Cost';
  const ps=pw?'Power '+(S.power[0]/1000)+'k'+(S.power[0]===S.power[1]?'':'–'+S.power[1]/1000+'k'):'Power';
  const ks=ct?'Counter '+(S.counter||'none'):'Counter';
  return `<div class="dds"><button class="dd ${cl?'on':''}" data-act="panel" data-k="cost">${cs}<i>▾</i></button><button class="dd ${pw?'on':''}" data-act="panel" data-k="power">${ps}<i>▾</i></button>
  <label class="dd ${ct?'on':''}">${ks}<i>▾</i><select data-act="counter" aria-label="Counter"><option value="any">Any</option><option value="0" ${S.counter===0?'selected':''}>None</option><option value="1000" ${S.counter===1000?'selected':''}>1000</option><option value="2000" ${S.counter===2000?'selected':''}>2000</option></select></label></div>`}
function rangeSheet(k){
  const opts=k==='cost'?[...Array(11).keys()]:[...Array(14).keys()].map(i=>i*1000);
  const cur=k==='cost'?S.cost:(S.power||[0,13000]);
  const fmt=v=>k==='cost'?v:v/1000+'k';
  const sel=(id,v)=>`<select id="${id}" class="dd" style="flex:1;appearance:none">${opts.map(o=>`<option value="${o}" ${o===v?'selected':''}>${fmt(o)}</option>`).join('')}</select>`;
  sheet(k==='cost'?'Cost':'Power',`<div style="display:flex;gap:10px;align-items:center"><span class="hint">From</span>${sel('r0',cur[0])}<span class="hint">To</span>${sel('r1',cur[1])}</div>
  <p class="hint">Same number twice means exactly that.${k==='power'?' Events and Stages have no power, so they drop out.':''}</p>
  <div class="acts2 mt"><button class="btn sec" data-act="rangeclear" data-k="${k}">Clear</button><button class="btn" data-act="rangedone" data-k="${k}">Done</button></div>`,'rng')}
function logicChips(g,small=false){
  let group=0;
  return g.terms.map((t,i)=>{
    const op=i?opAt(g,i):'',pivot=op==='or';if(pivot)group++;
    const connector=i?(small?`<span class="word logic-connector ${pivot?'logic-or':''}" style="cursor:default">${op.toUpperCase()}</span>`:`<button class="word logic-connector ${pivot?'logic-or':''}" data-act="mode" data-i="${i}" aria-label="Change connector ${i} from ${op.toUpperCase()}">${op.toUpperCase()}</button>`):'';
    const hue=(215+group*137.508)%360;
    return connector+`<span class="term logic-term ${small?'sm':'tk'}" data-logic-group="${group+1}" style="--logic-hue:${hue.toFixed(2)}" title="Search group ${group+1}"><span>${esc(termLabel(t))}:</span><b>${esc(termVal(t))}</b>${small?'':`<button data-act="rm" data-i="${i}" aria-label="Remove ${esc(termVal(t))}">×</button>`}</span>`
  }).join('')
}
function termsBox(){
  const g=normalizeLogic(S);
  return `<div class="box"><div class="logic-summary"><b>Search for:</b> <span id="logicread">${esc(readsAs(previewSearch(S)))}</span></div><div class="inp tf"><span>🔍</span>${logicChips(g)}<input data-in="q" data-g="0" placeholder="${g.terms.length?'Add another term…':'Name, color, type, ability, card text…'}" autocomplete="off" autocapitalize="off" value="${esc(S.q||'')}"></div><div data-sug="0"></div><span class="hint">Matching colors belong to the same group (AND). OR starts a new group. Tap a connector to change just that one.</span></div>`
}
function sugHTML(q,gi){
  if(!q.trim())return '';
  const p=parseExpression(q);
  if(p.error)return `<div class="hint" style="margin-top:8px">${esc(p.error)}</div>`;
  if(p.leading&&!p.terms.length)return `<div class="sug"><button data-act="commitq">Use ${p.leading.toUpperCase()} for the next term</button></div>`;
  if(p.terms.length>1)return `<div class="sug"><button data-act="commitq"><b>Add expression</b><small>${esc(logicText({terms:p.terms,ops:p.ops}))}</small></button></div>`;
  const sg=suggest(p.leading?q.trim().replace(/^(and|or)\b\s*/i,''):q);
  return `<div class="sug">${p.terms.length?`<button data-act="commitq"><b>Search: ${esc(termVal(p.terms[0]))}</b><small>${esc(termLabel(p.terms[0]))} · Enter</small></button>`:''}${sg.map(g=>`<div class="h">${g.h.toUpperCase()}</div>`+g.items.map(it=>{const t={k:it.k,v:it.v};return `<button data-act="addterm" data-op="${p.leading||''}" data-g="0" data-k="${it.k}" data-v="${esc(it.v)}"><span>${termLabel(t)}:</span> <b>${esc(termVal(t))}</b>${it.k==='nameinc'?'<small>In the card’s name</small>':it.k==='text'?'<small>Anywhere in the card text</small>':''}</button>`}).join('')).join('')}</div>`
}

/* Recent full searches are stored locally, without list or account identifiers. */
const RECENT_KEY='skypiedia.search.recent.v1';
function readRecentSearches(){try{const v=JSON.parse(localStorage.getItem(RECENT_KEY)||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x.id==='string'&&x.query&&typeof x.label==='string').slice(0,12):[]}catch(e){return []}}
function writeRecentSearches(items){try{localStorage.setItem(RECENT_KEY,JSON.stringify(items.slice(0,12)))}catch(e){}}
function searchSnapshot(s){
  const q={};for(const k of ['colors','cost','power','counter','legal','versions','nameQ','quick','quickCosts','groups','x'])q[k]=s[k];
  q.groups=[logicGroup(s.groups)];return JSON.parse(JSON.stringify(q))
}
function rememberSearch(s){
  const q=searchSnapshot(s),g=q.groups[0],base=newS();
  const contextColors=lockCols(s.addTo,s.tagTo),contextLegal=!(s.addTo&&['buy','wish'].includes((listById(s.addTo)||{}).type));
  if(!g.terms.length&&!q.quick&&!q.nameQ&&!q.quickCosts.length&&JSON.stringify(q.colors)===JSON.stringify(contextColors)&&q.legal===contextLegal&&JSON.stringify(q.cost)===JSON.stringify(base.cost)&&!q.power&&q.counter===base.counter&&q.versions===base.versions&&JSON.stringify(q.x)===JSON.stringify(base.x))return;
  const label=readsAs({...s,q:''}),key=JSON.stringify(q),all=readRecentSearches();
  const same=all.find(x=>JSON.stringify(x.query)===key);
  const item={id:same?same.id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9),label,query:q};
  writeRecentSearches([item,...all.filter(x=>JSON.stringify(x.query)!==key)])
}
function recentSearchHTML(){
  const all=readRecentSearches();
  return `<div class="recent-searches" id="recent-searches"><div class="recent-heading">Recent searches</div>${all.length?all.map(x=>`<div class="recent-row"><button class="recent-open" data-act="recentopen" data-id="${esc(x.id)}" title="${esc(x.label)}">${esc(x.label)}</button><button class="recent-remove" data-act="recentremove" data-id="${esc(x.id)}" aria-label="Delete recent search">×</button></div>`).join(''):'<div class="hint">Your recent searches will appear here.</div>'}</div>`
}
function restoreRecentSearch(id){
  const x=readRecentSearches().find(x=>x.id===id);if(!x)return false;
  const target={addTo:S.addTo,tagTo:S.tagTo};
  setSearch({...x.query,...target,q:'',nextOp:'and',tab:'all'});return true
}

function cardCategoryHTML(){
  const selected=S.x.ctypes;
  const choices=[['all','All'],['Character','Characters'],['Event','Events'],['Stage','Stages'],['Leader','Leaders']];
  return `<div class="category-filters" role="group" aria-label="Card categories">${choices.map(([v,label])=>{const on=v==='all'?selected.length===0:selected.includes(v);return `<button type="button" class="category-filter ${on?'on':''}" data-act="categoryfilter" data-v="${v}" aria-pressed="${on}">${label}</button>`}).join('')}</div>`
}
function toggleCardCategory(s,v){
  if(v==='all')s.x.ctypes=[];
  else if(CTYPES.includes(v)){const i=s.x.ctypes.indexOf(v);if(i<0)s.x.ctypes.push(v);else s.x.ctypes.splice(i,1)}
  s.tab='all';
}
function searchBody(){
  const n=runSearch(previewSearch(S)).length;
  return `${dotsHTML()}${cardCategoryHTML()}<div class="mt">${ddsHTML()}</div><div class="seg mt"><button class="${S.legal?'':'on'}" data-act="legal" data-v="0">All cards</button><button class="${S.legal?'on':''}" data-act="legal" data-v="1">Legal cards</button></div>
  ${S.quick?`<div class="terms mt"><span class="term"><span>Quick search:</span><b>${esc(S.quick)}</b><button data-act="qclear" aria-label="Clear quick search">×</button></span></div>`:''}
  ${termsBox()}${recentSearchHTML()}
  <div class="hint mt" id="count">${n.toLocaleString()} cards match</div>`}
SCREENS.search=()=>`<div class="top"><button class="back" data-act="back">‹</button><h1>Search${S.addTo?' · adding':''}</h1><button class="link" data-act="adv">Advanced search ›</button></div>
  ${addBanner()}<div class="pad mt"><div class="seg"><button data-act="openquick">Quick search</button><button class="on">Full search</button></div></div>
  <div class="pad" id="sbody" style="margin-top:14px">${searchBody()}</div><div class="grow"></div>
  <div class="foot"><button class="btn" data-act="show" id="showbtn">Show ${runSearch(S).length.toLocaleString()} cards</button></div>`;
/* ---------- Results ---------- */
function tabsFor(){
  const g=logicGroup(S.groups);
  if(g.terms.length===2&&opAt(g,1)==='or')return g.terms;return null}
function filterTab(list){
  const tt=tabsFor();if(!tt||S.tab==='all')return list;
  if(S.tab==='both')return list.filter(c=>tt.every(t=>termTest(t,c)));
  return list.filter(c=>termTest(tt[+S.tab],c))}
function whyTags(c){
  const g=S.groups.filter(g=>g.terms.length);if(!g.length||(g.length===1&&g[0].terms.length<2))return'';
  return g.flatMap(x=>x.terms).filter(t=>termTest(t,c)).map(t=>termLabel(t)+': '+termVal(t)).join(' · ')}
function rowHTML(x){
  const c=x.c,cs=c.col.split('')[0];
  const _L=S.addTo&&ST.lists.find(l=>l.id===S.addTo);const inList=_L?_L.cards[(_L.type==='buy'||_L.type==='wish')&&x.v?x.v:c.id]:0;
  let nn=typeof inList==='object'?inList.need:inList;
  if(S.addTo&&(ST.lists.find(l=>l.id===S.addTo)||{}).type==='loop')nn=inList?'✓':0;
  if(S.tagTo)nn=(ST.tags[S.tagTo]||[]).includes(c.id)?'✓':0;
  const w=whyTags(c);
  return `<div class="row"><span class="bar" style="background:${HEX[cs]||'#999'}"></span><img referrerpolicy="no-referrer" class="thumb" loading="lazy" src="${img(x.v)}" alt="" onerror="this.style.visibility='hidden'"><div class="mid" data-act="card" data-id="${c.id}" data-v="${x.v}"><span class="nm">${esc(c.name)}</span><span class="sub">${c.id} · ${c.cat}${c.cost!=null?' · cost '+c.cost:''}${c.power?' · '+c.power:''}${x.vl?' · '+esc(x.vl):''}</span>${w?`<span class="sub" style="color:var(--accent2)">${esc(w)}</span>`:''}</div>
  <button class="plus ${nn?'n':''}" data-act="plus" data-id="${c.id}" data-v="${x.v}" aria-label="Add">${nn||'+'}</button></div>`}

let VIEW='list';
const bandBg=c=>{const k=c.col.split('');return k.length>1?`linear-gradient(110deg,${HEX[k[0]]} 0 50%,${HEX[k[1]]} 50% 100%)`:(HEX[k[0]]||'#999')};
function tileHTML2(x){
  const c=x.c;
  const _L=S.addTo&&ST.lists.find(l=>l.id===S.addTo);const inList=_L?_L.cards[(_L.type==='buy'||_L.type==='wish')&&x.v?x.v:c.id]:0;
  let nn=typeof inList==='object'?inList.need:inList;
  if(S.tagTo)nn=(ST.tags[S.tagTo]||[]).includes(c.id)?'✓':0;
  if(S.addTo&&(ST.lists.find(l=>l.id===S.addTo)||{}).type==='loop')nn=inList?'✓':0;
  const w=whyTags(c);
  return `<div class="ct" data-act="card" data-id="${c.id}" data-v="${x.v}" role="button" aria-label="${esc(c.name)}, ${c.id}">
    <div class="face"><div class="band" style="background:${bandBg(c)}"><span>${c.cost!=null?c.cost:'–'}</span><span>${c.power||''}</span></div>
    <div class="fb"><b>${esc(c.name)}</b><small>${esc(c.types.join(' / '))}</small><p>${esc((c.text||'').replace(/\s*\([^)]*\)/g,''))}</p></div><div class="fid">${c.id}</div></div>
    <img referrerpolicy="no-referrer" loading="lazy" alt="" src="${img(x.v)}" onerror="this.remove()">
    ${x.vl&&x.vl.split(' · ')[0]==='Leader'?`<span class="vtag">Leader</span>`:''}
    <button class="cplus ${nn?'n':''}" data-act="plus" data-id="${c.id}" data-v="${x.v}" aria-label="Add">${nn||'+'}</button>
    ${w?`<span class="why">${esc(w)}</span>`:''}</div>`}

function hiddenInfo(){
  const rel={...S,colors:[],legal:false,cost:[0,10],power:null,counter:'any',addTo:null};
  const all=runSearch(rel);const vis=new Set(runSearch(S).map(c=>c.id));
  const n={leader:0,color:0,legal:0,numbers:0};
  const deckAdd=S.addTo&&(ST.lists.find(l=>l.id===S.addTo)||{}).type==='deck';
  for(const c of all){if(vis.has(c.id))continue;
    if(deckAdd&&c.cat==='Leader')n.leader++;
    else if(S.colors.length&&!c.col.split('').some(x=>S.colors.includes(x)))n.color++;
    else if(S.legal&&!legal(c))n.legal++;
    else n.numbers++}
  const tot=n.leader+n.color+n.legal+n.numbers;if(!tot)return'';
  const row=(n,txt,act)=>n?`<div style="display:flex;align-items:center;gap:10px;justify-content:space-between;padding:6px 0"><span>${n} ${txt}</span>${act?`<button class="btn sec small" data-act="${act}" style="height:34px;padding:0 14px;font-size:14px;width:auto">Include</button>`:''}</div>`:'';
  return `<div class="pad" style="margin-top:14px"><div class="warn" style="margin:0"><b>${tot} more matching card${tot>1?'s are':' is'} hidden by your filters</b>
  ${row(n.color,'in other colors','unhidec')}${row(n.legal,'not legal in Standard','unhidel')}${row(n.numbers,'outside your cost, power or counter','unhiden')}${row(n.leader,`Leader${n.leader>1?'s':''} (can’t go in a deck)`,'')}</div></div>`}
let SHOWN=60,CUR=[];
function resToggles(){return `<div class="seg2row"><div class="seg"><button class="${S.versions?'on':''}" data-act="vers" data-v="1">All versions</button><button class="${S.versions?'':'on'}" data-act="vers" data-v="0">One per card</button></div><div class="seg"><button class="${S.legal?'on':''}" data-act="legal" data-v="1">Legal only</button><button class="${S.legal?'':'on'}" data-act="legal" data-v="0">All cards</button></div></div>`}
function resultsInner(){
  const base=runSearch(S);const tt=tabsFor();
  const list=filterTab(base);CUR=expand(list,S);
  const tabs=tt?`<div class="tabs">${[['all','All',base.length],['0',termVal(tt[0]).replace(/[“”]/g,''),base.filter(c=>termTest(tt[0],c)).length],['1',termVal(tt[1]).replace(/[“”]/g,''),base.filter(c=>termTest(tt[1],c)).length],['both','Both',base.filter(c=>tt.every(t=>termTest(t,c))).length]].map(a=>`<button class="tab ${S.tab===a[0]?'on':a[0]==='both'?'new':''}" data-act="tab" data-v="${a[0]}">${esc(a[1])}<small>${a[2]}</small></button>`).join('')}</div>`:'';
  return {tabs,count:CUR.length}}
SCREENS.results=()=>{
  const r=resultsInner();
  const sum=logicChips(logicGroup(S.groups),true);
  const VL=(()=>{const L=S.addTo&&listById(S.addTo);if(!L||L.archived)return '';const n=Object.values(L.cards||{}).reduce((a,b)=>a+(typeof b==='number'?b:(b&&b.need)||0),0);const w={deck:'deck',loop:'loop',buy:'buy list',wish:'wish list'}[L.type]||'list';return `<button class="btn small vlbtn" data-act="viewlist" data-id="${L.id}">← View ${w}${L.type==='deck'?` <span>${n}/50</span>`:''}</button>`})();
  const EB=`<button class="btn line small" data-act="edit">Edit search ▾</button>`;
  return `<div class="top"><button class="back" data-act="back">‹</button><h1>Results</h1>${VL||EB}</div>${VL?`<div class="pad" style="display:flex;justify-content:flex-end;margin-top:8px">${EB}</div>`:''}
  <div class="pad mt"><div class="seg"><button data-act="openquick">Quick search</button><button class="on">Full search</button></div></div><div class="pad" style="text-align:right;margin-top:4px"><button class="link" data-act="adv">Advanced search ›</button></div>
  <div class="pad" style="margin-top:10px;display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:14px;color:#424245"><span>${esc(readsAs({...S,groups:[]}))}${sum?' ·':''}</span>${sum}</div>
  ${S.tagTo?`<div class="mode">Tagging to <b>${esc(BY[S.tagTo].name)}</b> — tap + to tag or untag.</div>`:''}${S.addTo?`<div class="mode">Adding to <b>${esc((ST.lists.find(l=>l.id===S.addTo)||{}).name||'')}</b> — tap + to add a copy.</div>`:''}
  <div class="pad" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px"><label class="dd" style="flex:1;max-width:210px;position:relative;margin:0;height:40px"><span style="font-size:13px;color:var(--muted)">Sort:</span> ${esc((SORTS.find(x=>x[0]===((ST.sort)||'cost'))||SORTS[0])[1])}<i>▾</i><select data-sort="1">${SORTS.map(x=>`<option value="${x[0]}" ${x[0]===((ST.sort)||'cost')?'selected':''}>${x[1]}</option>`).join('')}</select></label><div class="seg" style="width:150px"><button class="${VIEW==='grid'?'on':''}" data-act="view" data-v="grid">Cards</button><button class="${VIEW==='list'?'on':''}" data-act="view" data-v="list">List</button></div></div>
  <div class="pad" style="margin-top:8px">${resToggles()}${cardCategoryHTML()}</div>
  <div id="tabs">${r.tabs}</div>
  <div class="pad" id="rows"></div><div class="more" id="more"></div><div id="hid">${hiddenInfo()}</div>`};
function paintRows(scr,keep){
  const rows=$('#rows',scr);if(!rows)return;
  const box=CUR.slice(0,SHOWN);
  rows.innerHTML=box.length?(VIEW==='grid'?`<div class="cgrid">${box.map(tileHTML2).join('')}</div>`:box.map(rowHTML).join('')):`<div class="empty">No cards match.<br>${logicGroup(S.groups).ops.includes('and')?'Try switching “and” to “or”.':'Try removing a filter.'}${S.legal?'<br>Legal cards only is on — try All cards.':''}</div>`;
  $('#more',scr).innerHTML=CUR.length>SHOWN?`<button class="btn sec" data-act="more">Show more (${(CUR.length-SHOWN).toLocaleString()} left)</button>`:`<div class="hint c">${CUR.length.toLocaleString()} ${S.versions?'versions':'cards'}</div>`}
AFTER.results=scr=>{SHOWN=60;paintRows(scr)};
/* ---------- Edit sheet ---------- */
function editSheet(){
  sheet('Edit search',`<div id="ebody">${searchBody().replace(/<div class="hint mt" id="count">.*?<\/div>/,'')}</div>
  <div class="c mt"><button class="link" data-act="adv">Advanced search ›</button></div>
  <div class="acts2 mt"><button class="btn sec" data-act="reset">Reset</button><button class="btn" data-act="editdone">Update results</button></div>`,'edit')}
/* ---------- Advanced ---------- */
const ADV={q:'',nq:'',w:'any',m:'phrase',typed:''};
const AWH=[['any','Anywhere'],['eff','Effect text'],['trg','Trigger text'],['name','Name'],['type','Type line']];
const AMT=[['phrase','Exact phrase'],['all','All the words'],['anyw','Any of the words']];
const tkey=t=>[t.k,t.v,t.w||'',t.m||''].join('|');
const kwScope=()=>['eff','trg'].includes(ADV.w)?ADV.w:'any';
const kwTerm=v=>{const w=kwScope();return w==='any'?{k:'has',v}:{k:'mention',v,w}};
const fxTerm=v=>{const w=kwScope();return w==='any'?{k:'fx',v}:{k:'fx',v,w}};
const inList=(arr,t)=>arr.some(x=>tkey(x)===tkey(t));
function toggleIn(arr,t){const i=arr.findIndex(x=>tkey(x)===tkey(t));i<0?arr.push(t):arr.splice(i,1)}
const ropt=(op,a,b,mx)=>op==='ge'?[a,mx]:op==='le'?[0,a]:op==='eq'?[a,a]:[Math.min(a,b),Math.max(a,b)];
function numState(k){
  const mx=k==='cost'?10:13000,r=k==='cost'?(S.cost[0]===0&&S.cost[1]>=10?null:S.cost):S.power;
  if(!r)return{op:'any'};
  const o=S.x.ops[k];if(o){const q=ropt(o.op,o.a,o.b,mx);if(q[0]===r[0]&&q[1]===r[1])return o}
  if(r[0]===r[1])return{op:'eq',a:r[0]};if(r[1]>=mx)return{op:'ge',a:r[0]};if(r[0]===0)return{op:'le',a:r[1]};return{op:'bt',a:r[0],b:r[1]}}
function setNum(k,op,a,b){
  if(k==='cost')S.quickCosts=[];
  const mx=k==='cost'?10:13000;
  if(op==='any'){if(k==='cost')S.cost=[0,10];else S.power=null;delete S.x.ops[k];return}
  const q=ropt(op,a,b,mx);S.x.ops[k]={op,a,b};if(k==='cost')S.cost=q;else S.power=q}
const OPN=[['any','Any'],['ge','At least'],['le','At most'],['eq','Exactly'],['bt','Between']];
function numRow(k){
  const st=numState(k),opts=k==='cost'?[...Array(11).keys()]:[...Array(14).keys()].map(i=>i*1000);
  const sel=(w,v)=>`<select class="av-sel" data-av="n${w}" data-k="${k}" aria-label="${k} value">${opts.map(o=>`<option value="${o}" ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
  return `<div class="av-num"><b>${k==='cost'?'Cost':'Power'}</b><select class="av-sel" data-av="nop" data-k="${k}" aria-label="${k} comparison">${OPN.map(o=>`<option value="${o[0]}" ${o[0]===st.op?'selected':''}>${o[1]}</option>`).join('')}</select>${st.op!=='any'?sel('a',st.a??0):''}${st.op==='bt'?'<span class="hint">and</span>'+sel('b',st.b??opts[opts.length-1]):''}</div>`}
const pill=(on,attrs,txt,cls)=>`<button class="av-p ${cls||''} ${on?'on':''}" ${attrs}>${esc(txt)}</button>`;
const termChip=(t,rm)=>`<span class="term"><span>${esc(termLabel(t))}:</span><b>${esc(termVal(t))}</b>${rm?`<button ${rm} aria-label="Remove">×</button>`:''}</span>`;
function advWords(){
  const g=S.groups.filter(g=>g.terms.length);
  const chips=logicChips(normalizeLogic(S));
  return `<div class="av-sec"><h3 class="av-h">Words on the card</h3><p class="av-sub">Pick <b>where</b> to look — so “K.O.” in the <i>Trigger</i> isn’t mixed up with “K.O.” in the main effect.</p>
  <div class="av-lab">Look in</div><div class="av-row">${AWH.map(a=>pill(ADV.w===a[0],`data-act="avw" data-v="${a[0]}"`,a[1])).join('')}</div>
  <div class="av-lab">Match</div><div class="av-row">${AMT.map(a=>pill(ADV.m===a[0],`data-act="avm" data-v="${a[0]}"`,a[1])).join('')}</div>
  <div class="av-add mt"><label class="inp"><input id="avq" placeholder="e.g. K.O.   ·   draw 1 card   ·   Straw Hat" value="${esc(ADV.q)}" autocomplete="off" autocapitalize="off"></label><button class="btn" data-act="avadd" style="width:auto;padding:0 18px">Add</button></div>
  <div class="av-live" id="avlive">${advLive()}</div>
  ${chips?`<div class="terms mt">${chips}</div>${S.groups[0].terms.length>1?'<span class="hint">Tap a connector to change just that AND / OR.</span>':''}`:''}</div>`}
function advLive(){
  const v=ADV.q.trim();if(!v)return'';
  const t={k:'text',v,w:ADV.w,m:ADV.m};
  const n=runSearch({...S,groups:[{terms:[t],mode:'and'}]}).length;
  return `“${esc(v)}” in ${esc(WL[ADV.w].toLowerCase())}: <b>${n.toLocaleString()} card${n===1?'':'s'}</b>`}
function advBody(){
  const x=S.x,kwHas=HAS.filter(h=>h!=='Trigger'),sc=kwScope();
  const scTxt=sc==='eff'?'Effect text only':sc==='trg'?'Trigger text only':'Anywhere on the card';
  const grp=S.groups[0].terms;
  const colsOn=S.colors.length>1;
  return `<div class="reads" style="margin-top:0"><small>Reads as</small><b>${esc(readsAs(S)||'Everything')}</b></div>
  ${advWords()}
  <div class="av-sec"><h3 class="av-h">Keywords &amp; timing</h3><p class="av-sub">Tap to require. Looking in: <b>${scTxt}</b> (change “Look in” above — Effect or Trigger).</p>
  <div class="av-row">${kwHas.map(h=>pill(inList(grp,kwTerm(h)),`data-act="avkw" data-v="${esc(h)}"`,h)).join('')}</div></div>
  <div class="av-sec"><h3 class="av-h">What the card does</h3><p class="av-sub">Reads the effect for you. Looking in: <b>${scTxt}</b>.</p>
  <div class="av-row">${FX.map(f=>pill(inList(grp,fxTerm(f[0])),`data-act="avfx" data-v="${f[0]}"`,f[1])).join('')}</div></div>
  <div class="av-sec"><h3 class="av-h">Numbers</h3><p class="av-sub">Leaders’ cost is their Life.</p>${numRow('cost')}${numRow('power')}
  <div class="av-num"><b>Counter</b><select class="av-sel" data-act="counter" aria-label="Counter"><option value="any">Any</option><option value="0" ${S.counter===0?'selected':''}>None</option><option value="1000" ${S.counter===1000?'selected':''}>1000</option><option value="2000" ${S.counter===2000?'selected':''}>2000</option></select></div></div>
  <div class="av-sec"><h3 class="av-h">Colors</h3>${dotsHTML()}
  <div class="av-lab">Card has${colsOn?'':' (pick two or more colors to use this)'}</div>
  <div class="av-row">${[['any','Any of them'],['all','All of them'],['only','Only those']].map(a=>pill(x.cmode===a[0],`data-act="avs" data-k="cmode" data-v="${a[0]}"`,a[1])).join('')}</div>
  <div class="av-lab">Colors on the card</div><div class="av-row">${[['any','Any'],['mono','One color'],['multi','Two colors']].map(a=>pill(x.dual===a[0],`data-act="avs" data-k="dual" data-v="${a[0]}"`,a[1])).join('')}</div></div>
  <div class="av-sec"><h3 class="av-h">Card details</h3>
  <div class="av-lab">Card type</div><div class="av-row">${CTYPES.map(v=>pill(x.ctypes.includes(v),`data-act="avt" data-k="ctypes" data-v="${v}"`,v)).join('')}</div>
  <div class="av-lab">Attribute</div><div class="av-row">${ATTRS.map(v=>pill(x.attrs.includes(v),`data-act="avt" data-k="attrs" data-v="${esc(v)}"`,v)).join('')}</div>
  <div class="av-lab">[Trigger]</div><div class="av-row">${[['any','Either'],['yes','Has a Trigger'],['no','No Trigger']].map(a=>pill(x.trig===a[0],`data-act="avs" data-k="trig" data-v="${a[0]}"`,a[1])).join('')}</div></div>
  <div class="av-sec"><h3 class="av-h">Printings</h3><p class="av-sub">Narrows which <b>versions</b> show — handy for finding a card’s alt art or its original print.</p>
  <div class="av-lab">Rarity</div><div class="av-row">${RARS.map(r=>pill(x.rars.includes(r[0]),`data-act="avt" data-k="rars" data-v="${r[0]}"`,r[1]+' · '+r[0].replace(/([a-z])([A-Z])/g,'$1 $2'))).join('')}</div>
  <details class="av-det"><summary>Set${x.sets.length?' · '+x.sets.length+' picked':''}</summary><div class="av-row" style="margin-top:8px">${SETS.map(v=>pill(x.sets.includes(v),`data-act="avt" data-k="sets" data-v="${esc(v)}"`,v.replace('Promotion card','Promo').replace('Other Product Card','Other'))).join('')}</div></details></div>
  <div class="av-sec"><h3 class="av-h">Leave out</h3><p class="av-sub">Cards that match any of these are dropped. Uses the same “Look in” and “Match” as above.</p>
  <div class="av-add"><label class="inp"><input id="avnq" placeholder="Word or phrase to leave out" value="${esc(ADV.nq)}" autocomplete="off" autocapitalize="off"></label><button class="btn sec" data-act="avnot" style="width:auto;padding:0 18px">Leave out</button></div>
  <div class="av-lab">Or leave out a keyword</div><div class="av-row">${kwHas.map(h=>pill(inList(x.not,kwTerm(h)),`data-act="avnkw" data-v="${esc(h)}"`,h,'neg')).join('')}</div>
  ${x.not.length?`<div class="terms mt">${x.not.map((t,i)=>termChip(t,`data-act="avnrm" data-i="${i}"`)).join('')}</div>`:''}</div>
  <div class="av-sec"><h3 class="av-h">Legality &amp; versions</h3><div class="seg"><button class="${S.legal?'':'on'}" data-act="legal" data-v="0">All cards</button><button class="${S.legal?'on':''}" data-act="legal" data-v="1">Legal cards</button></div>
  <div class="seg mt"><button class="${S.versions?'on':''}" data-act="vers" data-v="1">All versions</button><button class="${S.versions?'':'on'}" data-act="vers" data-v="0">One per card</button></div></div>
  <details class="av-det av-sec"><summary>Type it instead</summary><p class="av-sub" style="margin-top:8px">Shortcuts: <b>type:</b>rev army · <b>has:</b>banish · <b>effect:</b>"K.O." · <b>trigger:</b>"draw" · <b>name:</b>nami · <b>does:</b>draw · <b>power:</b>&gt;=5000 · <b>cost:</b>1-3 · <b>counter:</b>2000 · <b>set:</b>op-05 · <b>rarity:</b>sr · <b>-has:</b>blocker (leave out) · <b>color:</b>yellow · colors by name</p>
  <div class="av-add"><label class="inp"><input id="avtyped" placeholder='effect:"on k.o." -has:blocker power:>=5000' value="${esc(ADV.typed)}" autocomplete="off" autocapitalize="off"></label><button class="btn sec" data-act="avtype" style="width:auto;padding:0 18px">Apply</button></div></details>
  <div class="c mt"><button class="link" data-act="avclear">Clear everything</button></div>`}
function range(v){
  let m;v=v.replace(/k$/i,'000');
  if(m=v.match(/^>=?(\d+)$/))return[+m[1],99999];if(m=v.match(/^<=?(\d+)$/))return[0,+m[1]];
  if(m=v.match(/^(\d+)-(\d+)$/))return[+m[1],+m[2]];if(m=v.match(/^(\d+)$/))return[+m[1],+m[1]];return null}
/* typed shortcuts -> the same state the buttons edit */
function applyTyped(txt){
  const toks=[...txt.matchAll(/(-?)(\w+):("([^"]*)"|[^\s]+)|(-?)"([^"]+)"|(\b(?:and|or)\b)|(\S+)/gi)];
  const bad=[];let pending='and';
  const put=(t,neg)=>{if(neg){if(!inList(S.x.not,t))S.x.not.push(t)}else if(!inList(normalizeLogic(S).terms,t))appendLogic(S,t,pending);pending='and'};
  for(const m of toks){
    if(m[7]){pending=m[7].toLowerCase();continue}
    if(m[2]){
      const key=m[2].toLowerCase(),val=(m[4]??m[3]).trim(),neg=m[1]==='-',nv=norm(val);
      const find=list=>list.find(x=>norm(x)===nv)||list.find(x=>norm(x).startsWith(nv));
      let t=null;
      if(key==='type'){const v=find(TYPES);t=v&&{k:'type',v}}
      else if(key==='color'||key==='colour'){const k=colorCode(val);t=k&&{k:'color',v:CNAME[k]}}
       else if(key==='has'){const v=find(HAS);t=v&&{k:'has',v}}
      else if(key==='attr'||key==='attribute'){const v=find(ATTRS);t=v&&{k:'attr',v}}
      else if(key==='card'||key==='kind'){const v=find(CTYPES);t=v&&{k:'ctype',v}}
      else if(key==='text'||key==='effect'||key==='trigger'||key==='name')t={k:'text',v:val,w:{text:'any',effect:'eff',trigger:'trg',name:'name'}[key],m:'phrase'};
      else if(key==='mention'){const v=find(HAS);t=v&&{k:'mention',v}}
      else if(key==='does'){const f=FX.find(f=>f[0]===val.toLowerCase())||FX.find(f=>norm(f[1]).includes(nv));t=f&&{k:'fx',v:f[0]}}
      else if(key==='set'){const v=SETS.find(x=>norm(x)===nv)||SETS.find(x=>norm(x).includes(nv));if(v){if(!S.x.sets.includes(v))S.x.sets.push(v);continue}}
      else if(key==='rarity'){const r=RARS.find(a=>a[1].toLowerCase()===val.toLowerCase())||RARS.find(a=>norm(a[0]).startsWith(nv));if(r){if(!S.x.rars.includes(r[0]))S.x.rars.push(r[0]);continue}}
      else if(key==='power'||key==='cost'){const r=range(val);if(r){if(key==='cost'){S.cost=[r[0],Math.min(10,r[1])];S.x.ops.cost=null}else{S.power=[r[0],Math.min(13000,r[1])];S.x.ops.power=null}continue}}
      else if(key==='counter'){const r=range(val);if(r&&r[0]===r[1]&&[0,1000,2000].includes(r[0])){S.counter=r[0];continue}}
      if(t)put(t,neg);else bad.push(m[0])}
    else if(m[6])put({k:'text',v:m[6],w:'any',m:'phrase'});
    else if(m[8]){const w=m[8];const col=Object.entries(CNAME).find(([k,n])=>n.toLowerCase()===w.toLowerCase());if(col){put({k:'color',v:col[1]})}else put({k:'nameinc',v:w.replace(/^-/,'')},w.startsWith('-'))}}
  return bad}
SCREENS.adv=()=>`<div class="top"><button class="back" data-act="back">‹</button><h1>Advanced</h1><button class="link" data-act="simple">Simple ›</button></div>
  <div class="pad" id="advbody" style="margin-top:12px">${advBody()}</div>
  <div class="grow"></div><div class="foot"><button class="btn" data-act="advshow" id="showbtn">Show ${runSearch(S).length.toLocaleString()} cards</button></div>`;
function advPaint(){const ab=$('#advbody',$('#lqbody')||document);if(!ab)return;const ae=document.activeElement;const id=ae&&ae.id;ab.innerHTML=advBody();if(id&&/^av(q|nq|typed)$/.test(id)){const e=$('#'+id);if(e){e.focus();try{e.setSelectionRange(e.value.length,e.value.length)}catch(x){}}}}
