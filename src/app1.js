/* Skypiedia — core, data, search */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CARDS=DATA.cards.map(r=>({id:r[0],name:r[1],cat:r[2],col:r[3],cost:r[4],power:r[5],counter:r[6],block:r[7],text:r[8],trig:r[9],types:r[10],attrs:r[11],has:r[12],alias:r[13],ver:r[14]}));
const BY={};CARDS.forEach(c=>{c.n=norm(c.name);c.an=c.alias.map(norm);c.tl=(c.text+' '+c.trig).toLowerCase();c.pe=pn(c.text);c.pt=pn(c.trig);BY[c.id]=c});
const VB={},VI={};CARDS.forEach(c=>c.ver.forEach(v=>{VB[v[0]]=c.id;VI[v[0]]=v}));const baseOf=k=>VB[k]||String(k).split('~')[0].split('@')[0].replace(/_[pr]\d+$/,'');
const tcgPid=k=>{const m=String(k).match(/~t(\d+)$/);return m?+m[1]:0};
/* normalised card text: "[On K.O.]" -> " on ko ", "-2000 power" -> " minus 2000 power " so players can type it loosely */
function pn(s){return ' '+String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\b([a-z])\.(?=[a-z]\b)/g,'$1').replace(/[−–]\s*(?=\d)/g,' minus ').replace(/\+/g,' plus ').replace(/(^|\s)-(?=\d)/g,'$1 minus ').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim()+' '}
function norm(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'')}
const STILL=new Set(DATA.still),BANNED=new Set(DATA.banned);
const PAIRS=[['EB05-001','OP13-001'],['EB05-001','OP01-002'],['OP07-115','EB04-058'],['OP11-040','OP11-067'],['OP11-040','OP08-069']];
const legal=c=>!BANNED.has(c.id)&&(c.block==null||c.block>=2||STILL.has(c.id));
const HEX={R:'#D92D20',Y:'#E8B400',G:'#2E9E5B',B:'#2F6FD6',P:'#8A4FC7',K:'#1D1D1F'};
const CNAME={R:'Red',B:'Blue',G:'Green',P:'Purple',Y:'Yellow',K:'Black'};
// Bandai blocks pictures shown inside other sites, so art goes through the Bounty Board card-img relay (same one the other builders use).
const IMG_BASE='https://ebsgqefxokkgihfjrvvh.supabase.co/functions/v1/card-img?id=';
const img=v=>{const p=tcgPid(v);return p?`https://tcgplayer-cdn.tcgplayer.com/product/${p}_200w.jpg`:IMG_BASE+encodeURIComponent(String(v).split('@')[0])};
const tcg=c=>'https://www.tcgplayer.com/search/one-piece-card-game/product?q='+encodeURIComponent(c.name+' '+c.id)+'&view=grid';
const colorNames=c=>c.col.split('').map(x=>CNAME[x]).join(' · ');
const COLOR_NAMES=Object.values(CNAME);
const colorCode=v=>Object.keys(CNAME).find(k=>CNAME[k].toLowerCase()===String(v).trim().toLowerCase()||k===String(v).trim().toUpperCase());
function quickParts(raw){
  const q=String(raw||'').trim(),colors=[];
  if(!q)return {colors,text:'',scope:'any',anyColor:false};
  const explicit=q.match(/^(name|text|effect|trigger|type|has|id):\s*(.+)$/i);
  if(explicit)return {colors,text:explicit[2].replace(/^"|"$/g,''),scope:explicit[1].toLowerCase(),anyColor:false};
  const exact=COLOR_NAMES.find(n=>n.toLowerCase()===q.toLowerCase());
  if(exact)return {colors:[colorCode(exact)],text:'',scope:'any',anyColor:false};
  const named=TYPES.some(t=>norm(t)===norm(q))||CARDS.some(c=>c.n===norm(q));
  if(named)return {colors,text:q,scope:'any',anyColor:false};
  const anyColor=/\bor\b/i.test(q);
  let rest=q.replace(/\bcolou?r\s*:\s*(red|blue|green|purple|yellow|black|[RBGPYK])\b/gi,(_,v)=>{const k=colorCode(v);if(k)colors.push(k);return ' '});
  rest=rest.replace(/\b(red|blue|green|purple|yellow|black)\b/gi,(_,v)=>{colors.push(colorCode(v));return ' '});
  if(colors.length)rest=rest.replace(/\b(?:and|or)\b/gi,' ').replace(/[,+/]+/g,' ');
  return {colors:[...new Set(colors)],text:rest.trim().replace(/\s+/g,' '),scope:'any',anyColor};
}
function quickTextHit(c,q,scope='any'){
  const n=norm(q),p=pn(q);if(!n)return true;
  const name=c.n.includes(n)||c.an.some(a=>a.includes(n));
  const id=norm(c.id).includes(n);
  const type=c.types.some(t=>norm(t).includes(n));
  const has=c.has.some(h=>norm(h)===n);
  if(scope==='name')return name;if(scope==='id')return id;if(scope==='type')return type;
  if(scope==='has')return has;if(scope==='effect')return c.pe.includes(p);if(scope==='trigger')return c.pt.includes(p);
  if(scope==='text')return c.pe.includes(p)||c.pt.includes(p);
  if(HAS.some(h=>norm(h)===n))return has;
  return name||id||type||has||c.pe.includes(p)||c.pt.includes(p);
}
function quickMatch(c,p){
  if(p.colors.length&&!(p.anyColor?p.colors.some(k=>c.col.includes(k)):p.colors.every(k=>c.col.includes(k))))return false;
  return quickTextHit(c,p.text,p.scope);
}
/* catalog for suggestions */
const TYPES=[...new Set(CARDS.flatMap(c=>c.types))].sort();
const ATTRS=[...new Set(CARDS.flatMap(c=>c.attrs))].sort();
const HAS=['Trigger','Rush','Blocker','Banish','Double Attack','Unblockable','On Play','When Attacking','On K.O.','Activate: Main','Main','Counter','End of Your Turn',"On Your Opponent's Attack"];
const CTYPES=['Character','Event','Stage','Leader'];
/* state */
let ST=null;try{ST=JSON.parse(localStorage.getItem('skypiedia.v1')||'null')}catch(e){}
ST=ST||{name:'',lists:[],tags:{},owned:{}};
let onSaved=null;
const save=()=>{try{localStorage.setItem('skypiedia.v1',JSON.stringify(ST))}catch(e){}if(onSaved)onSaved()};
const uid=()=>Math.random().toString(36).slice(2,9);
const today=()=>new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'});
/* search state */
const newX=()=>({ctypes:[],attrs:[],cmode:'any',dual:'any',trig:'any',sets:[],rars:[],not:[],ops:{}});
const newS=()=>({colors:[],cost:[0,10],power:null,counter:'any',legal:true,versions:false,groups:[{terms:[],ops:[]}],q:'',gi:0,nextOp:'and',nameQ:'',quick:'',quickCosts:[],addTo:null,tagTo:null,tab:'all',x:newX()});
const hasX=s=>{const x=s.x;return !!x&&(x.ctypes.length||x.attrs.length||x.cmode!=='any'||x.dual!=='any'||x.trig!=='any'||x.sets.length||x.rars.length||x.not.length)};
const RARS=[['Common','C'],['Uncommon','UC'],['Rare','R'],['SuperRare','SR'],['SecretRare','SEC'],['Special','SP'],['TreasureRare','TR'],['Promo','P'],['Leader','L']];
const SETS=[...new Set(CARDS.flatMap(c=>c.ver.map(v=>v[2])))].sort((a,b)=>{const k=x=>(/^OP-/.test(x)?0:/^EB/.test(x)?1:/^ST-/.test(x)?2:/^PRB/.test(x)?3:4)+x.replace(/\D/g,'').padStart(3,'0');return k(a)<k(b)?-1:1});
/* what a card DOES — patterns calibrated against the real card text */
const FX=[['draw','Draws cards',/draw \d+ cards?/i],['search','Looks at the top of your deck',/look at \d+ cards? from the top of your deck/i],['ko','K.O.s a Character',/k\.o\. up to \d+ of your opponent/i],['rest','Rests an opponent’s Character',/rest up to \d+ of your opponent/i],['bounce','Returns Characters to hand',/return (up to \d+ )?.{0,80}to the owner['’]s hand/i],['costdown','Gives −cost',/[−-]\d+ cost/i],['powerup','Gives +power',/\+\d{3,5} power/i],['powerdown','Gives −power',/[−-]\d{3,5} power/i],['donadd','Adds DON!! (ramp)',/add up to \d+ don!! card/i],['donminus','DON!! −N cost',/don!! [−-]\d/i],['playhand','Plays from hand',/play up to \d+ .{0,80}from your hand/i],['playtrash','Plays from trash',/play up to \d+ .{0,80}from your trash/i],['trashhand','Trashes cards from hand',/trash \d+ cards? from your hand/i],['trashdeck','Trashes from top of deck',/trash \d+ cards? from the top of your deck/i],['life','Touches Life cards',/life cards?|top of your life|your life/i],['noko','Can’t be K.O.’d',/cannot be k\.o\.['’]d|can['’]t be k\.o\.|not be k\.o\.['’]d/i],['unblock','Can’t be blocked',/cannot be blocked|can['’]t be blocked/i],['unlimited','Any number in a deck',/any number of (cards named|this card)|deck can have any number/i]];
const FXBY=Object.fromEntries(FX.map(f=>[f[0],f]));
let S=newS();
const WL={any:'Text',eff:'Effect text',trg:'Trigger text',name:'Name',type:'Type line'};
const termLabel=t=>t.k==='text'?(WL[t.w||'any']+({all:' has all of',anyw:' has any of'}[t.m]||' includes')):t.k==='mention'?({eff:'Effect mentions',trg:'Trigger mentions'}[t.w]||'Text mentions'):t.k==='fx'?({eff:'Effect does',trg:'Trigger does'}[t.w]||'Card does'):({name:'Name',type:'Type',has:'Has',attr:'Attribute',ctype:'Card type',color:'Color',id:'Card number',nameinc:'Name includes'}[t.k]);
const termVal=t=>(t.k==='text'||t.k==='nameinc')?'“'+t.v+'”':t.k==='mention'?'['+t.v+']':t.k==='fx'?(FXBY[t.v]||[0,t.v])[1]:t.v;
function textHit(c,t){
  const w=t.w||'any',m=t.m||'phrase',v=t.v;
  if(w==='name'||w==='type'){
    const hay=w==='name'?[c.n,...c.an]:c.types.map(norm);
    const ws=m==='phrase'?[norm(v)]:String(v).split(/\s+/).map(norm).filter(Boolean);if(!ws.length||!ws[0])return false;
    const one=x=>hay.some(h=>h.includes(x));
    return m==='anyw'?ws.some(one):m==='all'?ws.every(x=>w==='name'?hay.some(h=>h.includes(x)):one(x)):one(ws[0])}
  const f=w==='eff'?[c.pe]:w==='trg'?[c.pt]:[c.pe,c.pt];
  const qn=pn(v);if(qn.trim()==='')return false;
  if(m==='phrase')return f.some(h=>h.includes(qn));
  const ws=qn.trim().split(' ').map(x=>' '+x+' ');
  return m==='anyw'?ws.some(x=>f.some(h=>h.includes(x))):ws.every(x=>f.some(h=>h.includes(x)))}
const fields=(c,w)=>w==='eff'?[c.text]:w==='trg'?[c.trig]:[c.text,c.trig];
function termTest(t,c){
  const v=t.v,q=norm(v);
  switch(t.k){
    case 'type':return c.types.includes(v);
    case 'has':return c.has.includes(v);
    case 'attr':return c.attrs.includes(v);
    case 'ctype':return c.cat===v;
    case 'color':{const k=colorCode(v);return !!k&&c.col.includes(k)}
    case 'id':return norm(c.id).includes(q);
    case 'mention':return fields(c,t.w).some(f=>f.includes('['+v+']'));
    case 'fx':{const f=FXBY[v];return !!f&&fields(c,t.w).some(x=>f[2].test(x))}
    case 'text':return textHit(c,t);
    case 'nameinc':return c.n.includes(q)||c.an.some(a=>a.includes(q));
    case 'neg':return !termTest(t.of,c);
  }return false}
function baseFilter(c,s,qp){
  if(s.quick&& !quickMatch(c,qp||quickParts(s.quick)))return false;
  if(s.quickCosts&&s.quickCosts.length&&(c.cost==null||!s.quickCosts.includes(Math.min(10,c.cost))))return false;
  if(s.colors.length&&!c.col.split('').some(x=>s.colors.includes(x)))return false;
  if(s.legal&&!legal(c))return false;
  if(s.cost[0]>0||s.cost[1]<10){if(c.cost==null||c.cost<s.cost[0]||c.cost>s.cost[1])return false}
  if(s.power){if(c.power==null||c.power<s.power[0]||c.power>s.power[1])return false}
  if(s.counter!=='any'){if(s.counter===0?(c.counter||0)!==0:c.counter!==s.counter)return false}
  if(s.nameQ){const q=norm(s.nameQ);if(!(c.n.includes(q)||c.an.some(a=>a.includes(q))))return false}
  if(s.addTo){const L=ST.lists.find(l=>l.id===s.addTo);if(L&&L.type==='deck'&&c.cat==='Leader')return false}
  const x=s.x;if(x&&hasX(s)){
    if(x.ctypes.length&&!x.ctypes.includes(c.cat))return false;
    if(x.attrs.length&&!c.attrs.some(a=>x.attrs.includes(a)))return false;
    const cc=c.col.split('');
    if(x.dual==='mono'&&cc.length!==1)return false;if(x.dual==='multi'&&cc.length<2)return false;
    if(s.colors.length){if(x.cmode==='all'&&!s.colors.every(k=>cc.includes(k)))return false;if(x.cmode==='only'&&!(cc.length===s.colors.length&&cc.every(k=>s.colors.includes(k))))return false}
    if(x.trig==='yes'&&!c.trig)return false;if(x.trig==='no'&&c.trig)return false;
    if((x.sets.length||x.rars.length)&&!c.ver.some(v=>verOK(v,x)))return false;
    if(x.not.length&&x.not.some(t=>termTest(t,c)))return false}
  return true}
const verOK=(v,x)=>(!x.sets.length||x.sets.includes(v[2]))&&(!x.rars.length||x.rars.includes(v[1]));
function opAt(g,i){return (g.ops&&g.ops[i-1]||g.mode||'and')==='or'?'or':'and'}
function logicGroup(groups){
  const terms=[],ops=[];
  for(const g of groups||[]){for(let i=0;i<g.terms.length;i++){if(terms.length)ops.push(i===0?'or':opAt(g,i));terms.push(g.terms[i])}}
  return {terms,ops};
}
function normalizeLogic(s){s.groups=[logicGroup(s.groups)];s.gi=0;if(s.nextOp!=='or')s.nextOp='and';return s.groups[0]}
function andBranches(g){
  if(!g.terms.length)return [];
  const a=[[g.terms[0]]];for(let i=1;i<g.terms.length;i++){if(opAt(g,i)==='or')a.push([]);a[a.length-1].push(g.terms[i])}return a
}
function groupTest(g,c){const a=andBranches(g);return !a.length||a.some(ts=>ts.every(t=>termTest(t,c)))}
function appendLogic(s,t,op){
  const g=normalizeLogic(s);if(g.terms.length)g.ops.push((op||s.nextOp)==='or'?'or':'and');g.terms.push(t);s.nextOp='and';s.tab='all';return g
}
function removeLogic(s,i){
  const g=normalizeLogic(s),n=g.terms.length;if(i<0||i>=n)return;
  if(i>0&&i<n-1){const merged=g.ops[i-1]==='or'||g.ops[i]==='or'?'or':'and';g.ops.splice(i-1,2,merged)}
  else if(g.ops.length)g.ops.splice(i===0?0:i-1,1);
  g.terms.splice(i,1);s.nextOp='and';s.tab='all'
}
function toggleLogic(s,t){const g=normalizeLogic(s),i=g.terms.findIndex(x=>[x.k,x.v,x.w||'',x.m||''].join('|')===[t.k,t.v,t.w||'',t.m||''].join('|'));if(i>=0)removeLogic(s,i);else appendLogic(s,t)}
function logicText(g){const a=andBranches(g);return a.map(ts=>{const r=ts.map(t=>termLabel(t)+': '+termVal(t)).join(' AND ');return a.length>1&&ts.length>1?'('+r+')':r}).join(' OR ')}
function inferTerm(raw){
  let v=raw.trim();if(!v)return null;
  const explicit=v.match(/^(color|colour|type|has|attr|attribute|card|kind|name|text|effect|trigger|mention|id|does):\s*(.+)$/i);
  const unquote=x=>x.replace(/^"|"$/g,'').trim();
  const find=(list,q)=>list.find(x=>norm(x)===norm(q))||list.find(x=>norm(x).startsWith(norm(q)));
  if(explicit){
    const k=explicit[1].toLowerCase();v=unquote(explicit[2]);if(!v)return null;
    if(k==='color'||k==='colour'){const c=colorCode(v);return c?{k:'color',v:CNAME[c]}:null}
    if(k==='type'||k==='has'||k==='attr'||k==='attribute'||k==='card'||k==='kind'||k==='mention'){
      const key={type:'type',has:'has',attr:'attr',attribute:'attr',card:'ctype',kind:'ctype',mention:'mention'}[k],list={type:TYPES,has:HAS,attr:ATTRS,ctype:CTYPES,mention:HAS}[key],val=find(list,v);return val?{k:key,v:val}:null
    }
    if(k==='id')return {k:'id',v};
    if(k==='name')return {k:'nameinc',v};
    if(k==='does'){const f=FX.find(f=>f[0]===v.toLowerCase()||norm(f[1])===norm(v));return f?{k:'fx',v:f[0]}:null}
    return {k:'text',v,w:{text:'any',effect:'eff',trigger:'trg'}[k],m:'phrase'}
  }
  const quoted=v.startsWith('"')&&v.endsWith('"');v=unquote(v);
  if(quoted)return {k:'text',v};
  const exact=list=>list.find(x=>norm(x)===norm(v));
  const c=COLOR_NAMES.find(x=>x.toLowerCase()===v.toLowerCase());if(c)return {k:'color',v:c};
  const t=exact(TYPES);if(t)return {k:'type',v:t};
  const h=exact(HAS);if(h)return {k:'has',v:h};
  const ct=exact(CTYPES);if(ct)return {k:'ctype',v:ct};
  const at=exact(ATTRS);if(at)return {k:'attr',v:at};
  if(/^(?:OP|ST|EB|PRB|P)[\s-]?\d+(?:-\d+)?$/i.test(v))return {k:'id',v};
  const first=suggest(v).flatMap(g=>g.items)[0];return first||{k:'text',v};
}
function parseExpression(raw){
  const txt=String(raw||'').trim();if(!txt)return {terms:[],ops:[],leading:null,error:''};
  let rest=txt,leading=null;
  const lead=rest.match(/^(and|or)\b\s*/i);if(lead){leading=lead[1].toLowerCase();rest=rest.slice(lead[0].length)}
  if(!rest)return {terms:[],ops:[],leading,error:''};
  const exact=TYPES.some(v=>v.toLowerCase()===rest.toLowerCase())||CARDS.some(c=>c.name.toLowerCase()===rest.toLowerCase());
  const tokens=[];let buf='',quoted=false;
  if(exact){tokens.push(rest)}else{
    for(let i=0;i<rest.length;){
      const ch=rest[i];if(ch==='"'&&(i===0||rest[i-1]!=='\\')){quoted=!quoted;buf+=ch;i++;continue}
      if(!quoted&&(i===0||/\s/.test(rest[i-1]))){const m=rest.slice(i).match(/^(and|or|with(?:\s+(?:a|an|the))?)(?=\s|$)/i);if(m){tokens.push(buf.trim(),m[1].toLowerCase()==='or'?'or':'and');buf='';i+=m[0].length;continue}}
      buf+=ch;i++
    }tokens.push(buf.trim())
  }
  if(quoted)return {terms:[],ops:[],leading,error:'Close the quotation mark first.'};
  const terms=[],ops=[];
  for(let i=0;i<tokens.length;i+=2){const t=inferTerm(tokens[i]);if(!t)return {terms:[],ops:[],leading,error:'Complete each search term before AND or OR.'};if(i)ops.push(tokens[i-1]);terms.push(t)}
  return {terms,ops,leading,error:''}
}
function addExpression(s,parsed){if(parsed.error)return false;const g=normalizeLogic(s);if(!parsed.terms.length){if(parsed.leading)s.nextOp=parsed.leading;s.q='';return true}
  parsed.terms.forEach((t,i)=>appendLogic(s,t,i?parsed.ops[i-1]:(parsed.leading||s.nextOp)));s.q='';return true}
function previewSearch(s){if(!s.q||!s.q.trim())return s;const p=parseExpression(s.q);if(p.error||!p.terms.length)return s;const x={...s,groups:[logicGroup(s.groups)]};addExpression(x,p);return x}

const CORD={R:0,Y:1,G:2,B:3,P:4,K:5};
const SORTS=[['cost','Cost'],['colorcost','Color'],['powerup','Power, low to high'],['powerdn','Power, high to low']];
function sortCards(list){
  const mode=(ST&&ST.sort)||'cost';
  const ck=c=>[...c.col].map(x=>CORD[x]??9);
  const cc=(a,b)=>{const x=ck(a),y=ck(b);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]??-1)-(y[i]??-1);if(d)return d}return 0};
  const co=(a,b)=>(a.cost??-1)-(b.cost??-1);
  const pw=dir=>(a,b)=>{const x=a.power,y=b.power;if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return dir*(x-y)};
  const nm=(a,b)=>a.name<b.name?-1:a.name>b.name?1:0;
  const cmp={colorcost:[cc,co],cost:[co,cc],powerup:[pw(1),cc,co],powerdn:[pw(-1),cc,co]}[mode]||[cc,co];
  return list.slice().sort((a,b)=>{for(const f of cmp){const d=f(a,b);if(d)return d}return nm(a,b)})}
function runSearch(s){
  const used=s.groups.filter(g=>g.terms.length).map(g=>andBranches(g)),qp=s.quick?quickParts(s.quick):null;
  const out=[];
  for(const c of CARDS){
    if(!baseFilter(c,s,qp))continue;
    if(used.length&&!used.some(a=>a.some(ts=>ts.every(t=>termTest(t,c)))))continue;
    out.push(c)}
  return sortCards(out)}
function expand(list,s){
  const f=s.x&&(s.x.sets.length||s.x.rars.length);
  const vs=c=>{const a=f?c.ver.filter(v=>verOK(v,s.x)):c.ver;return a.length?a:c.ver};
  if(!s.versions)return list.map(c=>{const v=vs(c)[0];return {c,v:v[0],vl:f?(v[1]+' · '+v[2]):''}});
  const o=[];list.forEach(c=>vs(c).forEach((v,i)=>o.push({c,v:v[0],vl:(i||f)?(v[1]+' · '+v[2]):''})));return o}
function readsAs(s){
  const parts=[];
  if(s.colors.length)parts.push(s.colors.map(x=>CNAME[x]).join(' or '));
  if(s.quick)parts.push('quick search: “'+s.quick+'”');
  if(s.quickCosts&&s.quickCosts.length)parts.push('cost '+s.quickCosts.slice().sort((a,b)=>a-b).join(' or '));
  parts.push(s.legal?'Legal cards':'All cards');
  if(s.cost[0]>0||s.cost[1]<10)parts.push('cost '+(s.cost[0]===s.cost[1]?s.cost[0]:s.cost[0]+'–'+s.cost[1]));
  if(s.power)parts.push('power '+(s.power[0]===s.power[1]?s.power[0]:s.power[0]+'–'+s.power[1]));
  if(s.counter!=='any')parts.push('counter '+(s.counter||'none'));
  const x=s.x;if(x&&hasX(s)){
    if(x.ctypes.length)parts.push(x.ctypes.join('/')+'s only');
    if(x.attrs.length)parts.push(x.attrs.join('/')+' attribute');
    if(x.dual==='mono')parts.push('one color');if(x.dual==='multi')parts.push('two colors');
    if(x.cmode==='all'&&s.colors.length>1)parts.push('all of those colors');if(x.cmode==='only'&&s.colors.length)parts.push('only those colors');
    if(x.trig==='yes')parts.push('has a [Trigger]');if(x.trig==='no')parts.push('no [Trigger]');
    if(x.sets.length)parts.push('from '+x.sets.join(', '));
    if(x.rars.length)parts.push(x.rars.map(r=>(RARS.find(a=>a[0]===r)||[0,r])[1]).join('/')+' printings')}
  const g=logicGroup(s.groups);
  let r=parts.join(', ');
  if(g.terms.length)r+=' where '+logicText(g);
  if(x&&x.not.length)r+=' — leaving out '+x.not.map(t=>termLabel(t).toLowerCase()+' '+termVal(t)).join(', ');
  return r}
/* suggestions */
function suggest(q){
  const w=q.toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)return[];
  const nq=norm(q);
  const m=(l,nl)=>{const lw=l.toLowerCase().split(/[\s:.]+/);if(w.every(x=>lw.some(y=>y.startsWith(x))))return true;
    nl=nl||norm(l);return nq.length>=3?nl.includes(nq):nl.startsWith(nq)};
  const out=[];
  const cq=q.trim().replace(/^colou?r\s*:\s*/i,'');
  const cm=COLOR_NAMES.filter(n=>n.toLowerCase().startsWith(cq.toLowerCase()));
  if(cq&&cm.length)out.push({h:'Color',items:cm.map(v=>({k:'color',v}))});
  if(/^colou?r\s*:/i.test(q))return out;
  const add=(k,list,h)=>{const it=list.filter(x=>m(x)).slice(0,3);if(it.length)out.push({h,items:it.map(v=>({k,v}))})};
  /* card names first: a name hit should outrank a type/ability hit */
  const seen=new Set(),names=[];
  for(const c of CARDS){if(names.length>=3)break;if(m(c.name,c.n)&&!seen.has(c.name)){seen.add(c.name);names.push(c.name)}}
  if(names.length)out.push({h:'Card name',items:[{k:'nameinc',v:q},...names.filter(n=>n.toLowerCase()!==q.trim().toLowerCase()).slice(0,2).map(v=>({k:'nameinc',v}))]});
  add('type',TYPES,'Type');add('has',HAS,'Has');add('attr',ATTRS,'Attribute');add('ctype',CTYPES,'Card type');
  add('mention',HAS,'Text mentions');
  if(nq.length>=3){const strong=g=>g.items.some(i=>norm(i.v).includes(nq));['Attribute','Type','Has'].forEach(h=>{const i=out.findIndex(g=>g.h===h);if(i>0&&strong(out[i])){const[g]=out.splice(i,1);out.unshift(g)}})}
  if(cm.some(n=>n.toLowerCase()===cq.toLowerCase())){const i=out.findIndex(g=>g.h==='Color');if(i>0)out.unshift(out.splice(i,1)[0])}
  out.push({h:names.length?'Search the card text':'Search the card text or name',items:names.length?[{k:'text',v:q}]:[{k:'text',v:q},{k:'nameinc',v:q}]});
  return out}
/* nav */
const stack=[];
function go(name,p={},replace){
  if(replace)stack.pop();
  stack.push({name,p});render()}
function back(){if(stack.length>1){const t=stack.pop();render();if(t.p&&t.p.snap)restoreSnap(t.p.snap)}}
/* keep the browser's back button and swipe-back in step with the app's screens */
let HIGN=0;
function syncHist(){try{const st=history.state,d=st&&st.sky?st.d:0;
  if(!d){history.replaceState({sky:1,d:1},'');for(let i=2;i<=stack.length;i++)history.pushState({sky:1,d:i},'');return}
  if(d===stack.length)return;
  if(d<stack.length){for(let i=d+1;i<=stack.length;i++)history.pushState({sky:1,d:i},'')}
  else{HIGN++;history.go(stack.length-d)}}catch(e){}}
window.addEventListener('popstate',e=>{if(HIGN>0){HIGN--;return}
  const d=e.state&&e.state.sky?e.state.d:1;
  const sh=document.querySelectorAll('.sheetbg');
  if(sh.length&&d<stack.length){dismissSheet(sh[sh.length-1]);history.pushState({sky:1,d:stack.length},'');return}
  if(d<stack.length){let t=null;while(stack.length>Math.max(1,d))t=stack.pop();render();if(t&&t.p&&t.p.snap)restoreSnap(t.p.snap)}
  else if(d>stack.length){try{history.replaceState({sky:1,d:stack.length},'')}catch(_){}}});
/* tapping a tag on a card opens a new search; keep what you were doing so Back returns to the same place */
function takeSnap(){const sc=$('.screen',app());return{S:JSON.parse(JSON.stringify(S)),sc:sc?sc.scrollTop:0,shown:SHOWN,card:CURCARD,seq:CARDSEQ,si:CSI,ptgt:PTGT}}
function restoreSnap(n){
  S=n.S;render();SHOWN=n.shown||60;
  const scr=$('.screen',app());if(scr&&$('#rows',scr))paintRows(scr);
  if(scr)scr.scrollTop=n.sc;
  if(n.card){CARDSEQ=n.seq;CSI=n.si;PTGT=n.ptgt;cardPopup(n.card.id,n.card.v,n.card.ctx)}}
function toast(t){const d=document.createElement('div');d.className='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),1600)}
