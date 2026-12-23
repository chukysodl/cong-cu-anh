'use strict';
const W=1200,H=1200*210/297,map=$('map');
let items=[],selected=-1,mode='select',zoom=1,cx=W/2,cy=H/2,gesture=null,dirty=false;
const undoStack=[],redoStack=[];
const current=()=>items[selected];
const bg=()=>items.find(o=>o.type==='background');
const kind=o=>o.type==='background'?'Ảnh nền':drawModes[o.type]||symbolLibrary[o.type][0];
const rad=a=>a*Math.PI/180;
function object(type,x,y,extra={}){
  const [name,width,height,color]=symbolLibrary[type]||['',150,38,'#224b86'];
  return {type,x,y,width,height,color,angle:0,bend:0,dash:false,weight:4,label:'',locked:false,...extra};
}
function segment(type,a,b,extra={}){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  return object(type,(a[0]+b[0])/2,(a[1]+b[1])/2,{
    width:Math.max(2,Math.hypot(dx,dy)),angle:Math.atan2(dy,dx)*180/Math.PI,...extra});
}
// Layers contain primitives only. Keep image strings shared across undo entries.
function snapshot(stack){
  stack.push({items:items.map(o=>({...o})),selected});
  if(stack.length>60)stack.shift();
}
function change(){
  snapshot(undoStack);
  redoStack.length=0;dirty=true;
}
function restore(src,dst){
  if(!src.length)return;
  snapshot(dst);
  ({items,selected}=src.pop());
  dirty=true;choose('select');sync();
}
$('undo').onclick=()=>restore(undoStack,redoStack);
$('redo').onclick=()=>restore(redoStack,undoStack);
function demo(){
  const fence='#3c6862',edge='#1d5365';
  items=[
    segment('line',[120,140],[1080,140],{weight:7,color:edge}),
    segment('line',[120,140],[120,550],{weight:7,color:edge}),
    segment('curve',[120,550],[520,720],{bend:67,weight:7,color:edge}),
    segment('line',[1080,140],[1080,550],{weight:7,color:edge}),
    segment('curve',[680,720],[1080,550],{bend:67,weight:7,color:edge}),
    object('gate',600,704,{width:189,height:78,color:fence}),
    object('text',600,791,{width:149,height:32,label:'CỔNG CHÍNH'}),
    object('house',600,275,{width:295,height:185,label:'Nhà điều hành'}),
    object('house',295,256,{width:185,height:126,label:'Phòng học A'}),
    object('house',905,256,{width:185,height:126,label:'Phòng học B'}),
    segment('dimension',[120,92],[1080,92],{label:'48 m',color:'#6e7493',weight:2}),
    segment('line',[548,664],[548,414],{dash:true,weight:3,color:'#92a4ba'}),
    segment('line',[652,664],[652,414],{dash:true,weight:3,color:'#92a4ba'}),
    segment('arrow',[600,654],[600,449],{color:'#db553e',weight:7}),
    object('camera',700,681,{angle:-40}),
    object('desk',340,484),object('desk',340,582),object('car',842,483),object('car',842,579)
  ];
  for(const x of [185,1015])for(const y of [378,470,559])items.push(object('tree',x,y));
  selected=-1;resetView();choose('select');sync();
}
function choose(key){
  mode=key;
  if(map.childElementCount)draw();
  for(const b of $('paletteTools').children)b.setAttribute('aria-pressed',b.dataset.mode===key);
  $('help').textContent=key==='select'?'Kéo để di chuyển. Chấm xanh đổi cỡ hoặc nối đầu đường. Chấm cam xoay hoặc uốn cong.':
    key==='pan'?'Kéo trang để xem phần khác khi phóng to.':key==='text'?'Chạm vị trí đặt chữ rồi nhập nội dung.':'Kéo từ điểm đầu đến điểm cuối. Giữ Alt để bỏ bắt điểm tạm thời.';
  map.style.cursor=key==='pan'?'grab':key==='select'?'default':'crosshair';
}
for(const [key,name] of Object.entries(drawModes)){
  const b=button(name,()=>choose(key));b.dataset.mode=key;$('paletteTools').append(b);
}
for(const [key,[name,w,h,color]] of Object.entries(symbolLibrary)){
  const b=button(name,()=>{
    change();items.push(object(key,cx,cy));selected=items.length-1;choose('select');sync();
  });
  b.dataset.symbol=key;b.prepend(symbolIcon(key,color));$('stock').append(b);
}
function sizeBox(){
  const box=$('mapArea'),k=Math.min((box.clientWidth-24)/W,(box.clientHeight-24)/H);
  $('paperBox').style.width=W*k+'px';$('paperBox').style.height=H*k+'px';
}
new ResizeObserver(sizeBox).observe($('mapArea'));
function draw(){
  map.setAttribute('viewBox',[cx-W/zoom/2,cy-H/zoom/2,W/zoom,H/zoom].join(' '));
  map.replaceChildren(svgNode('rect',{width:W,height:H,fill:'white'}));
  if(bg())appendObject(bg(),0);
  if($('grid').checked){
    const step=num('spacing');
    const pattern=svgNode('pattern',{id:'squares',patternUnits:'userSpaceOnUse',width:step,height:step});
    pattern.append(svgNode('path',{d:'M 0 '+step+'V0H'+step,stroke:'#6680aa','stroke-opacity':.29,'stroke-width':1/zoom}));
    map.append(pattern,svgNode('rect',{width:W,height:H,fill:'url(#squares)','pointer-events':'none'}));
  }
  function appendObject(o,i){
    const g=graphic(o,true);
    g.dataset.index=i;
    if(o.locked)g.setAttribute('pointer-events','none');
    else g.style.cursor=mode==='select'?'move':'crosshair';
    map.append(g);
  }
  items.forEach((o,i)=>{if(o.type!=='background')appendObject(o,i);});
  const o=current();
  if(o&&!o.locked&&mode==='select'){
    const g=svgNode('g',{transform:transformOf(o)});
    const unit=W/(Math.max(180,map.clientWidth)*zoom);
    function handle(x,y,id,orange=false){
      const dot=svgNode('circle',{cx:x,cy:y,r:7*unit,fill:orange?'#de630d':'#244cec',stroke:'white','stroke-width':1.8*unit});
      dot.dataset.handle=id;dot.style.cursor='grab';g.append(dot);
    }
    if(isPath(o)){
      handle(-o.width/2,0,'start');handle(o.width/2,0,'end');
      if(o.type==='curve')handle(0,o.bend,'bend',true);
    }else{
      const x=o.width/2,y=o.height/2;
      g.append(svgNode('rect',{x:-x,y:-y,width:o.width,height:o.height,stroke:'#2459e8','stroke-width':unit*1.5,'stroke-dasharray':'6 4','pointer-events':'none'}));
      handle(x,y,'size');handle(0,-y-20*unit,'rotate',true);
    }
    map.append(g);
  }
  $('undo').disabled=!undoStack.length;$('redo').disabled=!redoStack.length;
  $('zoomReset').textContent=Math.round(zoom*100)+'%';
}
const properties=['width','height','angle','weight','label','color','dash','bend'];
function sync(){
  const o=current(),background=bg();
  $('bgLock').checked=background?.locked??true;
  $('bgLock').disabled=!background;
  $('fadeLabel').hidden=!background;
  if(background)$('fade').value=background.fade;
  $('empty').hidden=!!o;$('props').hidden=$('lock').hidden=!o;
  $('objectName').textContent=o?kind(o):'Thuộc tính';
  $('delete').disabled=$('dup').disabled=!o;
  if(o){
    $('lock').textContent=o.locked?'Mở khóa':'Khóa';
    const path=isPath(o);
    $('heightBox').hidden=path;$('bendBox').hidden=o.type!=='curve';
    $('weightBox').hidden=$('dashBox').hidden=!path;
    $('labelBox').hidden=$('color').parentElement.hidden=o.type==='background';
    for(const key of properties){
      const el=$(key);
      if(el.type==='checkbox')el.checked=o[key];
      else el.value=typeof o[key]==='number'?Math.round(o[key]):o[key];
    }
    for(const el of $('props').querySelectorAll('button,input'))el.disabled=o.locked;
    $('dup').disabled=o.locked||o.type==='background';
  }
  $('up').disabled=!o||o.locked||o===background||selected>=items.length-1;
  $('down').disabled=!o||o.locked||selected<=(background?1:0);
  $('layers').replaceChildren(...items.map((item,i)=>button((item.locked?'[Khóa] ':'')+kind(item)+(item.label?' · '+item.label:''),()=>{
    selected=i;choose('select');sync();
  },i===selected)).reverse());
  draw();
}
function locate(e){
  const r=map.getBoundingClientRect();
  return [cx+(e.clientX-r.left-r.width/2)*W/r.width/zoom,cy+(e.clientY-r.top-r.height/2)*H/r.height/zoom];
}
function anchorPoints(o){
  if(isPath(o))return endpoints(o);
  const points=[[o.x,o.y]];
  if(['gate','wall','fence'].includes(o.type)){
    const angle=rad(o.angle);
    for(const side of [-1,1]){
      const x=side*o.width*(o.type==='gate' ? .435 : .5);
      const y=o.type==='gate'?o.height*.2:0;
      points.push([o.x+x*Math.cos(angle)-y*Math.sin(angle),o.y+x*Math.sin(angle)+y*Math.cos(angle)]);
    }
  }
  return points;
}
function snapTo(pos,e,skip){
  if(!$('snap').checked||e.altKey)return pos;
  let nearest=10*W/map.clientWidth/zoom,result;
  items.forEach((o,i)=>{
    if(i===skip||o.type==='background')return;
    const points=anchorPoints(o);
    for(const p of points){
      const dist=Math.hypot(p[0]-pos[0],p[1]-pos[1]);
      if(dist<nearest){nearest=dist;result=p;}
    }
  });
  return result||pos.map(v=>Math.round(v/num('spacing'))*num('spacing'));
}
map.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  const start=locate(e);
  const target=e.target.closest('[data-index]');
  const handle=e.target.dataset.handle;
  if(mode==='select'&&!handle)selected=target?Number(target.dataset.index):-1;
  if(mode==='text'){
    const [x,y]=snapTo(start,e,-1);
    change();items.push(object('text',x,y,{label:'Chú thích'}));selected=items.length-1;
    choose('select');sync();$('label').select();return;
  }
  const drawing=!['select','pan'].includes(mode);
  if(!drawing&&mode!=='pan'&&!current()){sync();return;}
  gesture={start,origin:{...current()},action:handle||mode,drawing,moved:false};
  if(drawing)gesture.start=snapTo(start,e,-1);
  map.setPointerCapture(e.pointerId);sync();
};
map.onpointermove=e=>{
  if(!gesture||!map.hasPointerCapture(e.pointerId))return;
  const d=gesture,o=d.origin,action=d.action;
  const [x,y]=locate(e),dx=x-d.start[0],dy=y-d.start[1];
  if(action==='pan'){
    cx=clamp(cx-dx,W/zoom/2,W-W/zoom/2);
    cy=clamp(cy-dy,H/zoom/2,H-H/zoom/2);draw();return;
  }
  if(!d.moved){
    if(Math.hypot(dx,dy)<1)return;
    change();d.moved=true;
    if(d.drawing){items.push(null);selected=items.length-1;}
  }
  const end=d.drawing?null:current();
  if(d.drawing){
    items[selected]=segment(action==='dashed'?'line':action,d.start,snapTo([x,y],e,selected),{
      dash:action==='dashed',bend:action==='curve'?65:0,label:action==='dimension'?'10 m':''
    });
  }else if(action==='select'){
    const [u,v]=snapTo([o.x+dx,o.y+dy],e,selected);
    end.x=clamp(u,0,W);end.y=clamp(v,0,H);
  }else if(action==='rotate'){
    const degrees=Math.atan2(y-o.y,x-o.x)*180/Math.PI+90;
    end.angle=e.shiftKey?Math.round(degrees/15)*15:degrees;
  }else if(action==='start'||action==='end'){
    const ab=endpoints(o);
    ab[action==='start'?0:1]=snapTo([x,y],e,selected);
    const {x:u,y:v,width,angle}=segment(o.type,...ab);
    Object.assign(end,{x:u,y:v,width,angle});
  }else{
    const a=rad(o.angle),u=(x-o.x)*Math.cos(a)+(y-o.y)*Math.sin(a),v=(y-o.y)*Math.cos(a)-(x-o.x)*Math.sin(a);
    if(action==='size'){
      end.width=clamp(2*Math.abs(u),10,5000);
      end.height=clamp(e.shiftKey||o.type==='background'?end.width*o.height/o.width:2*Math.abs(v),10,5000);
    }else if(action==='bend')end.bend=clamp(v,-2000,2000);
  }
  draw();
};
map.onlostpointercapture=()=>{
  if(gesture?.drawing&&gesture.moved)choose('select');
  gesture=null;sync();
};
for(const id of [...properties,'fade']){
  const el=$(id);
  let editing=false;
  el.oninput=()=>{
    const o=id==='fade'?bg():current();
    if(!o||o.locked&&id!=='fade'||el.type==='number'&&!el.value)return;
    if(!editing)change();editing=true;
    o[id]=el.type==='checkbox'?el.checked:['range','number'].includes(el.type)?clamp(+el.value,+el.min,+el.max):el.value;
    if(id==='label'&&o.type==='text')o.width=clamp(o.label.length*o.height*.45,15,1140);
    draw();
  };
  el.onchange=el.onblur=()=>{if(editing){editing=false;sync();}};
}
$('lock').onclick=()=>{change();current().locked=!current().locked;sync();};
$('bgLock').onchange=()=>{change();bg().locked=$('bgLock').checked;sync();};
$('dup').onclick=()=>{
  change();const o=copy(current());o.x+=20;o.y+=20;
  items.push(o);selected=items.length-1;sync();
};
$('delete').onclick=()=>{change();items.splice(selected,1);selected=-1;sync();};
for(const [id,offset] of [['up',1],['down',-1]])$(id).onclick=()=>{
  change();const next=selected+offset;
  [items[selected],items[next]]=[items[next],items[selected]];selected=next;sync();
};
buttons('[data-align]',b=>{
  const o=current(),a=rad(o.angle);
  const w=Math.abs(o.width*Math.cos(a))+Math.abs(o.height*Math.sin(a));
  const h=Math.abs(o.width*Math.sin(a))+Math.abs(o.height*Math.cos(a));
  change();o.x=({left:w/2,center:W/2,right:W-w/2})[b.dataset.align]??o.x;
  o.y=({top:h/2,middle:H/2,bottom:H-h/2})[b.dataset.align]??o.y;sync();
});
$('grid').onchange=draw;$('spacing').onchange=draw;
function resetView(){zoom=1;cx=W/2;cy=H/2;draw();}
$('zoomReset').onclick=resetView;
$('zoomIn').onclick=()=>{zoom=Math.min(6,zoom*1.5);draw();};
$('zoomOut').onclick=()=>{zoom=Math.max(1,zoom/1.5);cx=clamp(cx,W/zoom/2,W-W/zoom/2);cy=clamp(cy,H/zoom/2,H-H/zoom/2);draw();};
$('blank').onclick=()=>{change();items=[];selected=-1;resetView();choose('select');sync();};
$('demo').onclick=()=>{change();demo();};

function addBackground([file]){
  job('Mở nền',async tick=>{
    const src=await decode(file,4500);
    const c=surface(src.width,src.height);c.getContext('2d').drawImage(src,0,0);
    const k=Math.min(W/src.width,H/src.height);
    const layer=object('background',W/2,H/2,{width:src.width*k,height:src.height*k,locked:true,fade:100,src:c.toDataURL('image/png')});
    src.close?.();c.width=0;tick();
    change();items=[layer,...items.filter(o=>o.type!=='background')];selected=-1;choose('select');sync();
  });
}
inputFiles('background',addBackground);dropFiles($('mapArea'),addBackground);
$('save').onclick=()=>{
  const blob=new Blob([JSON.stringify({version:1,items,paper:val('paper')})],{type:'application/json'});
  download(blob,'So-do.plan.json');dirty=false;
};
function valid(o,i){
  return o&&typeof o.type==='string'&&(Object.hasOwn(symbolLibrary,o.type)||isPath(o)||o.type==='text'||
    (i===0&&o.type==='background'&&typeof o.src==='string'&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(o.src)&&o.fade>=0&&o.fade<=100))
    &&typeof o.label==='string'&&o.label.length<=120&&typeof o.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)
    &&[o.x,o.y,o.angle,o.width,o.height,o.weight,o.bend].every(n=>Number.isFinite(n)&&Math.abs(n)<=20000)
    &&o.width>0&&o.height>0;
}
inputFiles('open',([file])=>job('Mở sơ đồ',async tick=>{
  if(file.size>160*1024*1024)throw Error('Dự án vượt 160 MB.');
  let data;
  try{data=JSON.parse(await file.text());}catch{throw Error('Không đọc được tệp dự án.');}
  if(data?.version!==1||!Array.isArray(data.items)||!data.items.every(valid)||!['A3','A4'].includes(data.paper))
    throw Error('Dự án sơ đồ không hợp lệ.');
  if(data.items[0]?.type==='background'){
    const im=new Image();im.src=data.items[0].src;await im.decode();
  }
  tick();change();items=data.items;selected=-1;$('paper').value=data.paper;
  choose('select');resetView();sync();dirty=false;
}));
$('export').onclick=()=>job('Xuất sơ đồ',async()=>{
  const [w,h]=val('paper')==='A3'?[420,297]:[297,210];
  const root=svgNode('svg',{width:w+'mm',height:h+'mm',viewBox:'0 0 '+W+' '+H});
  root.append(svgNode('rect',{width:W,height:H,fill:'white'}),...items.map(o=>graphic(o,false)));
  const svg=new Blob([new XMLSerializer().serializeToString(root)],{type:'image/svg+xml'});
  const name='So-do-'+val('paper');
  if(val('format')==='SVG')return {name:name+'.svg',blob:svg};
  const image=new Image(),url=URL.createObjectURL(svg);
  try{
    image.src=url;await image.decode();
    const c=surface(mmToPx(w,300),mmToPx(h,300));
    c.getContext('2d').drawImage(image,0,0,c.width,c.height);
    const pdf=val('format')==='PDF';
    const blob=pdf?await a4Pdf(1,()=>c,w,h):await png300(c);
    c.width=0;return {name:name+(pdf?'.pdf':'.png'),blob};
  }finally{URL.revokeObjectURL(url);}
});
document.addEventListener('keydown',e=>{
  if(gesture||e.target.matches('input,textarea,select')||$('wait').open)return;
  if(e.ctrlKey||e.metaKey){
    const cmd={z:e.shiftKey?'redo':'undo',y:'redo',d:'dup',s:'save'}[e.key.toLowerCase()];
    if(cmd){e.preventDefault();$(cmd).click();}
  }else if(e.key==='Delete')$('delete').click();
});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
sizeBox();choose('select');sync();
