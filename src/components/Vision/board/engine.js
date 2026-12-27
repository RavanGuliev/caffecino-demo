/* eslint-disable no-unused-vars, no-empty */
import markup from './markup';
import {ART,PAPER,PINS,template} from './art';
import {okId,openStore} from './store';

/** Lövhəni verilən elementin içində qurur, silmək üçün funksiya qaytarır. */
export function mountBoard(root){
root.innerHTML=markup;
let dead=false;const offs=[],ac=new AbortController;
const addEventListener=(type,fn)=>window.addEventListener(type,fn,{signal:ac.signal});
const $=i=>root.querySelector('#'+i),el=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e},num=(v,d,a,b)=>Math.min(b,Math.max(a,Number.isFinite(+v)?+v:d)),uid=()=>'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const W=1462,H=994;let st=null,boards=[],cur='',items=new Map,els=new Map,sel='',scale=1,offItems=null,undo=[],pend=new Map,busy=new Set,target='',tt;
const toast=(m,ms=3800)=>{clearTimeout(tt);$('toast').textContent=m;$('toast').hidden=false;tt=setTimeout(()=>$('toast').hidden=true,ms)};
const board=()=>boards.find(b=>b.id===cur),canAdd=()=>!!(st&&board()&&st.canAdd(board())),canEdit=it=>!!(st&&st.canEdit(board(),it));
const mem=(k,v)=>{try{if(v===undefined)return localStorage[k];localStorage[k]=v}catch{}};

// mantar toxuması
{const c=el('canvas'),n=560,x=c.getContext('2d');c.width=c.height=n;x.fillStyle='#c48f56';x.fillRect(0,0,n,n);
const col=['#a86f38','#d9aa72','#b57c42','#e3bb88','#8a5527','#cc9a61','#9b6430'];
for(let i=0;i<5200;i++){const px=Math.random()*n,py=Math.random()*n,r=1.5+Math.random()**3*11,k=5+(Math.random()*3|0),pts=Array.from({length:k},(_,j)=>{const a=j/k*6.28+Math.random()*.7,q=r*(.5+Math.random()*.6);return[Math.cos(a)*q,Math.sin(a)*q]});
 x.fillStyle=col[Math.random()*col.length|0];x.globalAlpha=.35+Math.random()*.5;
 for(const dx of[0,-n,n])for(const dy of[0,-n,n]){if(px+dx<-14||px+dx>n+14||py+dy<-14||py+dy>n+14)continue;x.beginPath();pts.forEach(([a,b])=>x.lineTo(px+dx+a,py+dy+b));x.fill()}}
$('cork').style.background=`url(${c.toDataURL('image/jpeg',.85)})`}

// miqyas: 1 = bütün lövhə görünür; düymələrlə və Ctrl/⌘ + təkərlə böyüdülür
let zk=1;
const base=()=>{const v=$('view'),m=innerWidth<640?16:32,s=Math.min((v.clientWidth-m)/W,(v.clientHeight-m)/H);return s>.05?s:.52};
function fit(){const v=$('view'),cx=(v.scrollLeft+v.clientWidth/2)/Math.max(1,v.scrollWidth),cy=(v.scrollTop+v.clientHeight/2)/Math.max(1,v.scrollHeight),b=base();
 zk=num(zk,1,1,Math.max(1,1.6/b));scale=b*zk;$('board').style.transform=`scale(${scale})`;$('board').style.setProperty('--inv',Math.min(3.2,Math.max(1,.8/scale)));$('size').style.cssText=`width:${W*scale}px;height:${H*scale}px`;
 v.scrollLeft=cx*v.scrollWidth-v.clientWidth/2;v.scrollTop=cy*v.scrollHeight-v.clientHeight/2;$('zOut').disabled=zk<=1;$('zIn').disabled=zk>=Math.max(1,1.6/b)-1e-3;$('zFit').hidden=zk<=1;root.classList.toggle('zoomed',zk>1)}
const zoom=k=>{zk*=k;fit()};$('zIn').onclick=()=>zoom(1.35);$('zOut').onclick=()=>zoom(1/1.35);$('zFit').onclick=()=>{zk=1;fit()};
$('view').addEventListener('wheel',v=>{if(!v.ctrlKey&&!v.metaKey)return;v.preventDefault();zoom(v.deltaY<0?1.1:1/1.1)},{passive:false});
const ro=new ResizeObserver(()=>fit());ro.observe($('view'));offs.push(()=>ro.disconnect(),()=>offItems?.());fit();

// kartlar
function place(e,it){e.style.left=num(it.x,700,0,W)+'px';e.style.top=num(it.y,300,0,H)+'px';e.style.width=num(it.w,220,90,900)+'px';e.style.setProperty('--r',num(it.rot,0,-180,180)+'deg');e.style.zIndex=num(it.z,1,0,9000)|0;
 const p=e.querySelector('.pic');if(p)p.style.height=num(it.ih,160,50,900)+'px'}
function paint(e,it){place(e,it);const ro=!canEdit(it);e.classList.toggle('ro',ro);
 e.querySelector('.pin').style.setProperty('--p',PINS[it.pin]||PINS[0]);
 if(it.type=='note')e.style.background=`linear-gradient(170deg,${PAPER[it.paper]||PAPER[0]},color-mix(in srgb,${PAPER[it.paper]||PAPER[0]},#000 6%))`;
 const c=e.querySelector('.cap');c.style.fontSize=num(it.fs,20,12,60)+'px';c.contentEditable=ro?'false':'plaintext-only';if(!ro&&c.contentEditable!='plaintext-only')c.contentEditable='true';
 if(document.activeElement!==c&&c.textContent!==(it.text||''))c.textContent=it.text||'';
 const p=e.querySelector('.pic');if(p){const k=(it.img||'')+'|'+(it.art||'')+ro;if(p.dataset.k!==k){p.dataset.k=k;p.textContent='';
  if(okId(it.img)){const i=el('img');i.alt=it.text||'';i.draggable=false;i.src=st.url(it.img);p.append(i)}
  else if(Object.hasOwn(ART,it.art||''))p.innerHTML=ART[it.art];
  else if(!ro){const b=el('button','slot');b.type='button';b.textContent='Şəkil əlavə et';b.onclick=()=>{if(!moved)pickFor(it.id)};p.append(b)}}}}
let stag=0,stagT=0;
function enter(e){const n=Math.min(stag++,24),d=n*55;if(!stagT)stagT=requestAnimationFrame(()=>{stag=0;stagT=0});e.style.setProperty('--d',d+'ms');e.classList.add('enter');setTimeout(()=>e.classList.remove('enter'),d+1000)}
const bye=e=>{if(!e)return;e.classList.remove('enter','land','sel');e.classList.add('leave');setTimeout(()=>e.remove(),360)};
const swing=e=>{e.classList.remove('land');void e.offsetWidth;e.classList.add('land');setTimeout(()=>e.classList.remove('land'),1050)};
function make(it){const e=el('div','it '+(it.type=='note'?'note':'photo'));e.dataset.id=it.id;if(it.type!='note')e.append(el('div','pic'));const c=el('div','cap');c.dataset.ph=it.type=='note'?'Qeyd yaz':'Yazı əlavə et';c.spellcheck=false;c.setAttribute('role','textbox');c.setAttribute('aria-label','Kartın yazısı');
 c.addEventListener('blur',()=>{const o=items.get(it.id),t=c.innerText.replace(/\n$/,'').slice(0,400);if(o&&t!==(o.text||''))change(it.id,{text:t})});
 c.addEventListener('keydown',v=>{if(v.key=='Escape')c.blur();v.stopPropagation()});
 e.append(c,el('i','pin'));$('items').append(e);els.set(it.id,e);enter(e);return e}
function sync(list){const ids=new Set(list.map(i=>i.id));
 for(const it of list){if(pend.has(it.id)||busy.has(it.id)||drag?.id===it.id)continue;items.set(it.id,it);paint(els.get(it.id)||make(it),it)}
 for(const id of[...items.keys()])if(!ids.has(id)&&!pend.has(id)&&!busy.has(id)){bye(els.get(id));els.delete(id);items.delete(id);if(sel===id)select('')}
 empty()}
function empty(){const e=$('empty'),x=$('emptyBox');if(items.size){e.hidden=true;return}e.hidden=false;x.textContent='';
 if(board())x.append('Bu lövhə hələ boşdur');else x.append('Hələ lövhə yoxdur');
 if(!board()?st:canAdd()){const b=el('button','go');b.style.display='flex';b.style.margin='18px auto 0';b.textContent=board()?'Şəkil axtar':'İlk lövhəni yarat';b.onclick=()=>board()?panel(true):newBoard();x.append(b)}}

// yazma növbəsi: hər kart üçün eyni anda bir yazı
async function flush(id){if(busy.has(id))return;busy.add(id);while(pend.has(id)){const p=pend.get(id);pend.delete(id);try{if(p.it){const{mine,...d}=p.it;await st.save(p.b,d)}else await st.del(p.b,id)}catch(e){toast('Yadda saxlanmadı: '+(e.message||'bağlantını yoxla'))}}busy.delete(id)}
const put=(id,it)=>{pend.set(id,{b:cur,it});flush(id)};
function apply(id,it,rec=true){const old=items.get(id)||null;if(rec){undo.push([cur,id,old]);undo=undo.slice(-60);$('bUndo').disabled=false}
 if(it){items.set(id,it);paint(els.get(id)||make(it),it)}else{if(sel===id)select('');items.delete(id);bye(els.get(id));els.delete(id)}
 put(id,it);empty();if(sel===id)bar()}
const change=(id,p)=>{const o=items.get(id);if(o&&canEdit(o))apply(id,{...o,...p})};
const topZ=()=>Math.max(0,...[...items.values()].map(i=>+i.z||0))+1;
function add(p){if(!canAdd())return toast('Bu lövhəyə yalnız sahibi əlavə edə bilər. Öz lövhəni yarat.');const it={id:uid(),type:'photo',x:560+Math.random()*340|0,y:220+Math.random()*260|0,w:230,ih:170,rot:Math.round(Math.random()*14-7),pin:Math.random()*5|0,paper:0,text:'',fs:20,art:'',img:'',z:topZ(),mine:true,...p};apply(it.id,it);select(it.id);return it}
function doUndo(){const u=undo.pop();$('bUndo').disabled=!undo.length;if(!u)return;if(u[0]!==cur)return doUndo();apply(u[1],u[2],false)}

// seçim və alətlər
function select(id){if(sel){const o=els.get(sel);o?.classList.remove('sel');o?.querySelectorAll('.h').forEach(h=>h.remove())}sel=id;const e=els.get(id);
 if(e&&canEdit(items.get(id))){e.classList.add('sel');for(const[c,t,d,vb]of[['rs','Ölçünü dəyiş','M6 14 14 6M9 6h5v5M6 9v5h5','4 4 12 12'],['rt','Fırlat','M15 10a5 5 0 1 1-2-4M13 2v4H9','3 1.5 14 14']]){const b=el('button','h '+c);b.title=t;b.innerHTML=`<svg class="i" viewBox="${vb}"><path d="${d}"/></svg>`;e.append(b)}}else sel='';bar()}
function bar(){const it=items.get(sel),b=$('bar');b.hidden=!it;if(!it)return;b.textContent='';
 const B=(t,fn,svg)=>{const x=el('button',svg?'x':'');x.title=t;if(svg)x.innerHTML=`<svg class="i"><path d="${svg}"/></svg>`;else x.textContent=t;x.onclick=fn;b.append(x)};
 if(it.type!='note'){B('Şəkli dəyiş',()=>pickFor(it.id));if(okId(it.img))B('Şəkli endir',v=>down(v.currentTarget,()=>stampImage(st.url(it.img)),it.text||'sekil'),'M10 3v10M6 9l4 4 4-4M4 17h12')}
 const note=it.type=='note';(note?PAPER:PINS).forEach((c,i)=>{const s=el('button','sw');s.style.background=c;s.title=(note?'Kağız rəngi ':'Sancaq rəngi ')+(i+1);s.setAttribute('aria-pressed',(note?it.paper:it.pin)==i);s.onclick=()=>change(it.id,note?{paper:i}:{pin:i});b.append(s)});
 B('Yazını kiçilt',()=>change(it.id,{fs:num(it.fs-2,20,12,60)}),'M4 10h12');B('Yazını böyüt',()=>change(it.id,{fs:num(it.fs+2,20,12,60)}),'M10 4v12M4 10h12');
 B('Önə gətir',()=>change(it.id,{z:topZ()}),'M10 16V4M5 9l5-5 5 5');B('Sil (Delete)',()=>apply(it.id,null),'M4 6h12M8 6V3h4v3M6 6l1 11h6l1-11')}

let drag=null,moved=false;
$('board').addEventListener('pointerdown',v=>{const e=v.target.closest('.it');moved=false;
 if(!e){document.activeElement?.blur?.();select('');return}
 const id=e.dataset.id,it=items.get(id);if(!it||!canEdit(it)||v.button)return;
 if(document.activeElement===e.querySelector('.cap')&&v.target.closest('.cap'))return;
 const h=v.target.closest('.h');if(!v.target.closest('.slot'))v.preventDefault();
 document.activeElement?.blur?.();const cur0=items.get(id);
 if(sel!==id)select(id);const r=e.getBoundingClientRect(),br=$('board').getBoundingClientRect();
 drag={id,e,mode:h?(h.classList.contains('rs')?'rs':'rt'):'mv',sx:v.clientX,sy:v.clientY,o:cur0,n:{...cur0},ox:br.left+cur0.x*scale,oy:br.top+cur0.y*scale,cap:v.target.closest('.cap'),pid:v.pointerId}});
addEventListener('pointermove',v=>{if(!drag||v.pointerId!==drag.pid)return;const d=drag,dx=(v.clientX-d.sx)/scale,dy=(v.clientY-d.sy)/scale;if(!moved&&Math.hypot(dx,dy)*scale<4)return;moved=true;d.e.classList.add('drag');
 if(d.mode=='mv'){d.n.x=Math.round(num(d.o.x+dx,0,30,W-30));d.n.y=Math.round(num(d.o.y+dy,0,16,H-60))}
 else if(d.mode=='rt'){const a=(x,y)=>Math.atan2(y-d.oy,x-d.ox)*180/Math.PI;let r=d.o.rot+a(v.clientX,v.clientY)-a(d.sx,d.sy);r=((r+540)%360)-180;d.n.rot=Math.abs(r)<2?0:Math.round(r)}
 else{const a=-d.o.rot*Math.PI/180,k=(dx*Math.cos(a)-dy*Math.sin(a))*2;d.n.w=Math.round(num(d.o.w+k,220,90,700));if(d.o.ih)d.n.ih=Math.round(d.o.ih*d.n.w/d.o.w);d.n.fs=num(Math.round(d.o.fs*Math.sqrt(d.n.w/d.o.w)),20,12,60)}
 paint(d.e,d.n)});
const end=v=>{if(!drag||v.pointerId!==drag.pid)return;const d=drag;drag=null;d.e.classList.remove('drag');if(moved){if(v.type=='pointercancel')paint(d.e,d.o);else{apply(d.id,d.n);if(d.mode=='mv')swing(d.e)}}else if(d.cap&&d.mode=='mv'){d.cap.focus();getSelection().selectAllChildren(d.cap);getSelection().collapseToEnd()}};
addEventListener('pointerup',end);addEventListener('pointercancel',end);
addEventListener('keydown',v=>{if(/INPUT|TEXTAREA/.test(v.target.tagName)||v.target.isContentEditable||root.querySelector('dialog[open]'))return;
 if((v.ctrlKey||v.metaKey)&&v.code=='KeyZ'){v.preventDefault();doUndo()}
 else if(sel&&(v.key=='Delete'||v.key=='Backspace')){v.preventDefault();apply(sel,null)}
 else if(sel&&v.key.startsWith('Arrow')){v.preventDefault();const it=items.get(sel),s=v.shiftKey?20:4;change(sel,{x:num(it.x+({ArrowLeft:-s,ArrowRight:s}[v.key]||0),0,30,W-30),y:num(it.y+({ArrowUp:-s,ArrowDown:s}[v.key]||0),0,16,H-60)})}
 else if(v.key=='Escape')select('')});

// şəkillər
function pickFor(id){target=id;select(id);$('file').multiple=!id;const k=items.get(id)?.text;if(k&&!$('q').value){$('q').value=k;link()}
 if(st.search){panel(true);toast('Paneldən şəkil seç və ya faylı kartın üstünə burax')}else{panel(true);toast('Google-dan şəkli kopyalayıb Ctrl+V (⌘V) bas, bu karta düşəcək')}}
const load=src=>new Promise((y,n)=>{const i=new Image;i.onload=()=>y(i);i.onerror=()=>n(Error('Şəkil oxunmadı'));i.src=src});
async function shrink(blob){const u=URL.createObjectURL(blob);try{const i=await load(u),k=Math.min(1,1400/Math.max(i.width,i.height)),c=el('canvas');c.width=Math.max(1,i.width*k|0);c.height=Math.max(1,i.height*k|0);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);return{blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.86)),ar:c.height/c.width}}finally{URL.revokeObjectURL(u)}}
function setImg(id,ar,to,at,text){const t=to&&items.get(to);if(t&&t.type!='note'&&canEdit(t)){change(to,{img:id,art:''});if(target===to)target='';reveal(to)}else{const w=ar>1.2?190:240;add({img:id,w,ih:Math.round(w*num(ar,.75,.55,1.6)),text:text||'',...at});reveal(sel)}}
// şəkil əlavə olunanda axtarış bağlanır və lövhədə həmin kart göstərilir
function reveal(id){if($('panel').hidden)return;panel(false);requestAnimationFrame(()=>els.get(id)?.scrollIntoView({block:'center',inline:'center',behavior:'smooth'}))}
async function addBlob(blob,to,at){if(!st)return toast('Lövhə hələ açılmayıb');if(!canAdd()&&!to)return toast('Bu lövhəyə yalnız sahibi əlavə edə bilər. Öz lövhəni yarat.');if(!st.canUpload)return toast('Bu lövhəyə şəkil yükləmək üçün sənə redaktə icazəsi lazımdır');toast('Şəkil əlavə olunur…',20000);try{let b,ar;try{({blob:b,ar}=await shrink(blob))}catch{if(blob.size>4e6)throw Error('Bu şəkil oxunmadı. JPG və ya PNG şəkil seç.');b=blob;ar=0}const id=await st.upload(b);if(!ar)try{const i=await load(st.url(id));ar=i.height/i.width}catch{ar=.75}setImg(id,ar,to,at);toast('Şəkil lövhəyə əlavə olundu',1800)}catch(e){toast(e.message||'Şəkil əlavə olunmadı')}}
async function addUrl(url,to,at,o={}){if(url.startsWith('data:image/')){const[h,d]=url.split(',');try{const s=h.includes('base64')?atob(d):decodeURIComponent(d);return addBlob(new Blob([Uint8Array.from(s,c=>c.charCodeAt(0))],{type:h.slice(5).split(';')[0]}),to,at)}catch{return toast('Şəkil oxunmadı')}}
 if(!/^https?:\/\//.test(url))return;if(!st?.importUrl)return toast('Bu şəkli birbaşa götürmək olmur. Sağ klik edib «Şəkli kopyala», sonra burada Ctrl+V bas.',6000);
 if(!canAdd()&&!to)return toast('Bu lövhəyə yalnız sahibi əlavə edə bilər. Öz lövhəni yarat.');
 toast('Şəkil əlavə olunur…',20000);try{const id=await st.importUrl(url,o.alt||'');let ar=o.ar;if(!ar){const i=await load(st.url(id));ar=i.height/i.width}setImg(id,ar,to,at);toast('Şəkil lövhəyə əlavə olundu',1800)}catch(e){toast(e.message)}}
const slotSel=()=>{const t=items.get(target)||items.get(sel);return t&&t.type!='note'&&(t.id===target||(!t.img&&!t.art))?t.id:''};
addEventListener('paste',v=>{if(v.target.closest?.('[contenteditable],input')&&![...v.clipboardData.files].length)return;const f=[...v.clipboardData.files].filter(f=>f.type.startsWith('image/'));
 if(f.length){v.preventDefault();return addBlob(f[0],slotSel())}
 const src=imgOf(v.clipboardData);if(src){v.preventDefault();return addUrl(src,slotSel())}
 const t=v.clipboardData.getData('text/plain').trim();if(!t)return;v.preventDefault();if(/^https?:\/\/\S+$/.test(t)||t.startsWith('data:image/'))addUrl(t,slotSel());else add({type:'note',w:200,ih:0,text:t.slice(0,400)})});
function imgOf(dt){const h=dt.getData('text/html');return h?new DOMParser().parseFromString(h,'text/html').querySelector('img')?.getAttribute('src')||'':''}
let hit=null;
addEventListener('dragover',v=>{v.preventDefault();$('board').classList.toggle('over',!!v.target.closest('#view'))});
addEventListener('dragleave',v=>{if(!v.relatedTarget)$('board').classList.remove('over')});
addEventListener('drop',v=>{v.preventDefault();$('board').classList.remove('over');const b=$('board').getBoundingClientRect(),c=v.target.closest('.it'),t=c&&items.get(c.dataset.id),to=t&&t.type!='note'&&!t.img&&!t.art?t.id:'',at=v.target.closest('#view')?{x:Math.round(num((v.clientX-b.left)/scale,700,60,W-60)),y:Math.round(num((v.clientY-b.top)/scale-60,300,30,H-160))}:{};
 if(hit){const h=hit;hit=null;return addUrl(h.url,to,at,h)}
 const f=[...v.dataTransfer.files].filter(f=>f.type.startsWith('image/'));if(f.length)return f.forEach((f,i)=>addBlob(f,i?'':to,at.x?{x:at.x+i*30,y:at.y+i*30}:at));
 const u=imgOf(v.dataTransfer)||v.dataTransfer.getData('text/uri-list');if(u)addUrl(u,to,at)});
$('file').onchange=async()=>{const t=target,f=[...$('file').files];$('file').value='';for(const[i,x]of f.entries())await addBlob(x,i?'':t)};
$('bUp').onclick=()=>{target='';$('file').multiple=true;$('file').click()};$('drop').onclick=()=>$('file').click();
$('bNote').onclick=()=>{const n=add({type:'note',w:190,ih:0,paper:Math.random()*4|0,pin:Math.random()*5|0});if(n)els.get(n.id).querySelector('.cap').focus()};
$('bUndo').onclick=doUndo;

// endirmə: lövhə kətanda çəkilir və JPG kimi saxlanır
const sleeve=(x,t,w)=>t.split('\n').flatMap(l=>{const o=[];let c='';for(let d of l.split(' ')){if(c&&x.measureText(c+' '+d).width>w){o.push(c);c=d}else c=c?c+' '+d:d;while(x.measureText(c).width>w&&c.length>1){let n=c.length-1;while(n>1&&x.measureText(c.slice(0,n)).width>w)n--;o.push(c.slice(0,n));c=c.slice(n)}}o.push(c);return o});
// Milad bəzəkləri: lövhənin üstündə işıq girləndi, küncələrdə şam yarpağı, ortada qızılı bant
const XMAS=(()=>{const top=13,n=6,span=(W-60)/n,cols=['#e23b3b','#f4c542','#3fae5a','#5aa9ff','#f4c542'];let p='',b='',k=0;
 for(let i=0;i<n;i++){const x0=30+i*span,x1=x0+span,cx=(x0+x1)/2,dip=top+72;p+=`M${x0.toFixed(1)} ${top}Q${cx.toFixed(1)} ${dip} ${x1.toFixed(1)} ${top}`;
  for(let j=1;j<=4;j++){const t=j/5,x=(1-t)**2*x0+2*(1-t)*t*cx+t*t*x1,y=(1-t)**2*top+2*(1-t)*t*dip+t*t*top,c=cols[k++%cols.length];
   b+=`<g class="bulb" style="--c:${c};animation-delay:${(k*.37%2.6).toFixed(2)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><rect x="-3.5" y="0" width="7" height="6" rx="1.5" fill="#8a6a22"/><ellipse cy="13" rx="6.5" ry="9" fill="${c}"/><ellipse cx="-2" cy="10" rx="2" ry="3" fill="#ffffff99"/></g>`}}
 const holly=(x,y,f)=>`<g transform="translate(${x} ${y}) scale(${f} 1)"><path d="M0 0c14-10 34-8 46 4-8 2-10 8-6 14-12-6-22-4-28 4 0-8-6-12-12-10 4-6 4-10 0-12z" fill="#2f7d3a"/><path d="M0 0c-2 16 6 34 20 42-3-7 2-12 9-12-8-9-8-19-2-26-8 3-14-1-14-8-4 6-8 7-13 4z" fill="#3c9a48"/><circle cx="6" cy="8" r="6" fill="#d42a2a"/><circle cx="16" cy="4" r="5.5" fill="#e33c3c"/><circle cx="12" cy="15" r="5" fill="#c41f1f"/></g>`;
 const bow=`<g transform="translate(${W/2} 6)"><path d="M-4 12l-13 34 10-4 5 9 5-36zM4 12l13 34-10-4-5 9-5-36z" fill="#c99a2e" stroke="#8a6514" stroke-width="1"/><path d="M0 10c-18-17-42-15-40 2 2 15 26 11 40-2zM0 10c18-17 42-15 40 2-2 15-26 11-40-2z" fill="#d4af37" stroke="#8a6514" stroke-width="1.2"/><circle cy="10" r="6.5" fill="#f6dd8a" stroke="#8a6514" stroke-width="1.2"/></g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="120" viewBox="0 0 ${W} 120"><path d="${p}" fill="none" stroke="#3b2a12" stroke-width="2.2"/>${b}${holly(8,8,1)}${holly(W-8,8,-1)}${bow}</svg>`})();
{const g=el('div','xmas');g.innerHTML=XMAS;$('items').before(g)}
// yavaş qar yağışı (hərəkəti azaltmaq seçilibsə yoxdur)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const c=el('canvas','snow'),x=c.getContext('2d');root.append(c);let fl=[],w=0,h=0;
 const size=()=>{const d=Math.min(2,devicePixelRatio||1);w=root.clientWidth;h=root.clientHeight;c.width=w*d;c.height=h*d;x.setTransform(d,0,0,d,0,0);const n=Math.min(80,Math.round(w*h/20000));
  fl=Array.from({length:n},()=>({x:Math.random()*w,y:Math.random()*h,r:.8+Math.random()*2.2,s:.25+Math.random()*.7,d:Math.random()*6.28}))};
 size();const so=new ResizeObserver(size);so.observe(root);offs.push(()=>so.disconnect());
 const tick=()=>{if(dead)return;if(!document.hidden){x.clearRect(0,0,w,h);x.fillStyle='#fff';for(const f of fl){f.y+=f.s;f.d+=.012;f.x+=Math.sin(f.d)*.35;if(f.y>h+6){f.y=-6;f.x=Math.random()*w}x.globalAlpha=.3+f.r/7;x.beginPath();x.arc(f.x,f.y,f.r,0,7);x.fill()}}requestAnimationFrame(tick)};tick()}
// Caffecino nişanı: endirilən hər JPG şəklin sağ aşağı küncünə (qızılı, «Merry Christmas» ilə)
const CUP=new Path2D('M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H15.6M3 21.5h14M8 2.5c-1 1.2 1 2.3 0 3.6M12 2.5c-1 1.2 1 2.3 0 3.6');
async function stamp(x,cw,ch,inset=0){try{await document.fonts.load('400 40px Pacifico')}catch{}
 const s=Math.max(.38,Math.min(cw,ch)/1650),fs=34*s,fs2=fs*.42,pad=16*s,ic=fs*1.25;x.save();x.font=`400 ${fs}px Pacifico,cursive`;
 const tw1=x.measureText('Caffecino').width;x.font=`600 ${fs2}px Rubik,sans-serif`;x.letterSpacing=`${1.5*s}px`;const tw=Math.max(tw1,x.measureText('✦ MERRY CHRISTMAS ✦').width+2*s);x.letterSpacing='0px';x.font=`400 ${fs}px Pacifico,cursive`;const bw=pad*2+ic+10*s+tw,bh=fs*2.25,m=0,bx=cw-inset-m-bw,by=ch-inset-m-bh;
 x.globalAlpha=.72;x.shadowColor='#0006';x.shadowBlur=12*s;x.shadowOffsetY=3*s;x.fillStyle='#24140bd9';x.beginPath();x.roundRect(bx,by,bw,bh,[bh/2,0,0,0]);x.fill();x.shadowColor='#0000';
 const gold=x.createLinearGradient(bx,by,bx+bw,by+bh);gold.addColorStop(0,'#a67c1d');gold.addColorStop(.35,'#f6dd8a');gold.addColorStop(.6,'#d4af37');gold.addColorStop(1,'#8a6514');
 x.strokeStyle=gold;x.lineWidth=2*s;x.stroke();x.beginPath();x.roundRect(bx+4*s,by+4*s,bw-4*s,bh-4*s,[bh/2-4*s,0,0,0]);x.strokeStyle='#d4af3755';x.lineWidth=1*s;x.stroke();
 const ix=bx+pad,iy=by+(bh-ic)/2+3*s;x.save();x.translate(ix,iy);x.scale(ic/24,ic/24);x.strokeStyle='#e2bd52';x.lineWidth=1.8;x.lineCap=x.lineJoin='round';x.stroke(CUP);
 x.translate(-4,-6);x.rotate(-.24);x.fillStyle='#d42a2a';x.fill(new Path2D('M3.5 15.5C5 9 10 4.5 16.5 5.2l3.3 8.3c-1.4-.9-3-1.3-4.6-1.2C10.8 12.6 6.8 14 3.5 15.5z'));x.fillStyle='#fff';x.fill(new Path2D('M2.2 14.6c4.6-2.7 9.8-3.7 14.8-2.5l.5 2.8c-4.8-1-9.9 0-14.2 2.4z'));x.beginPath();x.arc(20.2,14.6,2.5,0,7);x.fill();x.restore();
 const tx=ix+ic+10*s;x.textBaseline='middle';x.textAlign='left';x.fillStyle=gold;x.font=`400 ${fs}px Pacifico,cursive`;x.fillText('Caffecino',tx,by+bh*.42);
 x.font=`600 ${fs2}px Rubik,sans-serif`;x.fillStyle='#e2bd52';x.letterSpacing=`${1.5*s}px`;x.fillText('✦ MERRY CHRISTMAS ✦',tx+2*s,by+bh*.76);x.restore()}
async function stampImage(url){const i=await load(url),c=el('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d');x.drawImage(i,0,0);await stamp(x,c.width,c.height);
 return new Promise((y,n)=>c.toBlob(b=>b?y(b):n(Error('Şəkil hazırlanmadı')),'image/jpeg',.92))}
async function render(){await document.fonts?.ready;const k=2,c=el('canvas');c.width=W*k;c.height=H*k;const x=c.getContext('2d');x.scale(k,k);
 const cork=await load($('cork').style.background.match(/url\("?(.+?)"?\)/)[1]);x.fillStyle=x.createPattern(cork,'repeat');x.fillRect(0,0,W,H);{const v=x.createRadialGradient(W/2,H*.42,Math.min(W,H)*.35,W/2,H*.42,Math.max(W,H)*.62);v.addColorStop(0,'#0000');v.addColorStop(1,'#2e18044d');x.fillStyle=v;x.fillRect(0,0,W,H);const l=x.createLinearGradient(0,0,W*.35,H*.35);l.addColorStop(0,'#fff3');l.addColorStop(1,'#fff0');x.fillStyle=l;x.fillRect(0,0,W,H)}
 const sh=(c,b,X,Y)=>{x.shadowColor=c;x.shadowBlur=b*k;x.shadowOffsetX=X*k;x.shadowOffsetY=Y*k},B=24;
 for(const it of[...items.values()].sort((a,b)=>(a.z||0)-(b.z||0))){const e=els.get(it.id),h=e.offsetHeight,w=e.offsetWidth,note=it.type=='note';x.save();x.translate(+it.x,+it.y);x.rotate(it.rot*Math.PI/180);
  sh('#2b170488',12,4,8);x.fillStyle=note?PAPER[it.paper]||PAPER[0]:'#fbfaf7';x.beginPath();x.roundRect(-w/2,0,w,h,note?[1,1,12,2]:0);x.fill();sh('#0000',0,0,0);let ty=0,th=h;
  if(!note){const pw=w-18,ph=+it.ih;x.fillStyle='#dcdad4';x.fillRect(-pw/2,9,pw,ph);try{let i;if(okId(it.img))i=await load(st.url(it.img));else if(Object.hasOwn(ART,it.art||''))i=await load('data:image/svg+xml,'+encodeURIComponent(ART[it.art].replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${pw*k}" height="${ph*k}" `)));
    if(i){const s=Math.max(pw/i.width,ph/i.height),sw=pw/s,sh2=ph/s;x.drawImage(i,(i.width-sw)/2,(i.height-sh2)/2,sw,sh2,-pw/2,9,pw,ph)}}catch{}ty=9+ph+9;th=0}
  const fs=num(it.fs,20,12,60),lh=fs*1.22;x.font=`500 ${fs}px "Playpen Sans","Comic Sans MS",cursive`;x.fillStyle='#1c1c1e';x.textAlign='center';x.textBaseline='middle';const L=sleeve(x,it.text||'',w-(note?28:26)+5);if(note)ty=30+(h-52-L.length*lh)/2;L.forEach((l,i)=>x.fillText(l,0,ty+lh*(i+.5)));
  const p=PINS[it.pin]||PINS[0];sh('#0007',6,4,7);x.fillStyle=p;x.beginPath();x.arc(0,2,15,0,7);x.fill();sh('#0000',0,0,0);let g=x.createRadialGradient(0,1,6,0,2,15);g.addColorStop(0,'#fff4');g.addColorStop(.35,'#0004');g.addColorStop(.5,'#0000');g.addColorStop(1,'#0006');x.fillStyle=g;x.fill();g=x.createRadialGradient(-4,-3,0,-4,-3,7);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fill();x.restore()}
 const side=(p,h,a,b)=>{x.beginPath();p.forEach(q=>x.lineTo(...q));x.closePath();const g=h?x.createLinearGradient(a,0,b,0):x.createLinearGradient(0,a,0,b);g.addColorStop(0,'#e4ad6d');g.addColorStop(.45,'#b9783d');g.addColorStop(.8,'#8a5224');g.addColorStop(1,'#6b3c17');x.fillStyle=g;x.fill();x.strokeStyle='#6b431a55';x.lineWidth=1;x.stroke()};
 sh('#2e180499',14,0,0);side([[0,0],[W,0],[W-B,B],[B,B]],0,0,B);side([[0,H],[W,H],[W-B,H-B],[B,H-B]],0,H-B,H);side([[0,0],[B,B],[B,H-B],[0,H]],1,0,B);side([[W,0],[W-B,B],[W-B,H-B],[W,H]],1,W-B,W);sh('#0000',0,0,0);x.strokeStyle='#e8c98a66';x.lineWidth=2;x.strokeRect(B+3,B+3,W-2*B-6,H-2*B-6);
 try{x.drawImage(await load('data:image/svg+xml,'+encodeURIComponent(XMAS)),0,0,W,120)}catch{}
 await stamp(x,W,H,24);
 return new Promise((y,n)=>c.toBlob(b=>b?y(b):n(Error('Şəkil hazırlanmadı')),'image/jpeg',.92))}
async function saveFile(blob,name){const filename=(name.replace(/[^\p{L}\d _-]+/gu,'').trim()||'vision-board')+'.jpg';
 const f=new File([blob],filename,{type:'image/jpeg'});if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{return await navigator.share({files:[f]})}catch(e){if(e.name=='AbortError')return}
 const a=el('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)}
async function down(b,make,name){b.disabled=true;toast('Şəkil hazırlanır…',20000);try{await saveFile(await make(),name);$('toast').hidden=true}catch(e){toast(/declin|cancel|abort/i.test((e.code||'')+e.message)?'Endirmə ləğv olundu':e.message||'Endirmək alınmadı')}b.disabled=false}
$('bDown').onclick=()=>{if(!st||!board()||!items.size)return toast('Endirməyə hələ heç nə yoxdur');document.activeElement?.blur?.();down($('bDown'),render,board().name||'')};

// axtarış paneli
function panel(on){$('panel').hidden=!on;$('bPanel').setAttribute('aria-expanded',on);mem('vbPanel',on?'1':'0');if(on)$('q').focus({preventScroll:true})}
$('bPanel').onclick=()=>panel($('panel').hidden);$('px').onclick=()=>panel(false);
const link=()=>$('go').href='https://www.google.com/search?udm=2&q='+encodeURIComponent($('q').value.trim());// yazdıqca axtarış: yazmağı 450 ms dayandıranda nəticələr özü çıxır
let qt,rt;$('q').oninput=()=>{link();clearTimeout(qt);const v=$('q').value.trim();
 if(!st?.search)return;if(v.length<2){if(!v){run++;$('grid').textContent='';$('live').hidden=true;$('how').hidden=false;lastQ=''}return}
 if(v===lastQ)return;qt=setTimeout(()=>{if($('q').value.trim()===v)find()},450);clearTimeout(rt);rt=setTimeout(()=>{if($('q').value.trim()===v)remember(v)},2200)};
let page=1,lastQ='',run=0;
const seen=new Map;
async function find(more){clearTimeout(qt);const q=$('q').value.trim();if(!q&&!more)return $('q').focus();if(!more){page=1;lastQ=q;$('grid').textContent=''}const my=++run;$('how').hidden=true;$('live').hidden=false;$('more').hidden=true;$('msg').textContent='Axtarılır…';
 try{const ck=lastQ.toLowerCase()+'|'+page,r=seen.get(ck)||await st.search(lastQ,page);if(my!==run)return;seen.set(ck,r);if(seen.size>60)seen.delete(seen.keys().next().value);$('msg').textContent=r.items.length||more?(r.source=='google'?'Google Şəkillər nəticələri. Kliklə və ya lövhəyə sürüşdür.':'Openverse nəticələri (Google açarı hələ qoyulmayıb). Kliklə və ya lövhəyə sürüşdür.'):'Heç nə tapılmadı, başqa söz yoxla.';
  let n=0;for(const x of r.items){if(!/^https:\/\//.test(x.thumb))continue;const b=el('button'),i=el('img');b.type='button';b.style.animationDelay=Math.min(n++,20)*35+'ms';b.title=x.title||'';i.alt=x.title||'';i.loading='lazy';i.referrerPolicy='no-referrer';i.src=x.thumb;if(x.w&&x.h)i.style.aspectRatio=`${+x.w}/${+x.h}`;i.onerror=()=>b.remove();b.append(i);b.draggable=true;
   const h={url:x.url,alt:x.thumb,ar:x.w&&x.h?x.h/x.w:0};b.ondragstart=v=>{hit=h;remember(lastQ);v.dataTransfer.setData('text/plain','vb')};b.ondragend=()=>hit=null;b.onclick=async()=>{remember(lastQ);b.classList.add('busy');await addUrl(h.url,slotSel(),{},h);b.classList.remove('busy')};$('grid').append(b)}
  $('more').hidden=!r.items.length}catch(e){if(my===run)$('msg').textContent=e.message}}
$('f').onsubmit=v=>{v.preventDefault();remember($('q').value);if(st?.search)find();else if($('q').value.trim()){link();$('go').click()}};
$('go').onclick=v=>{remember($('q').value);if(st?.search){v.preventDefault();find()}else if(!$('q').value.trim()){v.preventDefault();$('q').focus()}};
$('more').onclick=()=>{page++;find(true)};
// son axtarılanlar: brauzerdə saxlanır, hər birinin yanında silmək üçün ×
let recent=[];try{recent=JSON.parse(mem('vbRecent')||'[]').filter(t=>typeof t=='string').slice(0,8)}catch{}
// hazır təkliflər bir dəfə siyahıya qoyulur; sonra onlar da × ilə silinir
if(!mem('vbSeeded')&&!recent.length)recent=['yeni ev','Finlandiya','idman zalı','qara motosiklet','səyahət'];mem('vbSeeded','1');
const saveRecent=()=>mem('vbRecent',JSON.stringify(recent));
function remember(t){t=(t||'').trim().slice(0,60);if(t.length<2)return;const k=t.toLowerCase();if(recent[0]?.toLowerCase()===k)return;recent=[t,...recent.filter(r=>r.toLowerCase()!==k)].slice(0,8);saveRecent();chips();st?.addRecent?.(t).catch(()=>{})}
// × və «Hamısını sil»: həm brauzerdən, həm bazadan silinir
async function forget(t){const old=recent;recent=t==null?[]:recent.filter(r=>r!==t);saveRecent();chips();if(!st?.delRecent)return;
 try{await st.delRecent(t??'',t==null)}catch(e){recent=old;saveRecent();chips();toast('Bazadan silinmədi: '+(e.message||'bağlantını yoxla'))}}
// açılışda bazadakı siyahı əsas götürülür; baza boşdursa brauzerdəkilər bazaya köçür
async function loadRecent(){if(!st?.recent)return;try{const srv=await st.recent();if(srv.length){recent=srv.slice(0,8);saveRecent();chips()}else for(const t of[...recent].reverse())await st.addRecent(t)}catch{}}
function chips(){const c=$('chips');c.textContent='';
 const pick=t=>{$('q').value=t;link();remember(t);if(st?.search)find();else $('q').focus()};
 if(recent.length){const h=el('div','chipsHead');h.append('Axtarışlar');if(recent.length>1){const a=el('button','clr');a.type='button';a.textContent='Hamısını sil';a.onclick=()=>forget(null);h.append(a)}c.append(h)}
 for(const t of recent){const w=el('span','chip rec'),b=el('button'),x=el('button','cx');b.type=x.type='button';b.textContent=t;b.title=t;b.onclick=()=>pick(t);
  x.title='Sil';x.setAttribute('aria-label',`«${t}» axtarışını sil`);x.innerHTML='<svg class="i"><path d="m6 6 8 8M14 6l-8 8"/></svg>';x.onclick=()=>forget(t);w.append(b,x);c.append(w)}}
chips();

// lövhələr
function tabs(){const n=$('tabs');n.textContent='';for(const b of boards){const t=el('button');t.textContent=b.name||'Adsız lövhə';t.setAttribute('aria-pressed',b.id===cur);t.onclick=()=>b.id===cur?editBoard(b):go(b.id);t.title=b.id===cur&&st.canBoard(b)?'Adını dəyiş və ya sil':t.textContent;n.append(t)}}
function go(id){if(id===cur)return;document.activeElement?.blur?.();select('');offItems?.();cur=id;mem('vbCur',id);items.clear();els.clear();$('items').textContent='';undo=[];$('bUndo').disabled=true;target='';tabs();
 if(!id)return empty();$('empty').hidden=true;offItems=st.items(id,l=>{if(cur===id)sync(l)},e=>toast('Lövhə açılmadı: '+(e.message||'')))}
function newBoard(){if(!st)return;$('nName').value='';$('dNew').returnValue='';$('dNew').showModal();$('nName').focus()}
$('bNew').onclick=newBoard;
$('dNew').onclose=async()=>{if($('dNew').returnValue!='ok')return;const id='b'+uid(),name=$('nName').value.trim()||'Yeni lövhə',tpl=$('stT').checked;try{const b={id,name,open:$('nOpen').checked,at:Date.now()};await st.addBoard(b);if(!boards.some(x=>x.id===id)){boards.push({...b,mine:true});tabs()}go(id);if(tpl)for(const it of template())apply(it.id,{...it,mine:true},false)}catch(e){toast('Lövhə yaradılmadı: '+(e.message||''))}};
let sure=false;
function editBoard(b){if(!st.canBoard(b))return;sure=false;$('eDel').textContent='Lövhəni sil';$('eName').value=b.name;$('dEd').returnValue='';$('dEd').showModal()}
$('eDel').onclick=v=>{if(!sure){v.preventDefault();sure=true;$('eDel').textContent='Əminsən? Geri qayıtmır'}};
// Enter silmə düyməsini yox, yadda saxlamanı işə salsın
$('eName').onkeydown=v=>{if(v.key=='Enter'){v.preventDefault();$('dEd').close('ok')}};$('nName').onkeydown=v=>{if(v.key=='Enter'){v.preventDefault();$('dNew').close('ok')}};
$('dEd').onclose=async()=>{const r=$('dEd').returnValue,id=cur;try{if(r=='ok'&&$('eName').value.trim())await st.renameBoard(id,$('eName').value.trim());if(r=='del')await st.delBoard(id)}catch(e){toast(e.message||'Alınmadı')}};

async function start(d={}){if(d.q){$('q').value=d.q;link()}
 const slow=setTimeout(()=>{if(!st||!boards.length)$('emptyBox').textContent='Bağlantı gözlənilir. Hesabına daxil olduğunu yoxla.'},10000);
 offs.push(()=>clearTimeout(slow));
 st=await openStore();if(dead)return;if(!st){clearTimeout(slow);$('emptyBox').textContent='Yaddaşa qoşulmaq olmadı. Daxil olub səhifəni yenilə.';return}
 loadRecent();$('openL').hidden=true;if(st.search)$('steps').hidden=true;
 const offBoards=st.boards((l,sure)=>{clearTimeout(slow);if(!l.length&&!sure)return;boards=l.sort((a,b)=>(a.at||0)-(b.at||0));tabs();if(!board()){const m=d.b||mem('vbCur');go((boards.find(b=>b.id===m)||boards[0])?.id||'');if(!boards.length){cur='';empty()}}},e=>{$('emptyBox').textContent='Lövhələr açılmadı. '+(e.message||'')});offs.push(offBoards)}
start();
return()=>{dead=true;ac.abort();offs.forEach(f=>f());root.textContent=''};
}
