'use strict';
const board=$('board'),past=[],future=[];
let doc=copy(templates[0]),index=3,drag=null,revision=0;
const active=()=>doc.layers[index];
const props=Array.from(document.querySelectorAll('[data-prop]'));
const snapshot=()=>({doc,index});
function change(){
  remember(past,snapshot());future.length=0;revision++;
}
function historyMove(from,to){
  if(!from.length)return;
  remember(to,snapshot());
  ({doc,index}=from.pop());
  revision++;sync();
}
$('undo').onclick=()=>historyMove(past,future);
$('redo').onclick=()=>historyMove(future,past);
function redraw(){
  const small=renderDesign(board,doc,Math.min(1500,doc.width),index);
  $('warning').textContent=small?'Chữ đã thu nhỏ nhiều. Hãy nới rộng khung hoặc rút gọn nội dung.':'';
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
}
function sync(){
  const o=active();
  $('bg').value=doc.bg;$('name').textContent=doc.name;
  $('dims').textContent=doc.width+' × '+doc.height+' px  •  300 dpi';
  $('controls').hidden=!o;
  if(o){
    for(const key of ['text','image','shape'])$(key+'Tools').hidden=o.kind!==key;
    $('fill').hidden=o.kind==='image';
    for(const el of props){
      const value=o[el.dataset.prop];
      el.disabled=!!o.locked;
      if(value===undefined){if(el.dataset.prop==='effect')el.value='';continue;}
      if(el.type==='checkbox')el.checked=value;
      else el.value=typeof value==='number'?Math.round(value):value;
    }
    for(const b of document.querySelectorAll('#aligners button,#replace,#del,#up,#down'))b.disabled=!!o.locked;
    $('up').disabled||=index===doc.layers.length-1;
    $('down').disabled||=index===0;
    $('hide').textContent=o.hidden?'Hiện':'Ẩn';
    $('lock').textContent=o.locked?'Mở khóa':'Khóa';
  }
  $('layers').replaceChildren(...doc.layers.map((layer,i)=>{
    const name=layer.kind==='image'?'Ảnh':layer.kind==='shape'?forms[layer.form]:layer.value||'Chữ';
    return button((layer.locked?'[Khóa] ':'')+(layer.hidden?'[Ẩn] ':'')+name,()=>{index=i;sync();},i===index);
  }).reverse());
  for(const b of $('gallery').children)b.setAttribute('aria-pressed',b.lastChild.textContent===doc.name);
  redraw();
}
for(const [key,name] of Object.entries(forms))$('form').add(new Option(name,key));
function gallery(){
  $('gallery').replaceChildren();
  for(const template of templates){
    if(val('filter')&&template.group!==val('filter'))continue;
    const preview=surface(1,1);
    renderDesign(preview,template,350);
    const b=button(template.name,()=>{
      change();doc=copy(template);index=doc.layers.findLastIndex(o=>o.kind==='text');sync();
    },doc.name===template.name);
    b.prepend(preview);$('gallery').append(b);
  }
}
$('filter').add(new Option('Tất cả '+templates.length+' mẫu',''));
for(const group of new Set(templates.map(t=>t.group)))$('filter').add(new Option(group,group));
$('filter').onchange=gallery;

for(const el of [...props,$('bg')]){
  let editing=false;
  el.oninput=()=>{
    if(el.type==='number'&&!el.value)return;
    if(!editing)change();
    editing=true;
    if(el.id==='bg')doc.bg=el.value;
    else{
      const o=active(),key=el.dataset.prop;
      o[key]=el.type==='checkbox'?el.checked:
        ['number','range'].includes(el.type)?clamp(Number(el.value),+el.min,+el.max):el.value;
      if(key==='value'||key==='size')o.h=Math.max(10,o.value.split('\n').length*o.size*1.25);
    }
    redraw();
  };
  el.onchange=el.onblur=()=>{
    if(!editing)return;
    editing=false;
    if(el.type==='number' && active())el.value=Math.round(active()[el.dataset.prop]);
    if(el.dataset.prop==='value'){
      const selected=$('layers').querySelector('[aria-pressed=true]');
      if(selected)selected.textContent=active().value||'Chữ';
    }
    if(active()&&active().kind==='text')document.querySelector('[data-prop=h]').value=Math.round(active().h);
  };
}
function insertLayer(o){
  change();doc.layers.push(o);index=doc.layers.length-1;sync();
}
const centerY=()=>500*doc.height/doc.width;
$('addText').onclick=()=>{
  insertLayer({kind:'text',value:'Nhập nội dung',x:160,y:centerY()-44,w:680,h:88,size:70,
    font:'Arial',align:'center',color:navy,edge:white,outline:3,curve:0,shadow:0,alpha:100,angle:0,bold:true,italic:false});
  $('words').select();
};
$('addShape').onclick=()=>insertLayer({kind:'shape',form:'box',x:300,y:centerY()-85,w:400,h:170,color:honey,angle:0,alpha:100});
$('dup').onclick=()=>{
  if(!active())return;
  const o=copy(active());o.x+=18;o.y+=18;o.locked=false;insertLayer(o);
};
$('del').onclick=()=>{
  if(!active()||active().locked)return;
  change();doc.layers.splice(index,1);index=Math.min(index,doc.layers.length-1);sync();
};
for(const [id,key] of [['hide','hidden'],['lock','locked']])$(id).onclick=()=>{
  change();active()[key]=!active()[key];sync();
};
for(const [id,d] of [['up',1],['down',-1]])$(id).onclick=()=>{
  change();const list=doc.layers;
  [list[index],list[index+d]]=[list[index+d],list[index]];
  index+=d;sync();
};
buttons('[data-at]',b=>{
  const o=active(),h=2*centerY();
  const dx={left:0,center:(1000-o.w)/2,right:1000-o.w};
  const dy={top:0,middle:(h-o.h)/2,bottom:h-o.h};
  change();o.x=dx[b.dataset.at]??o.x;o.y=dy[b.dataset.at]??o.y;sync();
});

let sequence=0;
function addImage(file,replace){
  job('Đọc ảnh',async()=>{
    const image=await decode(file);
    const asset='user'+(++sequence);assets.set(asset,image);
    if(replace){
      change();Object.assign(active(),{asset,zoom:100,panX:50,panY:50});sync();
    }else{
      const k=Math.min(680/image.width,centerY()*1.4/image.height);
      const w=k*image.width,h=k*image.height;
      insertLayer({kind:'image',asset,x:500-w/2,y:centerY()-h/2,w,h,zoom:100,panX:50,panY:50,radius:0,color:white,angle:0,alpha:100});
    }
  });
}
inputFiles('addPhoto',files=>addImage(files[0],false));
inputFiles('replace',files=>addImage(files[0],true));
function localPoint(o,x,y){
  const a=-o.angle*Math.PI/180,dx=x-o.x-o.w/2,dy=y-o.y-o.h/2;
  return [dx*Math.cos(a)-dy*Math.sin(a)+o.w/2,dx*Math.sin(a)+dy*Math.cos(a)+o.h/2];
}
function coords(e){return point(e,board).map(n=>n*1000/board.width);}
function hit(x,y,imagesOnly=false){
  return doc.layers.findLastIndex(o=>{
    if(o.hidden||o.locked||(imagesOnly&&o.kind!=='image'))return false;
    const [u,v]=localPoint(o,x,y);
    return u>=0&&v>=0&&u<=o.w&&v<=o.h;
  });
}
dropFiles(board,(files,e)=>{
  const i=hit(...coords(e),true);
  if(i>=0)index=i;
  addImage(files[0],i>=0);
});
board.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const [x,y]=coords(e),o=active();
  let resize=false;
  if(o&&!o.hidden&&!o.locked){
    const [u,v]=localPoint(o,x,y);
    resize=Math.hypot(u-o.w,v-o.h)<16000/board.clientWidth;
  }
  const next=resize?index:hit(x,y);
  if(next<0)return;
  index=next;
  drag={x,y,resize,before:copy(active()),started:false};
  board.setPointerCapture(e.pointerId);sync();
};
board.onpointermove=e=>{
  if(!drag||!board.hasPointerCapture(e.pointerId))return;
  const [x,y]=coords(e),a=drag.before,o=active();
  if(!drag.started){change();drag.started=true;}
  if(drag.resize){
    const [u,v]=localPoint(a,x,y);
    const ratio=clamp(Math.max(u/a.w,v/a.h),Math.max(.08,3/Math.min(a.w,a.h)),Math.min(4000/Math.max(a.w,a.h),500/(a.size||1)));
    o.w=a.w*ratio;o.h=a.h*ratio;
    if(a.size)o.size=a.size*ratio;
  }else{
    o.x=clamp(a.x+x-drag.x,10-o.w,990);
    o.y=clamp(a.y+y-drag.y,10-o.h,2*centerY()-10);
  }
  redraw();
};
board.onlostpointercapture=()=>{drag=null;sync();};
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')||$('wait').open)return;
  const k=e.key.toLowerCase();
  if(e.ctrlKey||e.metaKey){
    const cmd={z:e.shiftKey?'redo':'undo',y:'redo',d:'dup',s:'save'}[k];
    if(cmd){e.preventDefault();$(cmd).click();}
  }else if(k==='delete')$('del').click();
  else if(k.startsWith('arrow')&&active()&&!active().locked){
    e.preventDefault();change();
    const n=e.shiftKey?10:1;
    active().x+=({arrowleft:-n,arrowright:n}[k]||0);
    active().y+=({arrowup:-n,arrowdown:n}[k]||0);sync();
  }
});

$('export').onclick=()=>job('Xuất thiết kế',async()=>{
  const c=surface(1,1),format=val('format');
  renderDesign(c,doc,doc.width);
  const blob=format==='PNG'?await png300(c):format==='JPG'?await jpegWithDpi(c,300):
    await a4Pdf(1,()=>c,c.width*25.4/300,c.height*25.4/300);
  c.width=0;
  return {blob,name:doc.name+'.'+format.toLowerCase()};
});

// Project files contain only active assets as local PNGs. Never load a URL from a project.
$('save').onclick=()=>job('Lưu dự án',async()=>{
  if(!validate({version:1,doc}))throw Error('Có lớp vượt giới hạn dự án. Hãy thu nhỏ lớp hoặc rút gọn nội dung.');
  const images={};
  for(const o of doc.layers){
    if(o.kind!=='image'||!o.asset.startsWith('user')||images[o.asset])continue;
    const src=assets.get(o.asset),c=surface(src.width,src.height);
    c.getContext('2d').drawImage(src,0,0);
    images[o.asset]=c.toDataURL('image/png');c.width=0;
  }
  const blob=new Blob([JSON.stringify({version:1,doc,images})],{type:'application/json'});
  if(blob.size>160*1024*1024)throw Error('Dự án vượt 160 MB. Hãy giảm kích thước ảnh.');
  revision=0;
  return {blob,name:doc.name+'.poster.json'};
});
function validate(project){
  const d=project?.doc;
  if(project?.version!==1||!d||!templates.some(t=>t.width===d.width&&t.height===d.height&&t.name===d.name)
    ||!Array.isArray(d.layers)||!/^#[a-f0-9]{6}$/i.test(d.bg)||d.layers.length>600)return false;
  const finite=n=>Number.isFinite(n)&&Math.abs(n)<=20000;
  return d.layers.every(o=>o&&[o.x,o.y,o.w,o.h,o.alpha,o.angle].every(finite)&&o.w>0&&o.h>0&&
    /^#[0-9a-f]{6}$/i.test(o.color)&&(
      o.kind==='shape'&&Object.hasOwn(forms,o.form)&&(o.radius===undefined||finite(o.radius)&&o.radius>=0)||
      o.kind==='text'&&typeof o.value==='string'&&o.value.length<=6000&&typeof o.font==='string'&&
        [o.size,o.curve,o.shadow,o.outline].every(finite)&&o.size>0&&/^#[a-f0-9]{6}$/i.test(o.edge)||
      o.kind==='image'&&[o.zoom,o.panX,o.panY,o.radius].every(finite)&&o.radius>=0&&
        /^(school|sunset|library|user\d+)$/.test(o.asset)));
}
inputFiles('open',([file])=>job('Mở dự án',async()=>{
  if(file.size>160*1024*1024)throw Error('Dự án vượt giới hạn 160 MB.');
  let project;
  try{project=JSON.parse(await file.text());}catch{throw Error('Tệp JSON không hợp lệ.');}
  if(!validate(project))throw Error('Đây không phải tệp dự án poster hợp lệ.');
  const mapped=new Map();
  for(const o of project.doc.layers){
    if(o.kind!=='image'||!o.asset.startsWith('user'))continue;
    if(!mapped.has(o.asset)){
      const png=project.images?.[o.asset];
      if(typeof png!=='string'||!png.startsWith('data:image/png;base64,iVBORw0KGgo'))throw Error('Thiếu ảnh trong dự án.');
      const bytes=Uint8Array.from(atob(png.split(',')[1]),ch=>ch.charCodeAt(0));
      const key='user'+(++sequence);
      assets.set(key,await decode(new Blob([bytes],{type:'image/png'})));
      mapped.set(o.asset,key);
    }
    o.asset=mapped.get(o.asset);
  }
  change();doc=project.doc;index=doc.layers.length-1;revision=0;sync();
}));
window.addEventListener('beforeunload',e=>{if(revision){e.preventDefault();e.returnValue='';}});
gallery();sync();
