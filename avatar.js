'use strict';
const board=$('board'),past=[],future=[],fonts=['Arial','Palatino Linotype','Times New Roman','Cambria','Calibri','Tahoma','Verdana','Segoe UI','Segoe Script','Segoe Print','Comic Sans MS','Impact','Georgia','Courier New'];
assets.set('demo',demoPortraits()[0].src);
const userFiles=new Map();
let doc=copy(artTemplates[0]),index=0,drag=null,drawing=false,dirty=false,last={boxes:[]},frame=0,sequence=0;
const layer=()=>doc.layers[index],H=()=>unitHeight(doc);
function change(){remember(past,{doc,index});future.length=0;dirty=true;}
function step(from,to){if(!from.length)return;remember(to,{doc,index});({doc,index}=from.pop());dirty=true;sync();}
$('undo').onclick=()=>step(past,future);$('redo').onclick=()=>step(future,past);

function paint(){cancelAnimationFrame(frame);frame=requestAnimationFrame(paintNow);}
function paintNow(){
  const w=Math.round(Math.min(1400,doc.width));
  last=renderArt(board,doc,w,{selected:index,guides:$('guides').checked});
  if(drag?.type==='draw'){
    const g=board.getContext('2d');g.lineWidth=5;g.strokeStyle='#d8662a';g.beginPath();drag.pts.forEach(p=>g.lineTo(...p));g.stroke();
  }
  const notes=[];
  if(last.outside)notes.push('Có chữ vượt ra ngoài khung.');
  if(last.shrunk)notes.push('Chữ dài hơn đường hoặc bề rộng nên đã tự thu nhỏ.');
  const o=layer();
  if(o?.kind==='text'&&/[^\u0000-\u00ff]/.test(o.value)&&fontState(o.font))notes.push('Phông '+o.font+' '+fontState(o.font)+'. '+(vietFont.replacement(o.font)?'Trang đang vẽ bằng '+vietFont.replacement(o.font)+' để dấu không bị rời.':'Chọn phông khác để chữ đều nét.'));
  $('warning').textContent=notes.join(' ');
  exportInfo();
}
const props=[...document.querySelectorAll('[data-prop],[data-doc]')];
function fillInputs(){
  const o=layer();
  for(const el of props){
    const v=(el.dataset.doc?doc:o)?.[el.dataset.prop||el.dataset.doc];
    if(v===undefined||v===null)continue;
    if(el.type==='checkbox')el.checked=v;else if(el!==document.activeElement||el.type==='range')el.value=typeof v==='number'?Math.round(v):v;
    if(el.type==='range')el.nextElementSibling.textContent=el.value;
  }
}
function sync(){
  const o=layer();
  $('name').textContent=doc.name;$('undo').disabled=!past.length;$('redo').disabled=!future.length;
  $('textTools').hidden=o?.kind!=='text';$('shapeTools').hidden=o?.kind!=='shape';$('common').hidden=!o;
  $('photoTools').hidden=!assets.has(doc.photo);$('clearPhoto').disabled=!doc.photo;
  $('size').value=doc.size;$('cornerBox').hidden=doc.shape==='circle';$('guideBox').hidden=!doc.safe;
  $('crop').disabled=doc.shape!=='circle';if($('crop').disabled)$('crop').value='shape';
  if(o){
    if(o.kind==='text'){
      if(!fonts.includes(o.font)){fonts.push(o.font);fontOptions();}
      for(const el of document.querySelectorAll('[data-for]'))el.hidden=!el.dataset.for.split(' ').includes(o.path);
    }
    $('hide').textContent=o.hidden?'Hiện':'Ẩn';$('up').disabled=index===doc.layers.length-1;$('down').disabled=index===0;
  }
  $('drawPath').setAttribute('aria-pressed',drawing);
  $('layers').replaceChildren(...doc.layers.map((v,i)=>button((v.hidden?'[Ẩn] ':'')+(v.kind==='text'?v.value.replace(/\n/g,' / ').slice(0,60)||'Chữ':forms[v.form]),()=>{index=i;sync();},i===index)).reverse());
  fillInputs();paint();
}
for(const el of props){
  let editing=false;
  el.oninput=()=>{
    const key=el.dataset.doc||el.dataset.prop;
    if((!el.dataset.doc&&!layer())||(el.type==='number'&&!el.value))return;
    if(!editing)change();
    editing=true;
    const into=el.dataset.doc?doc:layer();
    into[key]=el.type==='checkbox'?el.checked:['number','range'].includes(el.type)?clamp(+el.value,+el.min,+el.max):el.value;
    if(el.type==='range')el.nextElementSibling.textContent=el.value;
    if(key==='path'&&into.path==='free'&&!into.pts){into.pts=[[-350,60],[-180,-50],[0,-80],[180,-50],[350,60]];}
    if(el.tagName==='SELECT'||key==='value')sync();else paint();
  };
  el.onchange=el.onblur=()=>{editing=false;};
}
artSizes.forEach(s=>$('size').add(new Option(s.name,s.id)));
Object.entries(ringStyles).forEach(([k,v])=>$('ring').add(new Option(v,k)));
Object.entries(forms).forEach(([k,v])=>$('form').add(new Option(v,k)));
// Phông thiếu chữ có dấu sẽ bị trình duyệt ghép tạm bằng phông khác, chữ trông lệch.
const fontStates=new Map();
function fontState(name){
  if(fontStates.has(name))return fontStates.get(name);
  const g=surface(1,1).getContext('2d'),width=(text,back)=>{vietFont.raw(g,'80px "'+name+'",'+back);return g.measureText(text).width;};
  const missing=text=>Array.from(text).some(ch=>Math.abs(width(ch,'monospace')-width(ch,'serif'))>.5);
  const state=missing('Wi')?'chưa có trên máy':missing('ềừấỹặợ')?'thiếu dấu Việt':'';
  fontStates.set(name,state);return state;
}
function fontOptions(){
  const old=layer()?.font;
  $('font').replaceChildren(...fonts.map(f=>{const s=fontState(f);return new Option(f+(s?' ('+s+')':''),f);}));
  if(old)$('font').value=old;
}
fontOptions();
$('size').onchange=()=>{
  const s=artSizes.find(v=>v.id===val('size')),old=H();change();
  Object.assign(doc,{size:s.id,width:s.width,height:s.height,shape:s.shape,safe:s.safe||null});
  for(const o of doc.layers)o.y=o.y/old*H();
  sync();
};
$('guides').onchange=paint;

// Mẫu và kiểu chữ
$('samples').append(...artTemplates.map(t=>{
  const c=surface(1,1),k=Math.min(1,1.8*78/ (170*t.height/t.width));renderArt(c,t,Math.round(170*Math.max(.35,k)));
  const b=button(t.name,()=>{change();const keep=userFiles.has(doc.photo)&&t.photo?{photo:doc.photo}:{};doc={...copy(t),...keep};index=0;drawing=false;sync();});
  b.prepend(c);return b;
}));
$('looks').append(...looks.map(([name,values])=>{
  const c=surface(150,64),g=c.getContext('2d');rect(g,name==='Trơn'||name==='Bóng mềm'||name==='Neon'?'#334173':'#dfe5f2',0,0,150,64);
  g.translate(75,32);g.scale(.32,.32);drawArtText(g,{...textDefaults,value:'Chữ',size:120,w:900,...noEffects,...values},.32);
  const b=button(name,()=>{change();Object.assign(layer(),noEffects,values);sync();});b.prepend(c);return b;
}));

// Lớp
function insert(o){change();doc.layers.push(o);index=doc.layers.length-1;drawing=false;sync();}
$('addText').onclick=()=>{insert({...textDefaults,value:'Nhập chữ',y:H()/2,...look('Bóng mềm')});$('words').focus();$('words').select();};
$('addPoem').onclick=()=>{
  insert({...textDefaults,value:'Dòng thơ thứ nhất\nDòng thơ thứ hai\n— Tên tác giả',y:H()*.6,size:56,font:'Palatino Linotype',bold:false,italic:true,leading:160,w:840,shadow:12,shadowAlpha:75});$('words').focus();$('words').select();
  say('Dán bài thơ vào ô Nội dung, mỗi câu một dòng. Kiểm tra quyền sử dụng khi đăng tác phẩm của người khác.');
};
$('addShape').onclick=()=>insert({...shapeDefaults,y:H()/2,w:180,h:180});
$('dup').onclick=()=>{const o=copy(layer());o.x+=24;o.y+=24;insert(o);};
$('del').onclick=()=>{change();doc.layers.splice(index,1);index=Math.min(index,doc.layers.length-1);sync();};
$('hide').onclick=()=>{change();layer().hidden=!layer().hidden;sync();};
$('center').onclick=()=>{
  change();const o=layer(),b=last.boxes[index]||[0,0,0,0],round=o.path==='circle';
  o.x=500-(round?0:b[0]+b[2]/2);if(round)o.y=H()/2;sync();
};
for(const [id,d] of [['up',1],['down',-1]])$(id).onclick=()=>{change();const l=doc.layers;[l[index],l[index+d]]=[l[index+d],l[index]];index+=d;sync();};
$('drawPath').onclick=()=>{drawing=!drawing;sync();if(drawing)say('Kéo một nét trên ảnh từ trái sang phải. Chữ sẽ chạy theo nét đó.');};

// Thao tác trên ảnh
const unit=e=>point(e,board).map(v=>v*1000/board.width);
function local(o,[x,y]){const a=-o.angle*Math.PI/180,dx=x-o.x,dy=y-o.y;return [dx*Math.cos(a)-dy*Math.sin(a),dx*Math.sin(a)+dy*Math.cos(a)];}
function pick(p){
  for(let i=doc.layers.length-1;i>=0;i--){
    const o=doc.layers[i],b=last.boxes[i];if(!b||o.hidden)continue;
    const [x,y]=local(o,p);
    if(o.path==='circle'){const r=Math.hypot(x,y);if(Math.abs(r-o.radius)<o.size*.75&&x>b[0]-10&&x<b[0]+b[2]+10&&y>b[1]-10&&y<b[1]+b[3]+10)return i;}
    else if(x>=b[0]&&y>=b[1]&&x<=b[0]+b[2]&&y<=b[1]+b[3])return i;
  }
  return -1;
}
board.onpointerdown=e=>{
  if(e.button)return;
  board.setPointerCapture(e.pointerId);
  const p=unit(e),o=layer(),b=last.boxes[index],u=1000/board.clientWidth;
  if(drawing&&o?.kind==='text'){drag={type:'draw',pts:[p]};return;}
  if(o&&b&&!o.hidden){
    const [x,y]=local(o,p);
    if(Math.hypot(x-b[0]-b[2],y-b[1]-b[3])<16*u){change();drag={type:'size',d:Math.max(5,Math.hypot(x,y)),start:copy(o)};return;}
    if(Math.hypot(x-b[0]-b[2]/2,y-turnHandle(o,b,u))<16*u){change();drag={type:'turn',a:Math.atan2(p[1]-o.y,p[0]-o.x),start:o.angle};return;}
  }
  const i=pick(p);
  if(i>=0){if(i!==index){index=i;sync();}drag={type:'move',p,x:layer().x,y:layer().y,moved:false};}
  else if(assets.has(doc.photo))drag={type:'photo',p,x:doc.photoX,y:doc.photoY,moved:false};
};
board.onpointermove=e=>{
  if(!drag)return;
  const p=unit(e),o=layer();
  if(drag.type==='draw'){const q=drag.pts.at(-1);if(Math.hypot(p[0]-q[0],p[1]-q[1])>12)drag.pts.push(p);paint();return;}
  if(drag.type==='size'){
    const k=clamp(Math.hypot(...local(o,p))/drag.d,.08,12),s=drag.start;
    if(o.kind==='shape'){o.w=clamp(s.w*k,10,2000);o.h=clamp(s.h*k,10,2000);}
    else{o.size=clamp(s.size*k,8,700);if(o.path==='line')o.w=clamp(s.w*k,100,1000);if(o.path==='circle')o.radius=clamp(s.radius*k,60,700);if(o.pts)o.pts=s.pts.map(v=>[v[0]*k,v[1]*k]);}
  }
  if(drag.type==='turn'){let a=drag.start+(Math.atan2(p[1]-o.y,p[0]-o.x)-drag.a)*180/Math.PI;a=((a+180)%360+360)%360-180;o.angle=Math.abs(a)<2?0:Math.round(a*10)/10;}
  if(drag.type==='move'||drag.type==='photo'){
    const dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];
    if(!drag.moved){if(Math.hypot(dx,dy)<3)return;change();drag.moved=true;}
    if(drag.type==='move'){
      const t=layer();t.x=clamp(drag.x+dx,-500,1500);t.y=clamp(drag.y+dy,-500,H()+500);if(Math.abs(t.x-500)<5&&!e.altKey)t.x=500;
    }else{
      const s=assets.get(doc.photo),k=(doc.photoFit==='contain'?Math.min(1000/s.width,H()/s.height):Math.max(1000/s.width,H()/s.height))*doc.photoZoom/100,rw=1000-s.width*k,rh=H()-s.height*k;
      if(Math.abs(rw)>1)doc.photoX=clamp(drag.x+dx/rw*100,0,100);if(Math.abs(rh)>1)doc.photoY=clamp(drag.y+dy/rh*100,0,100);
    }
  }
  fillInputs();paint();
};
board.onpointerup=board.onpointercancel=()=>{
  const d=drag;drag=null;
  if(d?.type==='draw'){
    drawing=false;
    if(d.pts.length<4)say('Nét quá ngắn. Hãy vẽ dài hơn.');
    else{
      let pts=d.pts;
      for(let n=0;n<2;n++)pts=[pts[0],...pts.slice(1).flatMap((b,i)=>{const a=pts[i];return [[a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]];}),pts.at(-1)];
      const cx=(Math.min(...pts.map(p=>p[0]))+Math.max(...pts.map(p=>p[0])))/2,cy=(Math.min(...pts.map(p=>p[1]))+Math.max(...pts.map(p=>p[1])))/2;
      change();Object.assign(layer(),{path:'free',angle:0,x:cx,y:cy,pts:pts.map(p=>[+(p[0]-cx).toFixed(1),+(p[1]-cy).toFixed(1)])});
    }
    sync();
  }else if(d)sync();
};
board.onkeydown=e=>{
  const o=layer(),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(o&&d){e.preventDefault();change();o.x+=d[0]*(e.shiftKey?20:4);o.y+=d[1]*(e.shiftKey?20:4);layer().x=o.x;layer().y=o.y;sync();}
  if(o&&e.key==='Delete')$('del').click();
};
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||/TEXTAREA|SELECT/.test(e.target.tagName)||(e.target.tagName==='INPUT'&&e.target.type!=='range'))return;
  const k=e.key.toLowerCase();
  if(k==='z'&&!e.shiftKey){e.preventDefault();step(past,future);}
  if(k==='y'||(k==='z'&&e.shiftKey)){e.preventDefault();step(future,past);}
});

// Ảnh, phông, dự án
function loadPhoto([file]){
  job('Đọc ảnh',async()=>{
    const src=await decode(file,8192),id='user'+(++sequence);
    assets.set(id,src);userFiles.set(id,file);change();Object.assign(doc,{photo:id,photoZoom:100,photoX:50,photoY:50});sync();
  });
}
inputFiles('photo',loadPhoto);dropFiles($('stage'),loadPhoto);
$('clearPhoto').onclick=()=>{change();doc.photo='';sync();};
inputFiles('fontFile',([file])=>job('Đọc phông chữ',async()=>{
  const name=file.name.replace(/\.[^.]+$/,'').replace(/["\\]/g,'').slice(0,60);
  try{const face=new FontFace(name,await file.arrayBuffer());await face.load();document.fonts.add(face);}catch{throw Error('Tệp phông không đọc được.');}
  if(!fonts.includes(name))fonts.unshift(name);
  fontStates.delete(name);vietFont.forget(name);fontOptions();
  if(layer()?.kind==='text'){change();layer().font=name;}
  sync();say('Đã thêm phông '+name+'. Kiểm tra dấu tiếng Việt, phông không nằm trong tệp dự án.');
}));
async function dataUrl(blob){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob);});}
$('save').onclick=()=>job('Lưu dự án',async()=>{
  const file=userFiles.get(doc.photo),data={format:'cong-cu-anh/avatar',version:1,doc,photo:file?{name:file.name,data:await dataUrl(file)}:null};
  dirty=false;return {name:'thiet-ke-'+doc.size+'.json',blob:new Blob([JSON.stringify(data)],{type:'application/json'})};
});
function safeObject(input,defaults){
  const out={...defaults};
  for(const [k,d] of Object.entries(defaults)){
    const v=input?.[k];
    if(typeof d==='number'&&Number.isFinite(v))out[k]=clamp(v,-3000,3000);
    else if(typeof d==='boolean')out[k]=!!v;
    else if(typeof d==='string'&&typeof v==='string'&&(!d.startsWith('#')||/^#[0-9a-f]{6}$/i.test(v)))out[k]=v.slice(0,3000);
  }
  return out;
}
function safeDoc(input){
  if(!input||!Array.isArray(input.layers))throw Error('Dự án không hợp lệ.');
  const s=artSizes.find(v=>v.id===input.size);if(!s)throw Error('Dự án dùng kích thước không hỗ trợ.');
  const next=safeObject(input,docDefaults);
  Object.assign(next,{size:s.id,width:s.width,height:s.height,shape:s.shape,safe:s.safe||null,ringWidth:clamp(next.ringWidth,0,180),corner:clamp(next.corner,0,300),shade:clamp(next.shade,0,100),photoZoom:clamp(next.photoZoom,50,400)});
  if(!ringStyles[next.ring])next.ring='none';
  next.layers=input.layers.slice(0,100).map(o=>{
    if(o?.kind==='shape'){const r=safeObject(o,shapeDefaults);if(!forms[r.form])r.form='flower';return {...r,kind:'shape',hidden:!!o.hidden,alpha:clamp(r.alpha,0,100)};}
    const r={...safeObject(o,textDefaults),kind:'text',hidden:!!o?.hidden};
    const good=Array.isArray(o?.pts)&&o.pts.length>1&&o.pts.length<5000&&o.pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite));
    r.pts=good?o.pts.map(p=>p.slice()):null;
    if(!['line','arc','circle','wave','free'].includes(r.path)||(r.path==='free'&&!good))r.path='line';
    for(const [k,a,b] of [['size',8,700],['w',100,1000],['radius',60,700],['bend',-100,100],['leading',80,260],['alpha',0,100],['shadowAlpha',0,100],['shadow',0,60],['glow',0,60],['depth',0,60],['outline',0,40],['outer',0,50],['spacing',-8,60]])r[k]=clamp(r[k],a,b);
    return r;
  });
  return next;
}
inputFiles('open',([file])=>job('Mở dự án',async()=>{
  let data;try{data=JSON.parse(await file.text());}catch{throw Error('Tệp dự án không đọc được.');}
  if(data?.format!=='cong-cu-anh/avatar'||data.version!==1)throw Error('Đây không phải dự án của Studio sáng tạo.');
  const next=safeDoc(data.doc);
  if(data.photo){
    const m=/^data:(image\/(?:png|jpeg|webp|gif|bmp|avif));base64,(.+)$/.exec(data.photo.data||'');if(!m)throw Error('Ảnh trong dự án không hợp lệ.');
    const f=new File([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],String(data.photo.name||'anh'),{type:m[1]}),src=await decode(f,8192),id='user'+(++sequence);
    assets.set(id,src);userFiles.set(id,f);next.photo=id;
  }else if(!assets.has(next.photo)||next.photo.startsWith('user'))next.photo='';
  change();doc=next;index=0;sync();dirty=false;
}));
window.addEventListener('beforeunload',e=>{if(dirty)e.preventDefault();});

// Xuất
function outSize(){const long=num('scale'),k=long?long/Math.max(doc.width,doc.height):1;return [Math.round(doc.width*k),Math.round(doc.height*k)];}
function exportInfo(){
  const [w,h]=outSize(),mp=w*h/1e6;
  $('dims').textContent=w+' × '+h+' px • '+mp.toFixed(1)+' MP';
  const notes=[],s=assets.get(doc.photo),scale=last.upscale*w/board.width;
  if(s&&val('background')!=='art'&&scale>1.4)notes.push('Ảnh nguồn '+s.width+' × '+s.height+' px đang phóng khoảng '+scale.toFixed(1)+' lần. Chữ vẫn sắc nét nhưng ảnh không có thêm chi tiết.');
  if(mp>25)notes.push('Cần khoảng '+Math.round(mp*4*1.6)+' MB bộ nhớ trống. Nếu máy không đủ, trang sẽ báo và giữ nguyên thiết kế.');
  notes.push('JPG không có nền trong suốt.');
  if(doc.shape==='circle'&&val('crop')==='square')notes.push('Nền phủ kín hình vuông, nền tảng sẽ tự cắt tròn.');
  $('exportNote').textContent=notes.join(' ');
}
for(const id of ['scale','background','crop'])$(id).onchange=exportInfo;
for(const type of ['png','jpg'])$(type).onclick=()=>job('Dựng ảnh',async tick=>{
  const [w,h]=outSize(),c=bigSurface(w,h);
  try{
    await new Promise(r=>setTimeout(r,30));tick();
    const full=val('crop')==='square'&&doc.shape==='circle',use=full?{...doc,shape:'rect',corner:0}:doc;
    if(full){
      // Phần ngoài vòng lấy nền kéo dài. Viền tròn và chữ giữ đúng chỗ.
      renderArt(c,{...use,ring:'none',layers:[]},w,{background:val('background'),base:type==='jpg'?'#ffffff':null});
      const top=bigSurface(w,h);renderArt(top,{...doc,bg:'none',photo:''},w,{});c.getContext('2d').setTransform(1,0,0,1,0,0);c.getContext('2d').drawImage(top,0,0);top.width=0;
    }else renderArt(c,use,w,{background:val('background'),base:type==='jpg'?'#ffffff':null});
    tick();await new Promise(r=>setTimeout(r,0));
    let blob;
    try{blob=type==='jpg'?await jpegWithDpi(c,300):await png300(c);}catch{throw Error('Không nén được ảnh '+w+' × '+h+' px trên máy này. Hãy chọn cỡ nhỏ hơn.');}
    return {name:plainFile(doc.name)+'-'+w+'x'+h+'.'+type,blob};
  }finally{c.width=c.height=0;}
});
const plainFile=s=>s.toLowerCase().replaceAll('đ','d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-');
$('guides').checked=true;
sync();
