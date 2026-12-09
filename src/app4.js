/* Events + init */
function updateCount(){const p=previewSearch(S),n=runSearch(p).length,root=$('#lqbody')||document;const read=$('#logicread',root);if(read)read.textContent=readsAs(p);const c=$('#count',root);if(c)c.textContent=n.toLocaleString()+' cards match';const b=$('#showbtn',root);if(b)b.textContent='Show '+n.toLocaleString()+' cards'}
function hvSum(){return;const e=document.getElementById('hvsum');if(!e||!HD)return;const dk=listById(HD.deck);const k=deckRows(dk).reduce((a,[cid,n])=>a+Math.max(0,n-(HD.v[cid]||0)),0);e.innerHTML=k?`You’ll buy <b>${k}</b> card${k===1?'':'s'}`:'You have everything'}
function refreshSearch(focus){
  const root=$('#lqbody')||document;
  const sb=$('#sbody',root);if(sb)sb.innerHTML=searchBody();
  const eb=$('#ebody',root);if(eb)eb.innerHTML=searchBody().replace(/<div class="hint mt" id="count">.*?<\/div>/,'');
  updateCount();if($('#advbody',root))advPaint();
  if(focus){const i=root.querySelector(`input[data-in="q"][data-g="${S.gi||0}"]`);if(i)i.focus()}}
function repaintResults(){const scr=$('#fsres')||$('.screen',app());const r=resultsInner();$('#tabs',scr).innerHTML=r.tabs;SHOWN=60;paintRows(scr)}
const autoBuildName=L=>{const k=ST.lists.filter(x=>x.type==='deck'&&x.leader===L).length;return BY[L].name+' build'+(k?' '+(k+1):'')};
/* add this card to a brand-new build: name it, and pick which Leader (defaults to the one you're on) */
function newBuildSheet(cid){
  const c=BY[cid],tg=PTGT&&listById(PTGT),cur=(tg&&tg.leader)||S.tagTo||(CURCARD&&CURCARD.ctx&&CURCARD.ctx.leader)||'';
  const ls=CARDS.filter(x=>x.cat==='Leader'&&[...c.col].every(k=>x.col.includes(k))).sort((a,b)=>(a.id===cur?-1:b.id===cur?1:0)||a.name.localeCompare(b.name));
  if(!ls.length){toast('No Leader fits this card’s colors');return}
  const first=ls[0].id,nm=autoBuildName(first);
  sheet('New build',`<div class="hint">Adds this card to a new deck. Pick which Leader it’s for — these all match the card’s colors.</div>
  <label class="av-lab" for="nbn">Build name</label><label class="inp plain"><input id="nbn" value="${esc(nm)}" data-auto="${esc(nm)}" maxlength="40" autocomplete="off"></label>
  <label class="av-lab" for="nbl">Leader</label><select id="nbl" class="av-sel" style="width:100%">${ls.map(x=>`<option value="${x.id}">${esc(x.name)} — ${x.col.split('').map(k=>CNAME[k]).join('/')}${x.id===cur?' (current)':''}</option>`).join('')}</select>
  <button class="btn mt" data-act="nbcreate" data-id="${cid}">Create build &amp; add card</button>`,'newb')}
function nameSheet(title,ph,val,cb){window._nameCb=cb;sheet(title,`<label class="inp"><input id="nmi" placeholder="${esc(ph)}" value="${esc(val||'')}" autocomplete="off"></label><button class="btn mt" data-act="namesave">Save</button>`,'name');setTimeout(()=>{const i=$('#nmi');i&&i.focus()},50)}
function confirmSheet(msg,cb){window._cf=cb;sheet('Are you sure?',`<p style="font-size:16px;line-height:1.5">${esc(msg)}</p><div class="acts2"><button class="btn sec" data-act="closesheet">Cancel</button><button class="btn danger" data-act="confirmgo">Yes</button></div>`,'confirm')}
function openList(id){const l=listById(id);if(l.type==='loop'){go('loop',{id});return}if(l.type==='deck'){DTAB='cards';HAND=null;DCHK=false;go('deck',{id})}else go('simple',{id})}
function curId(){return stack[stack.length-1].p.id}
const lockCols=(addTo,tagTo)=>{const l=addTo&&listById(addTo);if(l&&l.type==='deck'&&BY[l.leader])return BY[l.leader].col.split('');if(tagTo&&BY[tagTo])return BY[tagTo].col.split('');return[]};
function setSearch(extra){S=Object.assign(newS(),extra||{});normalizeLogic(S)}
function commitQuery(){if(!S.q||!S.q.trim())return true;const p=parseExpression(S.q);if(p.error){toast(p.error);return false}if(!addExpression(S,p))return false;S.q='';return true}
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.col){const cb=customBase(),v=t.value,k=t.dataset.col;setTheme(ST.myTheme={...cb,id:'custom',...(k==='panel'?{panel:hexRgb(v)}:k==='textc'?{textc:v}:k==='mutedc'?{mutedc:v}:k==='scol'?{scol:v}:{accent:v})});return}
  if(t.dataset.th==='zoom'){const cb=customBase();const z=+t.value/100;setTheme(ST.myTheme={...cb,zoom:z,id:'custom'});const cl=document.querySelector('.crop .cl');if(cl)cl.style.setProperty('--zoom',z);return}
  if(t.dataset.th){const v=+t.value/100;const cb=customBase();if(t.dataset.th==='shade'){const s=+t.value;setTheme(ST.myTheme={...cb,panel:`${s},${s},${s}`,id:'custom'});return}
  if(t.dataset.th==='sstr'){setTheme(ST.myTheme={...cb,sstr:v,id:'custom'});return}
  if(t.dataset.th==='sblur'){setTheme(ST.myTheme={...cb,sblur:+t.value,id:'custom'});return}
  if(t.dataset.th==='sov'){setTheme(ST.myTheme={...cb,sov:v,id:'custom'});const pv=document.querySelector('.spv');if(pv)pv.style.setProperty('--sheetov',v);return}
  if(t.dataset.th==='dim')setTheme(ST.myTheme={...cb,dim:v,id:'custom'});else setTheme(ST.myTheme={...cb,op:v,id:'custom'});return}
  if(t.dataset.in==='hv'&&HD){const n=+t.dataset.n,v=Math.max(0,Math.min(99,parseInt(t.value)||0));if(t.value!==''&&String(v)!==t.value)t.value=v;HD.v[t.dataset.id]=v;const e2=document.querySelector(`[data-hvn="${t.dataset.id}"]`);if(e2)e2.textContent=v>=n?'✓ Enough':'Short '+(n-v);return}
  if(t.dataset.in==='q'){S.q=t.value;S.gi=+t.dataset.g;const el=t.closest('.box').querySelector(`[data-sug="${S.gi}"]`);if(el)el.innerHTML=sugHTML(S.q,S.gi);updateCount()}
  else if(t.dataset.in==='nameq'){S.nameQ=t.value;updateCount()}
  else if(t.id==='lq')paintLeaders(t.value);
  else if(t.id==='avq'){ADV.q=t.value;const l=$('#avlive');if(l)l.innerHTML=advLive()}
  else if(t.id==='avnq')ADV.nq=t.value;
  else if(t.id==='lqs'){S.quick=t.value;LQSHOWN=60;lqPaint(FSL)}
  else if(t.id==='lnotes'){const l=listById(curId());if(l){l.notes=t.value;l.ts=Date.now();clearTimeout(window._lnt);window._lnt=setTimeout(save,400)}}
  else if(t.id==='avtyped')ADV.typed=t.value;
  else if(t.dataset.in==='q'){}
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.dataset.ptgt){PTGT=t.value;const bd=document.querySelector('.sheetbg[data-sheet="card"] .bd');let cx={};try{cx=JSON.parse(bd.dataset.ctx||'{}')}catch(x){}
    if(!cx.deck&&!$('#lqbody'))S.addTo=PTGT;const l=listById(PTGT);const bar=t.closest('.addbar');
    if(l&&bar){bar.querySelector('.tl').textContent='Add to';bar.querySelector('.tn').textContent=l.name;let st=bar.querySelector('.stepper');if(!st){st=document.createElement('span');st.className='stepper';bar.appendChild(st)}
      st.innerHTML=`<button data-act="tstep" data-id="${t.dataset.id}" data-d="-1" aria-label="Remove one">−</button><b id="tnum">${qtyIn(l,t.dataset.id)}</b><button data-act="tstep" data-id="${t.dataset.id}" data-d="1" aria-label="Add one">+</button>`}
    if($('#fsres'))paintRows($('#fsres'),true);else if($('#lqr'))lqPaint(FSL);else if($('#rows')){const sc=$('.screen',app()).scrollTop;paintRows($('.screen',app()),true);$('.screen',app()).scrollTop=sc}
    return}
  if(t.dataset.av){const k=t.dataset.k,st=numState(k);
    if(t.dataset.av==='nop'){const op=t.value,a=st.a??(k==='cost'?3:5000),b=st.b??(k==='cost'?6:8000);setNum(k,op,a,b)}
    else if(t.dataset.av==='na')setNum(k,st.op,+t.value,st.b);
    else if(t.dataset.av==='nb')setNum(k,st.op,st.a??0,+t.value);
    refreshSearch();return}
  if(t.id==='lpmore'){if(t.value){toggleLoopCard(t.value,t.dataset.cid,true);loopSheetPaint(t.dataset.cid);toast('Added to loop')}return}
  if(t.id==='nbl'){const n=$('#nbn');if(n&&n.value===n.dataset.auto){n.value=n.dataset.auto=autoBuildName(t.value)}return}
  if(t.dataset.sort){ST.sort=t.value;save();if($('#fsres'))fsResults(FSL);else render(true);return}
  if(t.dataset.lqsort){LQSORT=t.value;LQDIR=1;const dz=$('#lqdir');if(dz){dz.textContent=lqDirArrow();dz.title=dz.ariaLabel=lqDirLabel()}const l=$('#lqsortl');if(l)l.textContent=LQSORTS[LQSORT][1];lqPaint(FSL);return}
  if(t.dataset.in==='tfile'&&t.files[0]){photoToTheme(t.files[0]);return}
  if(t.dataset.in==='sfile'&&t.files[0]){photoToTheme(t.files[0],'simg');return}
  if(t.dataset.act==='counter'){S.counter=t.value==='any'?'any':+t.value;refreshSearch()}});
document.addEventListener('click',e=>{
  const A=e.target.closest('[data-act]');if(!A||A.tagName==='SELECT')return;
  const a=A.dataset.act,d=A.dataset,id=d.id;
  if(a!=='leader'||A.tagName!=='A'){} if(A.tagName==='A'&&A.getAttribute('href')==='#')e.preventDefault();
  switch(a){
  case 'back':back();break;
  case 'sstyle':{const cb=customBase();updateCustom({...cb,sstyle:d.v==='overlay'?'overlay':'behind',...(d.v==='overlay'&&!cb.scol?{scol:rgbHex(cb.panel)}:{})});break}
  case 'srm':{const cb=customBase();const {simg,sov,...rest}=cb;updateCustom({...rest,simg:null});break}
  case 'closesheet':{const all=document.querySelectorAll('.sheetbg');if(all.length)dismissSheet(all[all.length-1]);break}
  case 'settings':go('settings');break;
  case 'new':go('new');break;
  case 'mkll':sheet('Lists & loops',`<div class="newc2"><button class="big s" data-act="mkll2" data-t="loop"><span class="ic">🔁</span><span><b>Loop</b><small>A combo or infinite you want to remember</small></span></button><button class="big s" data-act="mkll2" data-t="wish"><span class="ic">✨</span><span><b>Wish list</b><small>Cards you want someday</small></span></button></div>`,'mkll');break;
  case 'mkll2':{closeSheet('mkll');const b=document.createElement('button');b.dataset.act='mk';b.dataset.t=d.t;b.hidden=true;document.body.appendChild(b);b.click();b.remove();break}
  case 'lists':LV='decks';LT='deck';go('lists');break;
  case 'lview':LV=d.v;LT=d.v==='decks'?'deck':d.v==='buy'?'buy':'all';render();break;
  case 'otherlists':LV='other';LT='all';go('lists');break;
  case 'search':loopSearch(null);break;
  case 'openquick':loopSearch(S.addTo,'quick',S.tagTo,{...S});break;
  case 'qclear':S.quick='';refreshSearch();break;
  case 'open':openList(id);break;
  case 'editdeck':DTAB='cards';HAND=null;go('deck',{id});break
  case 'tlink':{const t={k:d.k,v:d.v};const seed={addTo:S.addTo,tagTo:S.tagTo,legal:S.legal,colors:lockCols(S.addTo,S.tagTo),groups:[{terms:[t],mode:'and'}]};if($('#lqbody')){closeSheet('card');setSearch(seed);LQSHOWN=60;FSV='res';addTab(FSL,defaultSearchMode(FSL&&listById(FSL)));break}loopSearch(seed.addTo,undefined,seed.tagTo,seed);break}
  case 'cwother':{const p=$('#apanel');if(p){p.hidden=!p.hidden;A.setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden)setTimeout(()=>p.scrollIntoView({behavior:'smooth',block:'nearest'}),30)}break}
  case 'cwall':{const g=$('#cwallg');if(g){g.hidden=!g.hidden;A.innerHTML=g.hidden?'View all<br>'+g.children.length:'Hide';if(!g.hidden)setTimeout(()=>g.scrollIntoView({behavior:'smooth',block:'nearest'}),30)}break}
  case 'addtoggle':{const p=$('#apanel');if(p){p.hidden=!p.hidden;A.classList.toggle('open',!p.hidden);A.setAttribute('aria-expanded',String(!p.hidden))}break}
  case 'atab':{PTAB=d.v;const pp=pickerParts(id,'inline',(PTGT&&listById(PTGT)||{}).leader);const p=$('#apanel');if(p)p.innerHTML=pp.th+'<div class="pbody">'+pp.body+'</div>';break}
  case 'tstep':{if(!PTGT)break;const n=addCard(PTGT,id,+d.d);const e=$('#tnum');if(e)e.textContent=n;const bd=document.querySelector('.sheetbg[data-sheet="card"] .bd');let cx={};try{cx=JSON.parse(bd.dataset.ctx||'{}')}catch(x){}
    if(cx.deck&&cx.deck===PTGT){const dn=$('#dnum');if(dn)dn.textContent=n;render(true)}else if($('#fsres'))paintRows($('#fsres'),true);else if($('#lqr'))lqPaint(FSL);else if($('#rows')){const sc=$('.screen',app()).scrollTop;paintRows($('.screen',app()),true);$('.screen',app()).scrollTop=sc}
    break}
  case 'dstep':{const n=addCard(d.deck,id,+d.d);const e=$('#dnum');if(e)e.textContent=n;render(true);break}
  case 'adv':if(commitQuery()){closeSheet();go('adv')}break;
  case 'simple':back();break;
  case 'advshow':{S.tab='all';rememberSearch(S);stack.pop();if(stack.length&&stack[stack.length-1].name==='results')render();else go('results');break}
  case 'avw':ADV.w=d.v;refreshSearch();break;
  case 'avm':ADV.m=d.v;refreshSearch();break;
  case 'avadd':{const v=(ADV.q||'').trim();if(!v){toast('Type a word or phrase first');break}
    if(!pn(v).trim()){toast('Use letters or numbers');break}
    const t={k:'text',v,w:ADV.w,m:ADV.m};if(!inList(normalizeLogic(S).terms,t))appendLogic(S,t);ADV.q='';refreshSearch();break}
  case 'avnot':{const v=(ADV.nq||'').trim();if(!v){toast('Type what to leave out first');break}
    const t={k:'text',v,w:ADV.w,m:ADV.m};if(!inList(S.x.not,t))S.x.not.push(t);ADV.nq='';refreshSearch();break}
  case 'avkw':toggleLogic(S,kwTerm(d.v));refreshSearch();break;
  case 'avfx':toggleLogic(S,fxTerm(d.v));refreshSearch();break;
  case 'avnkw':toggleIn(S.x.not,kwTerm(d.v));refreshSearch();break;
  case 'avnrm':S.x.not.splice(+d.i,1);refreshSearch();break;
  case 'categoryfilter':{toggleCardCategory(S,d.v);if($('#lqr')&&$('#lqf')){LQSHOWN=60;$('#lqf').innerHTML=lqFiltHTML();lqPaint(FSL)}else if($('#fsres'))fsResults(FSL);else if($('#rows')&&!$('#ebody')&&!$('#sbody')&&!$('#advbody'))render(true);else refreshSearch();break}
  case 'avt':{const a=S.x[d.k],i=a.indexOf(d.v);i<0?a.push(d.v):a.splice(i,1);refreshSearch();break}
  case 'avs':S.x[d.k]=d.v;refreshSearch();break;
  case 'avtype':{const txt=ADV.typed.trim();if(!txt){toast('Type a shortcut first');break}const bad=applyTyped(txt);ADV.typed=bad.join(' ');if(bad.length)toast('Didn’t understand: '+bad.join(' '));refreshSearch();break}
  case 'avclear':{setSearch({addTo:S.addTo,tagTo:S.tagTo,colors:lockCols(S.addTo,S.tagTo)});ADV.q=ADV.nq=ADV.typed='';refreshSearch();break}
  /* search */
  case 'color':{const i=S.colors.indexOf(d.k);i<0?S.colors.push(d.k):S.colors.splice(i,1);refreshSearch();break}
  case 'panel':rangeSheet(d.k);break;
  case 'rangedone':{let a0=+$('#r0').value,a1=+$('#r1').value;if(a0>a1)[a0,a1]=[a1,a0];if(d.k==='cost'){S.cost=[a0,a1];S.quickCosts=[];}else S.power=(a0===0&&a1>=13000)?null:[a0,a1];closeSheet('rng');refreshSearch();break}
  case 'rangeclear':{if(d.k==='cost'){S.cost=[0,10];S.quickCosts=[];}else S.power=null;closeSheet('rng');refreshSearch();break}
  case 'lqfull':addTab(d.l,'full');break;
  case 'lqdir':{LQDIR=-LQDIR;A.textContent=lqDirArrow();A.title=A.ariaLabel=lqDirLabel();toast(lqDirLabel().slice(2));lqPaint(FSL);break}
  case 'lqart':{S.versions=d.v==='1';document.querySelectorAll('[data-act=lqart]').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===S.versions));lqPaint(FSL);break}
  case 'lqv':{const L=listById(d.l);if(!L)break;const sc=$('#lqbody')?$('#lqbody').closest('.bd'):null,top=sc?sc.scrollTop:0;if(L.type==='buy'){const n=addCard(d.l,d.k,1);toast('Added · '+n+' of this art')}else if(L.type==='wish'){const on=toggleLoopCard(d.l,d.k);toast(on?'Added to wish list':'Removed from wish list')}else toggleLoopCard(d.l,baseOf(d.k));lqPaint(d.l);if(sc)sc.scrollTop=top;render(true);break}
  case 'lqcol':{const i=S.colors.indexOf(d.k);i<0?S.colors.push(d.k):S.colors.splice(i,1);LQSHOWN=60;$('#lqf').innerHTML=lqFiltHTML();lqPaint(FSL);break}
  case 'lqcost':{const n=+d.k,i=S.quickCosts.indexOf(n);i<0?S.quickCosts.push(n):S.quickCosts.splice(i,1);S.cost=[0,10];delete S.x.ops.cost;LQSHOWN=60;$('#lqf').innerHTML=lqFiltHTML();lqPaint(FSL);break}
  case 'lqleg':{S.legal=d.v==='1';document.querySelectorAll('[data-act=lqleg]').forEach(b=>b.classList.toggle('on',(b.dataset.v==='1')===S.legal));LQSHOWN=60;lqPaint(FSL);break}
  case 'viewlist':{closeSheet();const i=stack.map((x,j)=>x.p&&x.p.id===id&&['gallery','deck','loop','simple'].includes(x.name)?j:-1).filter(j=>j>=0).pop();
    if(i!=null&&i>=0){stack.length=i+1;render()}else openList(id);break}
  case 'legal':S.legal=d.v==='1';if($('#lqbody')){if($('#fsres'))fsResults(FSL);else refreshSearch();break}if($('#rows')&&!$('#ebody')){render(true);break}refreshSearch();break;
  case 'vers':S.versions=d.v==='1';if($('#lqbody')){if($('#fsres'))fsResults(FSL);else refreshSearch();break}if($('#rows')){if($('#ebody'))refreshSearch();else render(true)}else refreshSearch();break;
  case 'mode':{const g=normalizeLogic(S),i=+d.i-1;if(i>=0&&i<g.ops.length)g.ops[i]=g.ops[i]==='or'?'and':'or';S.tab='all';refreshSearch();break}
  case 'nextop':S.nextOp=S.nextOp==='or'?'and':'or';refreshSearch(true);break;
  case 'commitq':if(commitQuery())refreshSearch(true);break;
  case 'rm':removeLogic(S,+d.i);refreshSearch();break;
  case 'addterm':{appendLogic(S,{k:d.k,v:d.v},d.op||undefined);S.q='';S.gi=0;refreshSearch(true);break}
  case 'show':if(commitQuery()){S.tab='all';rememberSearch(S);go('results')}break;
  case 'reset':{setSearch({addTo:S.addTo,tagTo:S.tagTo,colors:lockCols(S.addTo,S.tagTo)});refreshSearch();break}
  case 'edit':editSheet();break;
  case 'editdone':if(commitQuery()){rememberSearch(S);closeSheet('edit');S.tab='all';render()}break;
  case 'tab':S.tab=d.v;repaintResults();break;
  case 'unhidec':{S.colors=[];S.tab='all';render(true);break}
  case 'unhidel':{S.legal=false;S.tab='all';render(true);break}
  case 'unhiden':{S.cost=[0,10];S.power=null;S.counter='any';S.tab='all';render(true);break}
  case 'unhide':{S.colors=[];S.legal=false;S.cost=[0,10];S.power=null;S.counter='any';S.tab='all';render();break}
  case 'view':{VIEW=d.v;document.querySelectorAll('[data-act=view]').forEach(b=>b.classList.toggle('on',b.dataset.v===VIEW));paintRows($('#fsres')||$('.screen',app()));break}
  case 'more':{SHOWN+=60;paintRows($('#fsres')||$('.screen',app()));break}
  case 'card':{const ctx={};if(d.deck)ctx.deck=d.deck;
    PTGT=d.deck||((A.closest('#lqbody')||A.closest('#rows'))?S.addTo:'')||'';CARDSEQ=null;CSI=0;
    if(!d.deck){
      const scr=A.closest('.screen');
      if(A.closest('#rows')&&CUR.length>1){CARDSEQ=CUR.map(x=>[x.c.id,x.v]);CSI=Math.max(0,CARDSEQ.findIndex(x=>x[0]===id&&(!d.v||x[1]===d.v)))}
      else if(scr){const els=[...scr.querySelectorAll('[data-act="card"]')];CARDSEQ=els.map(e=>[e.dataset.id,e.dataset.v||null]);CSI=Math.max(0,els.indexOf(A))}
      if(CARDSEQ&&CARDSEQ.length<2)CARDSEQ=null}
    cardPopup(id,d.v,ctx);break}
  case 'plus':{
    if(S.tagTo){const arr=ST.tags[S.tagTo]=ST.tags[S.tagTo]||[];const i=arr.indexOf(id);i<0?arr.push(id):arr.splice(i,1);save();A.textContent=i<0?'✓':'+';A.classList.toggle('n',i<0)}
    else if(S.addTo&&listById(S.addTo).type==='loop'){const on=toggleLoopCard(S.addTo,id);A.textContent=on?'✓':'+';A.classList.toggle('n',on)}
    else if(S.addTo){const _T=listById(S.addTo).type;const n=addCard(S.addTo,(_T==='buy'||_T==='wish')&&d.v?d.v:id,1);A.textContent=n;A.classList.add('n');if(listById(S.addTo).type==='deck'&&n>=maxCopies(BY[id]))toast('4 copies — the maximum')}
    else listPicker(id);if($('#fsres')&&S.addTo){render(true);resultsInner()}break}
  /* popup */
  case 'cnav':cardNav(+d.d);break
  case 'pv':{$('#pimg').src=img(d.v);{const bd=document.querySelector('.sheetbg[data-sheet="card"] .bd');let cx={};try{cx=JSON.parse(bd.dataset.ctx||'{}')}catch(e){}if(cx.deck){const l=listById(cx.deck);if(l){(l.vers=l.vers||{})[d.id]=d.v;l.ts=Date.now();save();render(true)}}}document.querySelectorAll('.ver,.cwt[data-v]').forEach(x=>x.classList.toggle('on',x.dataset.v===d.v));const cb=document.querySelector('[data-act="cover"]');if(cb)cb.dataset.v=d.v;break}
  case 'own':{const n=Math.max(0,ownedN(id)+(+d.d));if(n)ST.owned[id]=n;else delete ST.owned[id];save();$('#ownn').textContent=n;break}
  case 'addlist':listPicker(id);break;
  case 'tagleader':leaderPicker(l=>{const arr=ST.tags[l]=ST.tags[l]||[];if(!arr.includes(id))arr.push(id);save();closeSheet('leader');toast('Tagged to '+BY[l].name)},'Tag to which Leader?');break;
  case 'ptab':listPicker(id,d.v);break
  case 'pstep':{const l=listById(d.l);const before=qtyIn(l,id);const n=addCard(d.l,id,+d.d);document.querySelectorAll(`[data-pn="${d.l}"]`).forEach(e=>e.textContent=n);if(document.querySelector('.sheetbg[data-sheet="card"]')){const bd=document.querySelector('.sheetbg[data-sheet="card"] .bd');let cx={};try{cx=JSON.parse(bd.dataset.ctx||'{}')}catch(x){}if(cx.deck&&cx.deck===d.l){render(true)}else if($('#fsres'))paintRows($('#fsres'),true);else if($('#lqr'))lqPaint(FSL);else if($('#rows')){const sc=$('.screen',app()).scrollTop;paintRows($('.screen',app()),true);$('.screen',app()).scrollTop=sc}}if(+d.d>0&&n===before)toast('4 copies — the maximum');break}
  case 'addto':{const n=addCard(d.l,id,1);closeSheet('pick');toast('Added to '+listById(d.l).name);break}
  case 'pnew':{
    if(PTAB==='deck'){newBuildSheet(id);break}
    const f=$('#pfoot');f.innerHTML=`<input id="pnewname" class="pinp" placeholder="Name your ${({wish:'wish list',buy:'buy list',loop:'loop'})[PTAB]}" maxlength="40" autocomplete="off"><button class="link" data-act="pcreate" data-id="${id}" style="font-weight:600">Create</button><button class="link" data-act="pcancel" data-id="${id}">Cancel</button>`;$('#pnewname').focus();break}
  case 'loopadd':loopSheet(id);break
  case 'loopt':{const on=toggleLoopCard(d.l,id);if($('#loopgrid'))render(true);loopSheetPaint(id);const cc=CURCARD;if(cc&&cc.id===id){const bt=document.querySelector('.loopbtn');if(bt)bt.innerHTML='🔁 Add to loop'+(loopsWith(id)?' · in '+loopsWith(id):'')}toast(on?'Added to loop':'Removed from loop');break}
  case 'lpcreate':{const nm=(($('#lpname')||{}).value||'').trim();if(!nm){toast('Name the loop first');break}const L=mkList('loop',null,nm);toggleLoopCard(L.id,id,true);loopSheetPaint(id);toast('Created “'+nm+'” and added');break}
  case 'loopmore':loopSearch(d.l);break
  case 'lqt':{const L=d.l&&listById(d.l);if(L&&L.type==='buy'){addCard(d.l,id,1);toast('Added · need '+L.cards[id].need)}else if(L&&L.type==='deck'){const n=addCard(d.l,id,1);if(n>=maxCopies(BY[id]))toast('Maximum copies reached')}else if(L)toggleLoopCard(d.l,id);else if(S.tagTo){const a=ST.tags[S.tagTo]=ST.tags[S.tagTo]||[],i=a.indexOf(id);i<0?a.push(id):a.splice(i,1);save()}else{listPicker(id);break}if(L)render(true);lqPaint(FSL);break}
  case 'lcard':CARDSEQ=null;cardPopup(id,BY[id].ver[0][0],{});break
  case 'cardnewbuild':newBuildSheet(id);break
  case 'nbcreate':{const L=($('#nbl')||{}).value,nm=(($('#nbn')||{}).value||'').trim();if(!L||!BY[L])break;const nl=mkList('deck',L,nm||autoBuildName(L));addCard(nl.id,id,1);PTGT=nl.id;const cc=CURCARD;closeSheet();toast('Created “'+nl.name+'” with this card');if(cc&&cc.id===id)cardPopup(cc.id,cc.v,cc.ctx);break}
  case 'pcreate':{const nm=(($('#pnewname')||{}).value||'').trim();if(!nm){toast('Type a name first');break}const nl=mkList(PTAB,null,nm);addCard(nl.id,id,1);toast('Created '+nm+' and added');listPicker(id);break}
  case 'pcancel':listPicker(id);break
  case 'newfromcard':closeSheet();go('new');break;
  case 'leader':closeSheet();go('leader',{id});break;
  case 'pickl':window._lp.next(id);break;
  case 'untag':{ST.tags[d.l]=(ST.tags[d.l]||[]).filter(x=>x!==id);save();render(true);break}
  case 'tagsearch':loopSearch(null,'quick',id);break;
  case 'addsearch':loopSearch(id);break;
  case 'adddeck':loopSearch(id,'full');break;
  /* lists */
  case 'wishlists':LV='other';LT='wish';go('lists');break;
  case 'ltab':LT=d.v;render();break;
  case 'dtab':DT=d.v;render();break;
  case 'archive':go('archive');break;
  case 'unarchive':listById(id).archived=false;save();render();break;
  case 'del':confirmSheet('Delete this list for good?',()=>{ST.lists=ST.lists.filter(l=>l.id!==id);save();closeSheet();render()});break;
  case 'mk':{
    if(d.t==='loop'){nameSheet('Name your loop','e.g. Nami infinite','',n=>{const L=mkList('loop',null,n.trim()||'Untitled loop');go('loop',{id:L.id},true);LOOPCUR=L.id})}else
    if(d.t==='deck')leaderPicker(l=>{closeSheet('leader');go('builds',{leader:l},true)},'Pick your Leader');
    else nameSheet(d.t==='buy'?'Name your buy list':'Name your wish list','e.g. '+(d.t==='buy'?'Locals Saturday':'Someday'),'',n=>{const L=mkList(d.t,null,n.trim()||(d.t==='buy'?'Buy list':'Wish list'));go('simple',{id:L.id},true)});break}
  case 'newbuild':{const l=d.l;const k=ST.lists.filter(x=>x.type==='deck'&&x.leader===l).length;nameSheet('Name your build','e.g. Locals deck',BY[l].name+' build'+(k?' '+(k+1):''),n=>{const L=mkList('deck',l,n.trim()||BY[l].name+' build');DTAB='cards';HAND=null;go('deck',{id:L.id})});break}
  case 'changebuild':{const cur=listById(S.addTo);const opts=ST.lists.filter(x=>!x.archived&&x.type===cur.type&&(cur.type!=='deck'||x.leader===cur.leader));
    sheet('Add to which '+({deck:'build',buy:'buy list',wish:'wish list'}[cur.type])+'?',opts.map(x=>`<div class="lrow" data-act="setbuild" data-id="${x.id}"><span class="mid"><b>${esc(x.name)}</b><span class="hint">${x.type==='deck'?dprog(x)+'/50':listCount(x)+' cards'}</span></span>${x.id===cur.id?'<span class="tag deck">Current</span>':''}</div>`).join('')+(cur.type==='deck'?`<button class="btn line mt" data-act="newbuildsearch" data-l="${cur.leader}">＋ New build</button>`:''),'pick');break}
  case 'editbuild':{const ds=ST.lists.filter(x=>!x.archived&&x.type==='deck'&&x.leader&&BY[x.leader]).sort((a,b)=>(b.ts||0)-(a.ts||0));
    sheet('Edit which build?',ds.length?ds.map(x=>`<div class="lrow" data-act="setbuild" data-id="${x.id}"><span class="mid"><b>${esc(x.name)}</b><span class="hint">${esc(BY[x.leader].name)} · ${dprog(x)}/50</span></span></div>`).join(''):'<div class="empty">No builds yet — start one with “New build”.</div>','pick');break}
  case 'setbuild':{S.addTo=id;if(!S.colors.length)S.colors=lockCols(id,null);closeSheet();const top=stack[stack.length-1].name;if(top==='search'||top==='results')render();break}
  case 'newbuildsearch':{closeSheet();const l=d.l;const k=ST.lists.filter(x=>x.type==='deck'&&x.leader===l).length;nameSheet('Name your build','e.g. Locals deck',BY[l].name+' build '+(k+1),n=>{const L=mkList('deck',l,n.trim()||BY[l].name+' build');S.addTo=L.id;S.colors=lockCols(L.id,null);render()});break}
  case 'theme':go('theme');break;
  case 'account':go('account');break
  case 'dosignin':doAuth('in');break
  case 'dosignup':doAuth('up');break
  case 'signout':signOut();break
  case 'gohome':closeSheet();S.addTo=null;S.tagTo=null;stack.length=0;stack.push({name:'home',p:{}});render();break
  case 'syncinfo':toast(AUTH?'Your lists sync to your account automatically':'Saved on this device');break
  case 'syncnow':SYNCMSG='Syncing…';render(true);syncNow(false);break
  case 'pubsave':publishTheme(($('#pubname')||{}).value,customBase().srcDb).catch(e=>toast(niceErr(e.message)));break
  case 'editdb':editDbTheme(id);break
  case 'publish':publishTheme(($('#pubname')||{}).value).catch(e=>toast(niceErr(e.message)));break
  case 'thedit':{closeSheet();const b=document.createElement('button');b.dataset.act='editdb';b.dataset.id=id;b.hidden=true;document.body.appendChild(b);b.click();b.remove();break}
  case 'spreview':popPreview();break;
  case 'thnew':{const fresh=()=>{ST.myTheme={id:'custom',name:'My theme',bg:'#444',dim:.25,panel:'20,20,24',op:.6,text:'light',accent:'#0066CC'};setTheme(ST.myTheme);render();setTimeout(()=>{const m=$('#mkown');if(m)m.scrollIntoView({behavior:'smooth'})},60)};
    const my=ST.myTheme;if(my&&(my.img||my.simg||my.accent!=='#0066CC')&&!my.srcDb)confirmSheet('Start a new theme? It replaces “My theme” on this device.',()=>{closeSheet();fresh()});else fresh();break}
  case 'defpick':defPicker();break;
  case 'defset':{if(id===DEFID){closeSheet('defp');break}confirmSheet('Make “'+d.n+'” the site default for everyone?',()=>{closeSheet();setDefaultTheme(id).catch(e=>toast(niceErr(e.message)))});break}
  case 'thmanage':themeManager();break;
  case 'threname':{const t=DBTHEMES.find(x=>x.dbid===id);if(!t)break;nameSheet('Rename theme','Theme name',t.name,async n=>{n=n.trim().slice(0,40);if(!n)return;try{await sbf('/rest/v1/sky_themes?id=eq.'+id,{method:'PATCH',headers:{Prefer:'return=minimal'},json:{name:n}});await loadDbThemes();if(DEFID===id)await setDefaultTheme(id);toast('Renamed');render(true);themeManager()}catch(e){toast(niceErr(e.message))}});break}
  case 'thdel':{const t=DBTHEMES.find(x=>x.dbid===id);if(!t)break;if(DEFID===id){toast('That’s the default. Make another theme the default first.');break}confirmSheet('Delete “'+t.name+'” for everyone?',async()=>{closeSheet();try{await deleteTheme(id);if(ST.theme&&ST.theme.dbid===id){delete ST.theme;save();applyTheme()}render(true);if(DBTHEMES.length)themeManager()}catch(e){toast(niceErr(e.message))}});break}
  case 'deltheme':deleteTheme(id).catch(e=>toast(niceErr(e.message)));break
  case 'setdefault':setDefaultTheme(id).catch(e=>toast(niceErr(e.message)));break
  case 'pickthemeid':{if(id==='sitedefault'){delete ST.theme;save();applyTheme();render(true);break}if(id==='custom'){const t=customBase();ST.myTheme=t;setTheme(t)}else setTheme([...THEMES,...DBTHEMES].find(x=>x.id===id));render(true);break}
  case 'ttext':updateCustom({text:d.v,textc:null,mutedc:null});break;
  case 'tmuted0':updateCustom({mutedc:null});break;
  case 'tacc':updateCustom({accent:d.v});break;
  case 'namesave':{const v=$('#nmi').value;closeSheet('name');window._nameCb(v);break}
  case 'confirmgo':closeSheet('confirm');window._cf();break;
  /* deck */
  case 'buyhave':{closeSheet('menu');HD=null;go('buyhave',{id});break}
  case 'hvd':{const v=Math.max(0,Math.min(99,(HD.v[id]||0)+(+d.d)));HD.v[id]=v;render(true);break}
  case 'hvback':HD=null;back();break;
  case 'mkbuy':mkBuySheet();break;
  case 'mkbuyd':closeSheet('mkb');mkBuySheet('decks');break;
  case 'mkbuye':{closeSheet('mkb');const b=document.createElement('button');b.dataset.act='mk';b.dataset.t='buy';b.hidden=true;document.body.appendChild(b);b.click();b.remove();break}
  case 'mkbuyp':{closeSheet('mkbd');const had=linkedBuy(id);const L=mkLinked(id);go('simple',{id:L.id});if(!had)toast('Buy list made');break}
  case 'lkdeck':{closeSheet('menu');const i=stack.map((x,j)=>x.name==='deck'&&x.p.id===id?j:-1).filter(j=>j>=0).pop();if(i!=null&&i>=0){stack.length=i+1;render()}else openList(id);break}
  case 'hvsave':{const dk=listById(id);dk.haveSnap={};deckRows(dk).forEach(([cid,n])=>{dk.haveSnap[cid]=n;const v=HD.v[cid]||0;if(v)ST.owned[cid]=v;else delete ST.owned[cid]});dk.ts=Date.now();save();HD=null;back();toast('Saved cards you have');break}
  case 'dview':ST.deckView=d.v;save();render(true);break;
  case 'dchk':DCHK=!DCHK;render(true);break;
  case 'dtabsw':DTAB=d.v;render(true);break;
  case 'status':{const l=listById(id);l.status=d.v;l.date=today();l.ts=Date.now();save();closeSheet('menu');render(true);toast(d.v==='completed'?'Marked Completed':'Moved back to Cooking');break}
  case 'inc':case 'dec':{addCard(d.deck,id,a==='inc'?1:-1);render(true);break}
  case 'hand':HAND=shuffleHand(listById(curId()));render(true);break;
  case 'deckmenu':deckMenu(id);break;
  case 'gmanage':gManage(d.ids.split(','));break;
  case 'manage':{closeSheet('gm');const l=listById(id);if(!l)break;const dk=l.type==='deck';
    sheet(esc(l.name),`<div class="acts"><button class="btn sec" data-act="mgrename" data-id="${id}">Rename</button>${dk?`<button class="btn sec" data-act="mgcover" data-id="${id}">Change cover photo</button><button class="btn sec" data-act="mgstatus" data-id="${id}">${l.status==='completed'?'Move back to Cooking':'Mark as Completed'}</button>`:''}${l.type==='buy'&&l.link&&listById(l.from)?`<button class="btn sec" data-act="lkdeck" data-id="${l.from}">Open the deck</button><button class="btn sec" data-act="buyhave" data-id="${l.from}">📦 Cards I have</button>`:l.type==='buy'?`<button class="btn sec" data-act="bopen" data-id="${id}" data-v="edit">Edit list</button><button class="btn sec" data-act="mgdup" data-id="${id}">Duplicate</button>`:`<button class="btn sec" data-act="mgdup" data-id="${id}">Duplicate</button>`}<button class="btn sec" data-act="mgarchive" data-id="${id}">Archive</button><button class="btn danger" data-act="mgdel" data-id="${id}">Delete…</button></div>`,'menu');break}
  case 'mgdup':case 'dupit':{closeSheet('menu');const l=listById(id);if(!l)break;const from=a==='dupit';
    const base=l.name.replace(/\s+\d+$/,'');let mx=1;ST.lists.forEach(x=>{const m=x.name.match(/^(.*?)(?:\s+(\d+))?$/);if(m&&m[1]===base)mx=Math.max(mx,m[2]?+m[2]:1)});
    nameSheet('Name the copy','Name',base+' '+(mx+1),n=>{const c=JSON.parse(JSON.stringify(l));c.id=uid();c.name=n.trim()||base+' '+(mx+1);c.ts=Date.now();c.date=today();c.archived=false;if(c.type==='deck')c.status='cooking';ST.lists.push(c);save();toast('Copied — “'+c.name+'”');if(from){DTAB='cards';HAND=null;go('deck',{id:c.id})}else render(true)});break}
  case 'mgrename':{closeSheet('menu');const l=listById(id);nameSheet('Rename','Name',l.name,n=>{l.name=n.trim()||l.name;l.ts=Date.now();save();render(true)});break}
  case 'mgcover':{const l=listById(id);if(!l.leader){break}closeSheet('menu');const ids=[l.leader,...Object.keys(l.cards)];sheet('Choose the cover',`<div class="hint">Tap a card to use it as the cover. For a specific art, open the card in the deck and pick “Use this art as the deck cover”.</div><div class="hand">${ids.map(i=>`<div data-act="cover" data-deck="${id}" data-v="${BY[i].ver[0][0]}"><img loading="lazy" src="${img(BY[i].ver[0][0])}" alt="${esc(BY[i].name)}"></div>`).join('')}</div>`,'cover');break}
  case 'mgstatus':{const l=listById(id);l.status=l.status==='completed'?'cooking':'completed';l.date=today();l.ts=Date.now();save();closeSheet('menu');render(true);toast(l.status==='completed'?'Marked Completed':'Moved back to Cooking');break}
  case 'mgarchive':{listById(id).archived=true;save();closeSheet('menu');render(true);toast('Moved to archive');break}
  case 'mgdel':{closeSheet('menu');confirmSheet('Delete “'+listById(id).name+'” for good?',()=>{ST.lists=ST.lists.filter(l=>l.id!==id);save();closeSheet();render(true);toast('Deleted')});break}
  case 'deckmenu2':{const l=listById(id);sheet('List options',`<div class="acts"><button class="btn sec" data-act="rename" data-id="${id}">Rename</button><button class="btn danger" data-act="archiveit" data-id="${id}">Move to archive</button></div>`,'menu');break}
  case 'rename':{closeSheet('menu');const l=listById(id);nameSheet('Rename','Name',l.name,n=>{l.name=n.trim()||l.name;l.ts=Date.now();save();render(true)});break}
  case 'archiveit':{listById(id).archived=true;save();closeSheet();stack.pop();render();toast('Moved to archive');break}
  case 'pickcover':{closeSheet('menu');const l=listById(id);const ids=[l.leader,...Object.keys(l.cards)];sheet('Choose the cover',`<div class="hint">Tap a card. To use a specific art, open the card and pick “Use this art as the deck cover”.</div><div class="hand">${ids.map(i=>`<div data-act="cover" data-deck="${id}" data-v="${BY[i].ver[0][0]}"><img loading="lazy" src="${img(BY[i].ver[0][0])}" alt="${esc(BY[i].name)}"></div>`).join('')}</div>`,'cover');break}
  case 'cover':{const l=listById(d.deck);l.cover=d.v;l.ts=Date.now();save();closeSheet();render(true);toast('Cover set');break}
  case 'impdeck':importSheet(id);break
  case 'doimport':runImport(id,d.m);break
  case 'expdeck':exportSheet(id,'sim');break
  case 'expfmt':exportSheet(id,d.v);break
  case 'copylist':{closeSheet('menu');exportSheet(id,'sim');break}
  case 'copylist_old':{closeSheet('menu');const t=exportText(listById(id));sheet('Deck list',`<textarea id="exp" readonly style="width:100%;height:220px;border:1px solid #D2D2D7;border-radius:12px;padding:10px;font:14px ui-monospace,Menlo,monospace">${esc(t)}</textarea><button class="btn mt" data-act="docopy">Copy</button><div class="hint mt">Format: count x card number, Leader first.</div>`,'exp');break}
  case 'docopy':{const t=$('#exp');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}toast('Copied');break}
  case 'buyfrom':{closeSheet('menu');const had=linkedBuy(id);const L=mkLinked(id);go('simple',{id:L.id});if(!had)toast('Buy list made');break}
  case 'have':{const l=listById(d.l);const x=l.cards[id];if(!x)break;x.have=Math.max(0,Math.min(x.need,x.have+(+d.d)));l.ts=Date.now();save();render(true);break}
  case 'bneed':{const l=listById(d.l);const x=l.cards[id];if(!x)break;x.need=Math.max(0,x.need+(+d.d));x.have=Math.min(x.have,x.need);l.ts=Date.now();save();render(true);break}
  case 'bchk':{const l=listById(d.l);const x=l.cards[id];if(!x)break;x.have=x.have>=x.need?0:x.need;l.ts=Date.now();save();render(true);break}
  case 'shopon':{const l=listById(id);l.shop=true;save();render();sheet('Update TCGplayer prices?',`<div class="hint">Pulls the TCGplayer market price for every card on this list, with a link to each card’s TCGplayer page. TCGplayer prices are refreshed once a day.</div><div class="acts2 mt"><button class="btn sec" data-act="closesheet">Not now</button><button class="btn" data-act="prices" data-id="${id}">Update prices</button></div>`,'pr');break}
  case 'shopoff':{const l=listById(id);const f=Object.values(l.cards).reduce((s,x)=>s+(x.have||0),0);if(!f){l.shop=false;save();render();break}
    sheet('Update your list?',`<div class="hint">You found ${f} card${f===1?'':'s'}. Update the list to take ${f===1?'it':'them'} off what you still need to buy?</div><label class="bfrow" style="border:0"><input type="checkbox" id="upown"><span class="mid"><b>Also add to my collection</b><span class="hint">Counts them as cards you own</span></span></label><div class="acts mt"><button class="btn" data-act="shopupd" data-id="${id}">Update list</button><button class="btn sec" data-act="shopkeep" data-id="${id}">Keep found counts for later</button><button class="btn line" data-act="closesheet">Stay in shop mode</button></div>`,'upd');break}
  case 'shopupd':{const l=listById(id),own=$('#upown')&&$('#upown').checked;let n=0,gone=0;if(l.link){Object.entries(l.cards).forEach(([k,x])=>{if(!x.have)return;n+=x.have;const b=baseOf(k);ST.owned[b]=(ST.owned[b]||0)+x.have;x.have=0});const before=Object.keys(l.cards).length;syncLinked(l);gone=before-Object.keys(l.cards).length;l.shop=false;l.ts=Date.now();save();closeSheet('upd');render();toast('List updated · '+n+' found'+(gone?' · '+gone+' card'+(gone===1?'':'s')+' done':''));break}
    Object.entries(l.cards).forEach(([k,x])=>{if(!x.have)return;n+=x.have;if(own){const b=baseOf(k);ST.owned[b]=(ST.owned[b]||0)+x.have}x.need=Math.max(0,x.need-x.have);x.have=0;if(!x.need){delete l.cards[k];gone++}});l.shop=false;l.ts=Date.now();save();closeSheet('upd');render();toast('List updated · '+n+' found'+(gone?' · '+gone+' card'+(gone===1?'':'s')+' done':''));break}
  case 'bopen':{closeSheet('menu');const t=stack[stack.length-1];if(t.name==='simple'&&t.p.id===id){t.p.mode=d.v;render()}else go('simple',{id,mode:d.v});break}
  case 'shopkeep':{const l=listById(id);l.shop=false;save();closeSheet('upd');render();break}
  case 'tcgloadq':{A.remove();loadPrices(d.l).then(()=>{if($('#lqr'))lqPaint(FSL)});break}
  case 'artadd':{const cid=d.c,pid=+d.p;addArt(cid,pid,d.lab||'',d.set||'').then(()=>{tcgAllSheet(cid,d.l||null);if($('#lqr'))lqPaint(FSL);render(true)});break}
  case 'artnew':{const cid=d.c,pid=+d.p,x=tcgCands(cid).find(y=>y[0]===pid);closeSheet('tpw');addArt(cid,pid,x?artName(x[1]):'',x?x[3]:'').then(()=>{const L=listById(d.l);if(L&&L.type==='buy'){const n=addCard(d.l,cid+'~t'+pid,1);toast('Added to list · '+n)}else if(L)toggleLoopCard(d.l,cid);tcgAllSheet(cid,d.l);if($('#lqr'))lqPaint(FSL);render(true)});break}
  case 'artrm':{removeMyArt(d.c,+d.p);tcgAllSheet(d.c,d.l||null);if($('#lqr'))lqPaint(FSL);render(true);toast('Removed from your arts');break}
  case 'artreqs':ARTQ=null;go('artreq');loadArtQ();break;
  case 'artok':{(async()=>{try{await sbf('/rest/v1/sky_added_arts',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},json:{card_id:d.c,tcg_pid:+d.p,label:d.lab||'',set_name:d.set||''}});await sbf(`/rest/v1/sky_art_requests?card_id=eq.${encodeURIComponent(d.c)}&tcg_pid=eq.${+d.p}&status=eq.open`,{method:'PATCH',headers:{Prefer:'return=minimal'},json:{status:'approved'}});toast('Approved · now in Skypiedia for everyone')}catch(e){toast('Couldn’t approve: '+e.message)}loadArtQ()})();break}
  case 'artno':{(async()=>{try{await sbf(`/rest/v1/sky_art_requests?card_id=eq.${encodeURIComponent(d.c)}&tcg_pid=eq.${+d.p}&status=eq.open`,{method:'PATCH',headers:{Prefer:'return=minimal'},json:{status:'ignored'}});toast('Ignored')}catch(e){toast('Couldn’t update: '+e.message)}loadArtQ()})();break}
  case 'artdel':{confirmSheet('Remove this art for everyone?',async()=>{closeSheet();try{await sbf(`/rest/v1/sky_added_arts?card_id=eq.${encodeURIComponent(d.c)}&tcg_pid=eq.${+d.p}`,{method:'DELETE',headers:{Prefer:'return=minimal'}});toast('Removed')}catch(e){toast('Couldn’t remove: '+e.message)}loadArtQ()});break}
  case 'tcgall':tcgAllSheet(id,d.l);break;
  case 'tcgload':{closeSheet('tpa');loadPrices(d.l).then(()=>{tcgAllSheet(id,d.l);if($('#lqr'))lqPaint(FSL)});break}
  case 'tcgadd':{const L=listById(d.l);if(!L)break;if(L.type==='buy'){const n=addCard(d.l,d.k,1);toast('Added · '+n+' of this art')}else toggleLoopCard(d.l,baseOf(d.k));tcgAllSheet(d.c,d.l);if($('#lqr'))lqPaint(FSL);render(true);break}
  case 'tcgaddpick':{const c=BY[d.c],pid=+d.p;sheet('Which art is this?',`<div class="tpyou"><img referrerpolicy="no-referrer" src="${tcgImg(pid)}" alt="" onerror="this.style.visibility='hidden'"><div><b>TCGplayer listing</b><div class="hint">Tap the matching art below. Skypiedia remembers it for prices.</div></div></div><div class="tpgrid"><button class="tpc tpnew" data-act="artnew" data-l="${d.l}" data-c="${d.c}" data-p="${pid}"><span class="tpplus">＋</span><b>It’s a new art</b><span>Add it${ISADMIN?' to Skypiedia':' for you and request it'}</span></button>${c.ver.filter(v=>!tcgPid(v[0])).map(v=>`<button class="tpc" data-act="tcglink" data-l="${d.l}" data-c="${d.c}" data-k="${esc(v[0])}" data-p="${pid}"><img referrerpolicy="no-referrer" loading="lazy" src="${img(v[0])}" alt="" onerror="this.style.visibility='hidden'"><b>${esc(artLabel(v[0]))}</b></button>`).join('')}</div>`,'tpw');break}
  case 'tcglink':{const L=listById(d.l);ST.tcgpick=ST.tcgpick||{};ST.tcgpick[d.k]=+d.p;save();closeSheet('tpw');if(L&&L.type==='buy'){const n=addCard(d.l,d.k,1);toast('Added · '+n+' of this art')}else if(L)toggleLoopCard(d.l,d.c);tcgAllSheet(d.c,d.l);if($('#lqr'))lqPaint(FSL);render(true);break}
  case 'tcgpick':tcgPickSheet(id);break;
  case 'tcgset':{ST.tcgpick=ST.tcgpick||{};if(d.p)ST.tcgpick[d.k]=+d.p;else delete ST.tcgpick[d.k];save();closeSheet('tp');render(true);break}
  case 'prices':closeSheet('pr');loadPrices(id);break;
  case 'bdel':{const l=listById(d.l);delete l.cards[id];l.ts=Date.now();save();render(true);toast('Deleted from the list');break}
  case 'bfdecks':loopSearch(id,'decks');break;
  case 'lqtab':if(commitQuery())addTab(FSL,d.v);break;
  case 'lqmore':LQSHOWN+=60;lqPaint(FSL);break;
  case 'fsadv':if(commitQuery())fsAdvanced(FSL);break;
  case 'fsshow':if(commitQuery()){S.tab='all';rememberSearch(S);fsResults(FSL)}break;
  case 'fsedit':fsBuilder(FSL);break;
  case 'recentopen':if(restoreRecentSearch(d.id))refreshSearch();break;
  case 'recentremove':{writeRecentSearches(readRecentSearches().filter(x=>x.id!==d.id));const box=$('#recent-searches',$('#lqbody')||document);if(box)box.outerHTML=recentSearchHTML();break}
  case 'bfback':BF.stage='builds';addTab(id,'decks');break;
  case 'bfpick':BF.did=d.d;BF.pick={};BF.stage='pick';addTab(d.l,'decks');break;
  case 'bfaddall':{const dk=listById(d.d);bfMerge(d.l,dk,bfRows(dk).map(r=>[r.k,r.want,r.n]));break}
  case 'bfgt':{const dk=listById(BF.did),r=bfRows(dk).find(x=>x.k===d.k);BF.pick[d.k]=BF.pick[d.k]?0:Math.max(1,r?r.want:1);const sc=$('#lqbody').scrollTop;addTab(FSL,'decks');$('#lqbody').scrollTop=sc;break}
  case 'bfgq':{BF.pick[d.k]=Math.max(0,(BF.pick[d.k]||0)+(+d.d));addTab(FSL,'decks');break}
  case 'bfselall':{bfRows(listById(BF.did)).forEach(r=>{if(r.want)BF.pick[r.k]=r.want});addTab(FSL,'decks');break}
  case 'bfpickadd':{const dk=listById(BF.did),rows=bfRows(dk);bfMerge(d.l,dk,Object.entries(BF.pick).filter(([k,q])=>q>0).map(([k,q])=>[k,q,(rows.find(r=>r.k===k)||{n:q}).n]));break}
  case 'bfov':{const o=BF.ov[+d.i];o.pick=+d.v;A.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===A));break}
  case 'bfovdone':{const L=listById(d.l);BF.ov.forEach(o=>{const x=L.cards[o.k];if(x){x.need=o.pick;x.have=Math.min(x.have,x.need)}});L.ts=Date.now();save();closeSheet('lq');BF.stage='builds';render(true);toast('List updated');break}
  case 'rmcard':{delete listById(d.l).cards[id];save();render(true);break}
  }});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const a=document.querySelectorAll('.sheetbg');if(a.length)dismissSheet(a[a.length-1])}if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&document.querySelector('.sheetbg[data-sheet="card"]')&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){e.preventDefault();cardNav(e.key==='ArrowRight'?1:-1)}});
let _sx=null;document.addEventListener('touchstart',e=>{_sx=e.target.closest&&e.target.closest('.sheetbg[data-sheet="card"] .cwrap')?e.touches[0].clientX:null},{passive:true});
document.addEventListener('touchend',e=>{if(_sx==null)return;const dx=e.changedTouches[0].clientX-_sx;_sx=null;if(Math.abs(dx)>50)cardNav(dx<0?1:-1)},{passive:true});
applyTheme();
/* extra arts from TCGplayer (daily job): listings that aren't official versions, plus TCGplayer's names for official alt arts */
let EXLAB={},EXNAME={},EXRAW=null;const VER0={};CARDS.forEach(c=>VER0[c.id]=c.ver.length);
const EXTRAS_URL=(location.hostname.endsWith('.github.io') && location.pathname.split('/')[1] ? 'https://raw.githubusercontent.com/'+location.hostname.slice(0,-10)+'/'+location.pathname.split('/')[1]+'/main/extras.json' : 'extras.json');
function applyExtras(X){if(!X||!X.x)return;EXRAW=X;
  EXLAB={};EXNAME=X.lab||{};const picked=new Set(Object.values(ST.tcgpick||{}).map(Number));
  for(const cid in X.x){if(!BY[cid])continue;X.x[cid].forEach(([pid,lab])=>{EXLAB[cid+'~t'+pid]=lab})}applyArts()}
loadAdded().then(()=>{if(!document.querySelector('.sheetbg'))render(true)});
try{applyExtras(JSON.parse(localStorage.getItem('skypiedia.extras')||'null'))}catch(e){}
(async()=>{try{const last=+(localStorage.getItem('skypiedia.extras.t')||0);if(EXRAW&&Date.now()-last<6*3600e3)return;
  const r=await fetch(EXTRAS_URL+'?d='+new Date().toISOString().slice(0,13),{cache:'no-store'});if(!r.ok)return;const j=await r.json();
  try{localStorage.setItem('skypiedia.extras',JSON.stringify(j));localStorage.setItem('skypiedia.extras.t',String(Date.now()))}catch(e){}
  applyExtras(j)}catch(e){}})();
/* remember where you are in this tab, so a refresh brings you back to the same screen */
function saveNav(){try{const sc=$('.screen',app());sessionStorage.setItem('skypiedia.nav',JSON.stringify({stack,S:SEARCH_SESSION?SEARCH_SESSION.S:S,ptgt:SEARCH_SESSION?SEARCH_SESSION.PTGT:PTGT,sc:sc?sc.scrollTop:0,shown:SEARCH_SESSION?SEARCH_SESSION.SHOWN:SHOWN,t:Date.now()}))}catch(e){}}
window.addEventListener('pagehide',saveNav);window.addEventListener('beforeunload',saveNav);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')saveNav()});
(()=>{let n=null;try{n=JSON.parse(sessionStorage.getItem('skypiedia.nav')||'null')}catch(e){}
  const ok=e=>e&&SCREENS[e.name]&&(!e.p||!e.p.id||listById(e.p.id)||BY[e.p.id]);
  if(n&&Array.isArray(n.stack)&&n.stack.length>1){const keep=[];for(const e of n.stack){if(!ok(e))break;keep.push(e)}
    if(keep.length>1){try{stack.push(...keep);if(n.S)S=n.S;if(n.ptgt&&listById(n.ptgt))PTGT=n.ptgt;render();
      if(n.shown&&typeof paintRows==='function'&&n.shown>SHOWN&&$('#rows')){SHOWN=n.shown;paintRows($('.screen',app()))}
      if(n.sc)[60,250,600,1200].forEach(ms=>setTimeout(()=>{const sc=$('.screen',app());if(sc&&Math.abs(sc.scrollTop-n.sc)>4)sc.scrollTop=n.sc},ms));return}catch(e){stack.length=0}}}
  go('home')})();

/* drag to move the theme photo */
let CROP=null;
let SCROP=null;
document.addEventListener('pointerdown',e=>{const bx=e.target.closest&&e.target.closest('#scrop');if(!bx)return;const t=customBase();const r=bx.getBoundingClientRect();SCROP={sx:e.clientX,sy:e.clientY,px:t.spx??50,py:t.spy??50,w:r.width,h:r.height,cur:{px:t.spx??50,py:t.spy??50}};try{bx.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{if(!SCROP)return;const k=1.6;const px=Math.max(0,Math.min(100,SCROP.px-(e.clientX-SCROP.sx)/SCROP.w*100*k)),py=Math.max(0,Math.min(100,SCROP.py-(e.clientY-SCROP.sy)/SCROP.h*100*k));SCROP.cur={px,py};const v=`${px}% ${py}%`;const cl=document.querySelector('#scrop .cl');if(cl)cl.style.setProperty('--bgpos',v);document.documentElement.style.setProperty('--spos',v)});
const endS=()=>{if(!SCROP)return;const c=SCROP.cur;SCROP=null;setTheme(ST.myTheme={...customBase(),spx:c.px,spy:c.py,id:'custom'})};
document.addEventListener('pointerup',endS);document.addEventListener('pointercancel',endS);
document.addEventListener('pointerdown',e=>{const bx=e.target.closest&&e.target.closest('#crop');if(!bx)return;const t=customBase();const r=bx.getBoundingClientRect();CROP={sx:e.clientX,sy:e.clientY,px:t.px??50,py:t.py??50,w:r.width,h:r.height,cur:{px:t.px??50,py:t.py??50}};try{bx.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{if(!CROP)return;const k=1.6;const px=Math.max(0,Math.min(100,CROP.px-(e.clientX-CROP.sx)/CROP.w*100*k)),py=Math.max(0,Math.min(100,CROP.py-(e.clientY-CROP.sy)/CROP.h*100*k));CROP.cur={px,py};const v=`${px}% ${py}%`;const cl=document.querySelector('.crop .cl');if(cl)cl.style.setProperty('--bgpos',v);document.documentElement.style.setProperty('--bgpos',v)});
const endCrop=()=>{if(!CROP)return;const c=CROP.cur;CROP=null;setTheme(ST.myTheme={...customBase(),px:c.px,py:c.py,id:'custom'})};
document.addEventListener('pointerup',endCrop);document.addEventListener('pointercancel',endCrop);

document.addEventListener('keydown',e=>{const t=e.target;if(e.key==='Backspace'&&t&&t.dataset&&t.dataset.in==='q'&&!t.value){const g=normalizeLogic(S);if(g.terms.length){e.preventDefault();removeLogic(S,g.terms.length-1);refreshSearch(true);return}}if(e.key==='Enter'&&t&&t.dataset&&t.dataset.in==='q'&&t.value.trim()){e.preventDefault();if(commitQuery())refreshSearch(true);return}if(e.key==='Enter'&&t){const m={avq:'avadd',avnq:'avnot',avtyped:'avtype'}[t.id];if(m){e.preventDefault();const b=($('#lqbody')||document).querySelector('[data-act='+m+']');if(b)b.click()}}if(e.key==='Enter'&&t&&t.id==='pnewname'){const b=document.querySelector('[data-act=pcreate]');if(b)b.click()}});
