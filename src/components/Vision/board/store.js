// Yaddaş qatı: vision/api.php (saytda /vision-app/api.php)
const BASE='/vision-app/';
export const okId=s=>/^[\w.-]{1,120}$/.test(s||'')?s:'';
export async function openStore(){
 try{const r=await fetch(BASE+'api.php?a=ping'),j=r.ok&&await r.json();if(j?.ok)return phpStore(j)}catch{/* server yoxdur */}
 return null}

function phpStore(info={}){const slow=info.store=='blob';
 // açar cookie-dədir (caffecino_board), onu server özü qoyur və oxuyur
 const call=async(a,body,q='')=>{const form=body instanceof FormData||body instanceof Blob,r=await fetch(`${BASE}api.php?a=${a}${q}`,{method:body?'POST':'GET',headers:body&&!form?{'Content-Type':'application/json'}:{},body:body?(form?body:JSON.stringify(body)):undefined});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Server cavab vermədi');return j};
 const poll=(fn,cb,err,ms)=>{let on=true,last='',t;const go=async()=>{clearTimeout(t);if(!on)return;if(document.hidden&&last){t=setTimeout(go,ms);return}try{const d=await fn(),s=JSON.stringify(d);if(on&&s!==last){last=s;cb(d,true)}}catch(e){if(!last)err?.(e);if(on)t=setTimeout(go,Math.min(60000,ms*4));return}if(on)t=setTimeout(go,ms)};go();const off=()=>{on=false;clearTimeout(t)};off.now=()=>{last='';return go()};return off};
 let bp;
 return{kind:'php',canUpload:true,canAdd:b=>b&&(b.open||b.mine),canEdit:(b,it)=>b?.mine||it?.mine,canBoard:b=>b?.mine,
  boards:(cb,err)=>bp=poll(()=>call('boards'),cb,err,slow?30000:15000),
  items:(b,cb,err)=>poll(()=>call('items',null,'&b='+encodeURIComponent(b)),cb,err,slow?8000:4000),
  addBoard:async b=>{await call('board',b);await bp.now()},renameBoard:async(id,name)=>{await call('rename',{id,name});await bp.now()},
  delBoard:async id=>{await call('delboard',{id});await bp.now()},
  save:(b,it)=>call('item',{b,item:it}),del:(b,id)=>call('delitem',{b,id}),
  upload:async blob=>(await call('upload',blob)).id,
  importUrl:async(url,alt)=>(await call('import',{url,alt})).id,
  search:(q,p)=>call('search',null,`&q=${encodeURIComponent(q)}&p=${p}`),
  recent:()=>call('recent'),addRecent:q=>call('addrecent',{q}),delRecent:(q,all)=>call('delrecent',{q,all:!!all}),
  url:id=>BASE+'uploads/'+okId(id)}}
