/* ---- accounts, sync, shared themes (Supabase: Bounty Board project, tables prefixed sky_) ---- */
const SB_URL='https://ebsgqefxokkgihfjrvvh.supabase.co',SB_KEY='sb_publishable_NW0xhb1zRJ4DNj-zLc80xg_9AnJaZGK';
/* Dec 8 2026: moved from the "Deck Lab" Supabase project to "Bounty Board". Old logins don't carry over; photos get copied by the admin on first sign-in. */
const OLD_SB='https://zibtxtcuexvrtjarqujp.supabase.co',OLD_PHOTOS=OLD_SB+'/storage/v1/object/public/sky-themes/',NEW_PHOTOS=SB_URL+'/storage/v1/object/public/sky-themes/';
let AUTH=null;try{AUTH=JSON.parse(localStorage.getItem('skypiedia.auth')||'null')}catch(e){}
if(AUTH&&AUTH.sb!==SB_URL){AUTH=null;try{localStorage.removeItem('skypiedia.auth')}catch(e){}}
if(!AUTH&&localStorage.getItem('skypiedia.v1')&&!localStorage.getItem('skypiedia.movedsync')){ST.syncedAt=null;ST.dirty=true}
try{localStorage.setItem('skypiedia.movedsync','1')}catch(e){}
try{const j=JSON.stringify(ST);if(j.includes(OLD_PHOTOS))Object.assign(ST,JSON.parse(j.split(OLD_PHOTOS).join(NEW_PHOTOS)));localStorage.setItem('skypiedia.v1',JSON.stringify(ST));
  const v=localStorage.getItem('skypiedia.deftheme');if(v&&v.includes(OLD_PHOTOS))localStorage.setItem('skypiedia.deftheme',v.split(OLD_PHOTOS).join(NEW_PHOTOS))}catch(e){}
let DEFID=null,ISADMIN=false,SYNCMSG='',DBTHEMES=[],BUSY=false,SYNCERR=false;
const saveAuth=()=>{try{if(AUTH)AUTH.sb=SB_URL;localStorage.setItem('skypiedia.auth',JSON.stringify(AUTH))}catch(e){}};
const nowS=()=>Math.floor(Date.now()/1000);
const niceErr=m=>{m=String(m||'');
  if(/invalid login/i.test(m))return 'That email and password don’t match.';
  if(/already registered|already been registered/i.test(m))return 'That email already has an account. Try Sign in.';
  if(/password/i.test(m)&&/6|short|weak/i.test(m))return 'Use a password with at least 6 characters.';
  if(/email not confirmed/i.test(m))return 'Check your email and tap the confirmation link first.';
  if(/rate limit|too many/i.test(m))return 'Too many tries. Wait a minute and try again.';
  if(/failed to fetch|network/i.test(m))return 'Couldn’t reach the server. Check your connection.';
  return m||'Something went wrong.'};
async function refreshAuth(){
  if(!AUTH)return false;if(AUTH.exp>nowS()+60)return true;
  try{const r=await fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:AUTH.refresh})});
    const j=await r.json();if(!r.ok||!j.access_token){if(r.status>=400&&r.status<500){AUTH=null;saveAuth()}return false}
    AUTH={access:j.access_token,refresh:j.refresh_token,exp:nowS()+(j.expires_in||3600),user:{id:j.user.id,email:j.user.email}};saveAuth();return true}catch(e){return false}}
async function sbf(path,o={}){
  if(AUTH)await refreshAuth();
  const h={apikey:SB_KEY,Authorization:'Bearer '+(AUTH?AUTH.access:SB_KEY),...(o.headers||{})};
  if(o.json!==undefined){h['Content-Type']='application/json';o.body=JSON.stringify(o.json)}
  const r=await fetch(SB_URL+path,{method:o.method||'GET',headers:h,body:o.body});
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error((j&&(j.msg||j.message||j.error_description||j.error))||('Error '+r.status));
  return j}
async function authCall(kind,email,pw){
  const url=kind==='up'?'/auth/v1/signup':'/auth/v1/token?grant_type=password';
  const r=await fetch(SB_URL+url,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({email,password:pw})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.msg||j.message||j.error_description||j.error||'Error '+r.status);
  if(!j.access_token)return 'confirm';
  AUTH={access:j.access_token,refresh:j.refresh_token,exp:nowS()+(j.expires_in||3600),user:{id:j.user.id,email:j.user.email}};saveAuth();return 'ok'}
/* ---- sync ---- */
const SYNCKEYS=['name','lists','tags','owned','theme','myTheme','tcgpick','myarts'];
function mergeState(L,C){
  const out={...L};
  const byId={};(C.lists||[]).forEach(l=>byId[l.id]=l);
  const lists=[...(L.lists||[])].map(l=>{const c=byId[l.id];delete byId[l.id];return c&&(c.ts||0)>(l.ts||0)?c:l});
  Object.values(byId).forEach(l=>lists.push(l));out.lists=lists;
  const tags={...(C.tags||{})};for(const k in (L.tags||{}))tags[k]=[...new Set([...(tags[k]||[]),...L.tags[k]])];out.tags=tags;
  const ow={...(C.owned||{})};for(const k in (L.owned||{}))ow[k]=Math.max(ow[k]||0,L.owned[k]);out.owned=ow;
  out.tcgpick={...(C.tcgpick||{}),...(L.tcgpick||{})};const ma={};[C.myarts||{},L.myarts||{}].forEach(src=>Object.entries(src).forEach(([cid,arr])=>{const t=ma[cid]=ma[cid]||[];arr.forEach(a=>{if(!t.some(b=>+b[0]===+a[0]))t.push(a)})}));out.myarts=ma;out.name=L.name||C.name||'';out.theme=L.theme||C.theme;out.myTheme=L.myTheme||C.myTheme;return out}
const pick=s=>{const o={};SYNCKEYS.forEach(k=>{if(s[k]!==undefined)o[k]=s[k]});return o};
async function pushState(){
  if(!AUTH)return;const at=new Date().toISOString();
  await sbf('/rest/v1/sky_state?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},json:{user_id:AUTH.user.id,data:pick(ST),updated_at:at}});
  ST.dirty=false;ST.syncedAt=at;try{localStorage.setItem('skypiedia.v1',JSON.stringify(ST))}catch(e){}SYNCMSG='Synced just now';SYNCERR=false;updateChips()}
async function syncNow(first){
  if(!AUTH||BUSY)return;BUSY=true;updateChips();
  try{
    const rows=await sbf('/rest/v1/sky_state?select=data,updated_at&user_id=eq.'+AUTH.user.id);
    const cloud=rows[0];
    if(!cloud){await pushState()}
    else if(first||!ST.syncedAt){Object.assign(ST,mergeState(ST,cloud.data||{}));await pushState();applyTheme()}
    else if(ST.dirty){await pushState()}
    else if(new Date(cloud.updated_at)>new Date(ST.syncedAt)){Object.assign(ST,cloud.data||{});ST.syncedAt=cloud.updated_at;save0();applyTheme();SYNCMSG='Synced just now'}
    else SYNCMSG='Synced just now';
    try{const a=await sbf('/rest/v1/sky_admins?select=user_id');ISADMIN=a.length>0}catch(e){ISADMIN=false}
    if(ISADMIN){setTimeout(movePhotos,800);setTimeout(ensureOgImage,1500)}
  }catch(e){SYNCMSG='Couldn’t sync: '+niceErr(e.message);SYNCERR=true}
  BUSY=false;updateChips();const s=document.querySelector('.screen');if(s&&['account','home','lists','settings','theme'].includes(stack[stack.length-1].name))render(true)}
const save0=()=>{try{localStorage.setItem('skypiedia.v1',JSON.stringify(ST))}catch(e){}};
let pushT=null;
function syncChip(){
  let k,t;
  if(!AUTH){k='local';t='This device'}
  else if(SYNCERR){k='err';t='Retry sync'}
  else if(ST.dirty||BUSY){k='busy';t='Saving…'}
  else{k='ok';t='Saved'}
  const ic={local:'💾',err:'⚠',busy:'⟳',ok:'✓'}[k];
  return `<button class="syncchip ${k}" data-act="${k==='err'?'syncnow':k==='local'?'account':'syncinfo'}"><i>${ic}</i> ${t}</button>`}
function updateChips(){const h=syncChip();document.querySelectorAll('.syncchip').forEach(e=>e.outerHTML=h)}
onSaved=()=>{updateChips();if(!AUTH)return;ST.dirty=true;SYNCERR=false;updateChips();clearTimeout(pushT);pushT=setTimeout(()=>{pushState().catch(e=>{SYNCMSG='Couldn’t sync: '+niceErr(e.message);SYNCERR=true;updateChips()})},1500)};
/* ---- shared themes ---- */
async function loadDbThemes(){
  try{const rows=await sbf('/rest/v1/sky_themes?select=id,name,spec&is_builtin=eq.true&order=created_at');
    DBTHEMES=rows.map(r=>({id:'db-'+r.id,dbid:r.id,name:r.name,...r.spec}));
    const s=document.querySelector('.screen');if(s&&stack[stack.length-1].name==='theme')render(true)}catch(e){}}
async function loadDefaultTheme(){
  try{const rows=await sbf('/rest/v1/sky_settings?select=value&key=eq.default_theme');
    if(rows[0]&&rows[0].value&&rows[0].value.spec){const v=rows[0].value;DEFID=v.id||null;DEFTHEME={id:'site',name:v.name||'Site default',...v.spec};try{localStorage.setItem('skypiedia.deftheme',JSON.stringify(DEFTHEME))}catch(e){}
      if(!ST.theme)applyTheme()}
    else{DEFID=null;DEFTHEME=null;try{localStorage.removeItem('skypiedia.deftheme')}catch(e){};if(!ST.theme)applyTheme()}}catch(e){}}
/* link preview: a 1200x630 picture of the site default background, saved at one fixed address */
async function makeOgImage(spec,forId){
  const W=1200,H=630,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const cols=String(spec.bg||'#335').match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g)||['#335'];const gr=g.createLinearGradient(0,0,W,H);cols.forEach((x,i)=>gr.addColorStop(cols.length>1?i/(cols.length-1):0,x));g.fillStyle=gr;g.fillRect(0,0,W,H);
  if(spec.img){await new Promise((ok,no)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{const z=spec.zoom||1,k=Math.max(W/im.width,H/im.height)*z,w=im.width*k,h=im.height*k,px=(spec.px??50)/100,py=(spec.py??50)/100;g.drawImage(im,(W-w)*px,(H-h)*py,w,h);ok()};im.onerror=no;im.src=spec.img+(spec.img.includes('?')?'&':'?')+'og=1'})}
  if(spec.dim){g.fillStyle=`rgba(0,0,0,${spec.dim})`;g.fillRect(0,0,W,H)}
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));await refreshAuth();
  const r=await fetch(`${SB_URL}/storage/v1/object/sky-themes/og-default.jpg`,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+AUTH.access,'Content-Type':'image/jpeg','x-upsert':'true','cache-control':'max-age=300'},body:blob});
  if(!r.ok)throw new Error('Preview image upload failed');
  await sbf('/rest/v1/sky_settings?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},json:{key:'og_image',value:{for:forId,at:new Date().toISOString()},updated_at:new Date().toISOString()}})}
const OLD_FILES=['1796360794451-82oz2.jpg','1796364041625-9pfbc.jpg','1796620324391-3wegs.jpg','1796620324884-p56f4f.jpg','1796620358234-pvo4lo.jpg','1796620543165-p4oast.jpg','1796620597699-ppglu4.jpg','1796620611549-plf713.jpg','1796620643332-pay188.jpg','1796621554918-jrqc1.jpg','1796621555334-pdyxo7.jpg','1796654620549-skghb.jpg','1796654621000-pyp2ea.jpg','1796654949248-p5xhki.jpg','1796655789447-ptxtj8.jpg','1796656114878-pz4rhk.png','og-default.jpg'];
async function movePhotos(){if(!ISADMIN)return;try{if(localStorage.getItem('skypiedia.moved')==='1')return}catch(e){}
  let ok=0,fail=0;await refreshAuth();
  for(const f of OLD_FILES){try{const h=await fetch(NEW_PHOTOS+f,{method:'HEAD',cache:'no-store'});if(h.ok){ok++;continue}
      const r=await fetch(OLD_PHOTOS+f,{cache:'no-store'});if(!r.ok){fail++;continue}const b=await r.blob();
      const u=await fetch(`${SB_URL}/storage/v1/object/sky-themes/${f}`,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+AUTH.access,'Content-Type':b.type||'image/jpeg','x-upsert':'true'},body:b});if(u.ok)ok++;else fail++}catch(e){fail++}}
  try{const th=await sbf('/rest/v1/sky_themes?select=id,spec&is_builtin=eq.true');for(const t of th){const j=JSON.stringify(t.spec);if(j.includes(OLD_PHOTOS))await sbf('/rest/v1/sky_themes?id=eq.'+t.id,{method:'PATCH',json:{spec:JSON.parse(j.split(OLD_PHOTOS).join(NEW_PHOTOS))}})}
    const st=await sbf('/rest/v1/sky_settings?select=key,value');for(const x of st){const j=JSON.stringify(x.value);if(j.includes(OLD_PHOTOS))await sbf('/rest/v1/sky_settings?key=eq.'+x.key,{method:'PATCH',json:{value:JSON.parse(j.split(OLD_PHOTOS).join(NEW_PHOTOS))}})}}catch(e){fail++}
  if(!fail){try{localStorage.setItem('skypiedia.moved','1')}catch(e){}toast('Theme photos moved over ✓')}else toast('Moved '+ok+' photos · '+fail+' to retry next time')}
async function ensureOgImage(){if(!ISADMIN||!DEFTHEME)return;try{const r=await sbf('/rest/v1/sky_settings?select=value&key=eq.og_image');const v=r[0]&&r[0].value;if(v&&v.for===DEFID)return;const {id,name,...spec}=DEFTHEME;await makeOgImage(spec,DEFID)}catch(e){}}
async function setDefaultTheme(dbid){
  const t=DBTHEMES.find(x=>x.dbid===dbid)||THEMES.find(x=>x.id===dbid);if(!t)return;
  const {id,dbid:_d,name,...spec}=t;
  await sbf('/rest/v1/sky_settings?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},json:{key:'default_theme',value:{id:dbid,name,spec},updated_at:new Date().toISOString()}});
  await loadDefaultTheme();toast('Now the default for everyone');render(true);
  try{await makeOgImage(spec,dbid);toast('Default set · link preview updated')}catch(e){toast('Default set · link preview didn’t update ('+e.message+')')}}
async function themeSpec(t){
  const spec={dim:t.dim,px:t.px??50,py:t.py??50,zoom:t.zoom||1,panel:t.panel,op:t.op,text:t.text,textc:t.textc||null,mutedc:t.mutedc||null,accent:t.accent,bg:(t.img?'#444':t.bg)};
  if(t.img&&/^https?:/.test(t.img))spec.img=t.img;
  else if(t.img){
    const blob=await (await fetch(t.img)).blob();const path=`${Date.now()}-${Math.random().toString(36).slice(2,7)}.jpg`;
    await refreshAuth();
    const r=await fetch(`${SB_URL}/storage/v1/object/sky-themes/${path}`,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+AUTH.access,'Content-Type':'image/jpeg'},body:blob});
    if(!r.ok)throw new Error('Photo upload failed');
    spec.img=`${SB_URL}/storage/v1/object/public/sky-themes/${path}`}
  if(t.simg&&/^https?:/.test(t.simg))spec.simg=t.simg;
  else if(t.simg){const blob=await (await fetch(t.simg)).blob();const png=blob.type==='image/png';const path=`${Date.now()}-p${Math.random().toString(36).slice(2,7)}.${png?'png':'jpg'}`;await refreshAuth();
    const r=await fetch(`${SB_URL}/storage/v1/object/sky-themes/${path}`,{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+AUTH.access,'Content-Type':png?'image/png':'image/jpeg'},body:blob});if(!r.ok)throw new Error('Pop-up photo upload failed');spec.simg=`${SB_URL}/storage/v1/object/public/sky-themes/${path}`}
  if(t.simg){spec.sov=t.sov??.72;spec.spx=t.spx??50;spec.spy=t.spy??50;spec.sblur=t.sblur||0}
  if(t.sstyle==='overlay'){spec.sstyle='overlay';spec.scol=t.scol||rgbHex(t.panel);spec.sstr=t.sstr??.18}
  return spec}
async function publishTheme(name,updateId){
  const t=customBase();if(!name||!name.trim()){toast('Give it a name first');return}
  const nm=name.trim().slice(0,40);const spec=await themeSpec(t);
  if(updateId){
    await sbf('/rest/v1/sky_themes?id=eq.'+updateId,{method:'PATCH',headers:{Prefer:'return=minimal'},json:{name:nm,spec}});
    if(DEFID===updateId)await sbf('/rest/v1/sky_settings?on_conflict=key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},json:{key:'default_theme',value:{id:updateId,name:nm,spec},updated_at:new Date().toISOString()}});
    ST.myTheme={...t,img:spec.img||t.img,srcDb:updateId,srcName:nm};save();
    await loadDbThemes();if(DEFID===updateId)await loadDefaultTheme();toast('Changes saved for everyone');render(true);return}
  const rows=await sbf('/rest/v1/sky_themes',{method:'POST',headers:{Prefer:'return=representation'},json:{owner:AUTH.user.id,is_builtin:true,name:nm,spec}});
  if(rows&&rows[0]){ST.myTheme={...t,img:spec.img||t.img,srcDb:rows[0].id,srcName:nm};save()}
  await loadDbThemes();toast('Published for everyone');render(true)}
function editDbTheme(dbid){
  const x=DBTHEMES.find(q=>q.dbid===dbid);if(!x)return;
  const {id,dbid:_d,name,...spec}=x;
  const t={...spec,id:'custom',name:'My theme',srcDb:dbid,srcName:name};
  ST.myTheme=t;setTheme(t);toast('Editing “'+name+'”');render(true)}
async function deleteTheme(dbid){await sbf('/rest/v1/sky_themes?id=eq.'+dbid,{method:'DELETE'});await loadDbThemes();toast('Removed')}
/* ---- account screen ---- */
let AUTHMSG='';
SCREENS.account=()=>{
  if(AUTH)return `<div class="top"><button class="back" data-act="back">‹</button><h1>Account</h1></div><div class="pad mt">
   <div class="cell" style="cursor:default"><span>Signed in as</span><span class="v">${esc(AUTH.user.email)}</span></div>
   <div class="cell" style="cursor:default"><span>Sync</span><span class="v">${esc(SYNCMSG||'…')}</span></div>
   ${ISADMIN?'<div class="cell" style="cursor:default"><span>Role</span><span class="v">Admin</span></div><div class="cell" data-act="artreqs"><span>Art requests</span><span class="v">Review ›</span></div>':''}
   <div class="acts mt"><button class="btn" data-act="syncnow">Sync now</button><button class="btn sec" data-act="signout">Sign out</button></div>
   <div class="hint mt">Your lists, owned cards and theme save to this account and follow you to any device.</div></div>`;
  return `<div class="top"><button class="back" data-act="back">‹</button><h1>Sign in</h1></div><div class="pad mt">
   <div class="hint">Optional. Everything works without an account. Signing in saves your lists, owned cards and theme to the cloud so they follow you to any device.</div>
   <label class="inp plain mt"><input id="aem" type="email" autocomplete="email" placeholder="Email"></label>
   <label class="inp plain mt"><input id="apw" type="password" autocomplete="current-password" placeholder="Password"></label>
   ${AUTHMSG?`<div class="warn mt">${esc(AUTHMSG)}</div>`:''}
   <div class="acts mt"><button class="btn" data-act="dosignin">Sign in</button><button class="btn sec" data-act="dosignup">Create account</button></div></div>`};
async function doAuth(kind){
  const em=$('#aem').value.trim(),pw=$('#apw').value;if(!em||!pw){AUTHMSG='Enter your email and password.';render(true);return}
  AUTHMSG='Working…';render(true);
  try{const r=await authCall(kind,em,pw);
    if(r==='confirm'){AUTHMSG='Account created. Check your email and tap the confirmation link, then come back and Sign in.';render(true);return}
    AUTHMSG='';SYNCMSG='Syncing…';render(true);toast('Signed in');await syncNow(true);loadDbThemes()}
  catch(e){AUTHMSG=niceErr(e.message);render(true)}}
function signOut(){AUTH=null;saveAuth();ISADMIN=false;ST.syncedAt=null;ST.dirty=false;save0();SYNCMSG='';toast('Signed out');back()}
/* startup */
loadDbThemes();loadDefaultTheme();if(AUTH)syncNow(false);
