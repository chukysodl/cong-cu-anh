'use strict';
// IMG-19. Giao diện studio chân dung. Ảnh gốc giữ nguyên, mọi chỉnh sửa là thông số.
const freshPlace=()=>({points:null,zoom:100,turn:0,x:0,y:0}),freshCut=()=>({tolerance:50,soft:30,strokes:[]});
const freshDoc=()=>({person:'',size:'3x4',frame:{head:68,top:10},back:{type:'keep',color:'#ffffff',color2:'#9fc4ee',image:''},photos:[]});
let doc=freshDoc(),current=0,tab='align',view='frame',brush='',past=[],future=[],dirty=false,drag=null,queue=0,mattes=new Map();
const files=new Map(),sizeOf=()=>idSizes.find(s=>s.id===doc.size),item=()=>doc.photos[current];
const change=()=>{remember(past,{doc,current});future=[];dirty=true;};
const plain=s=>s.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _-]/gu,'').trim().slice(0,50)||'chan-dung';

// Mặt nạ tính lại khi mức nhận nền, độ mềm hoặc nét cọ đổi.
function matteFor(p){
  if(doc.back.type==='keep')return null;
  const key=JSON.stringify(p.cut),old=mattes.get(p.id);
  if(old?.key===key)return old.value;
  const value=matteOf(files.get(p.file).src,p.cut);mattes.set(p.id,{key,value});return value;
}
function live(p){const f=files.get(p.file);if(f.tone===undefined)f.tone=skinTone(f);return {src:f.src,place:p.place,light:p.light,tone:f.tone,matte:matteFor(p)};}
const backImage=()=>files.get(doc.back.image)?.src;
const shot=(p,W,H)=>renderPortrait(live(p),W,H,doc.frame,doc.back,backImage());
function fullShot(p){const s=sizeOf();return shot(p,mmToPx(s.w,300),mmToPx(s.h,300));}

// ---- Vẽ
let photoBox=null;
function paint(){
  if(queue)return;
  queue=requestAnimationFrame(()=>{queue=0;draw();});
}
function draw(){
  const c=$('view'),p=item(),r=$('stage').getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);
  $('blank').hidden=!!p;c.hidden=!p;if(!p)return;
  c.width=Math.max(50,Math.round(r.width*dpr));c.height=Math.max(50,Math.round(r.height*dpr));
  const g=c.getContext('2d'),s=sizeOf();
  if(view==='frame'){
    const k=Math.min(c.width*.92/s.w,c.height*.92/s.h),w=Math.round(s.w*k),h=Math.round(s.h*k),x=Math.round((c.width-w)/2),y=Math.round((c.height-h)/2);
    photoBox={x,y,w,h};
    if(doc.back.type==='none')for(let j=0;j<h;j+=16)for(let i=0;i<w;i+=16)rect(g,(i+j)/16%2?'#dfe4ee':'#fff',x+i,y+j,Math.min(16,w-i),Math.min(16,h-j));
    const raw=$('before').checked,q=live(p);
    g.drawImage(raw?renderPortrait({...q,light:{...portraitDefaults},matte:null},w,h,doc.frame,{type:'keep'}):renderPortrait(q,w,h,doc.frame,doc.back,backImage()),x,y);
    if(tab==='align'){
      g.setLineDash([7*dpr,6*dpr]);g.lineWidth=1.3*dpr;g.strokeStyle='#2949d8b0';
      const a=y+h*doc.frame.top/100,b=a+h*doc.frame.head/100;
      g.beginPath();for(const v of p.place.points?[a,b]:[]){g.moveTo(x,v);g.lineTo(x+w,v);}g.moveTo(x+w/2,y);g.lineTo(x+w/2,y+h);g.stroke();g.setLineDash([]);
    }
  }else{
    const src=files.get(p.file).src,k=Math.min(c.width*.96/src.width,c.height*.96/src.height),w=src.width*k,h=src.height*k,x=(c.width-w)/2,y=(c.height-h)/2;
    photoBox={x,y,w,h};
    g.drawImage(src,x,y,w,h);
    if(tab==='back'&&doc.back.type!=='keep'){
      const m=matteFor(p),o=surface(m.mask.width,m.mask.height),q=o.getContext('2d');
      rect(q,'#e0315b',0,0,o.width,o.height);q.globalCompositeOperation='destination-out';q.drawImage(m.mask,0,0);
      g.globalAlpha=.58;g.drawImage(o,x,y,w,h);g.globalAlpha=1;
      if(drag?.line){g.strokeStyle=brush==='keep'?'#13a57a99':'#e0315b99';g.lineWidth=num('brush')/500*Math.max(w,h);g.lineCap=g.lineJoin='round';g.beginPath();drag.line.forEach(([a,b],i)=>i?g.lineTo(x+a*w,y+b*h):g.moveTo(x+a*w,y+b*h));if(drag.line.length===1)g.lineTo(x+drag.line[0][0]*w+.1,y+drag.line[0][1]*h);g.stroke();}
    }
    if(tab==='align'&&p.place.points){
      const P=p.place.points.map(([a,b])=>[x+a*w,y+b*h]);
      g.lineWidth=2*dpr;g.strokeStyle='#fff';g.beginPath();g.moveTo(...P[0]);g.lineTo(...P[1]);g.moveTo(...P[2]);g.lineTo(...P[3]);g.stroke();
      ['Mắt trái ảnh','Mắt phải ảnh','Đỉnh đầu','Cằm'].forEach((name,i)=>{
        oval(g,'#fff',...P[i],9*dpr);oval(g,'#2949d8',...P[i],6.5*dpr);g.font=600+' '+12*dpr+'px "Segoe UI",sans-serif';const tw=g.measureText(name).width,left=i===0?P[i][0]-tw-20*dpr:P[i][0]+14*dpr;
        rect(g,'#13204bdd',left-5*dpr,P[i][1]-9*dpr,tw+10*dpr,18*dpr,5*dpr);g.fillStyle='#fff';g.textBaseline='middle';g.fillText(name,left,P[i][1]);
      });
    }
  }
  const px=[mmToPx(s.w,300),mmToPx(s.h,300)],t=placement(live(p),...px,doc.frame),warn=[];
  if(doc.back.type==='keep'&&gaps(live(p),...px,doc.frame))warn.push('Khung vượt ra ngoài ảnh, phần trống sẽ trắng.');
  if(t.scale>1.35)warn.push('Ảnh gốc nhỏ, bản in phải phóng '+t.scale.toFixed(1)+' lần nên sẽ mềm nét.');
  $('note').textContent=s.name+' • '+px.join(' × ')+' px • 300 dpi. '+warn.join(' ');
}

// ---- Kéo trên ảnh
const local=e=>{const [x,y]=point(e,$('view'));return [(x-photoBox.x)/photoBox.w,(y-photoBox.y)/photoBox.h];};
$('view').onpointerdown=e=>{
  const p=item();if(!p||e.button)return;
  const q=local(e);$('view').setPointerCapture(e.pointerId);
  if(view==='frame'){change();drag={from:q,x:p.place.x,y:p.place.y};}
  else if(tab==='align'&&p.place.points){
    const near=p.place.points.map(([x,y])=>Math.hypot((x-q[0])*photoBox.w,(y-q[1])*photoBox.h)),i=near.indexOf(Math.min(...near));
    if(near[i]<60){change();drag={point:i};}
  }else if(tab==='back'&&brush&&doc.back.type!=='keep')drag={line:[q]};
};
$('view').onpointermove=e=>{
  if(!drag)return;const p=item(),q=local(e);
  if(drag.from){p.place.x=drag.x+q[0]-drag.from[0];p.place.y=drag.y+q[1]-drag.from[1];}
  else if(drag.point!=null)p.place.points[drag.point]=q.map(v=>clamp(v,0,1));
  else drag.line.push(q);
  paint();
};
$('view').onpointerup=$('view').onpointercancel=()=>{
  if(!drag)return;const line=drag.line;drag=null;
  if(line){change();item().cut.strokes.push({keep:brush==='keep',r:num('brush')/1000,pts:line.map(v=>v.map(n=>+n.toFixed(4)))});}
  sync();
};

// ---- Đồng bộ
function slide(el,v){el.value=v;const o=el.parentElement.querySelector('output');if(o)o.textContent=el.value;}
function sync(){
  current=clamp(current,0,Math.max(0,doc.photos.length-1));
  const p=item();
  if($('person')!==document.activeElement)$('person').value=doc.person;
  $('size').value=doc.size;slide($('head'),doc.frame.head);slide($('top'),doc.frame.top);
  $('backType').value=doc.back.type;$('color').value=doc.back.color;$('color2').value=doc.back.color2;
  $('backTools').hidden=doc.back.type==='keep';$('color2Box').hidden=doc.back.type!=='gradient';$('backFileBox').hidden=doc.back.type!=='image';
  $('colors').hidden=!['color','gradient'].includes(doc.back.type);$('color').parentElement.parentElement.hidden=$('colors').hidden;
  if(p){
    for(const el of document.querySelectorAll('[data-place]'))slide(el,p.place[el.dataset.place]);
    for(const el of document.querySelectorAll('[data-light]'))slide(el,p.light[el.dataset.light]);
    for(const el of document.querySelectorAll('[data-cut]'))slide(el,p.cut[el.dataset.cut]);
  }
  slide($('brush'),val('brush'));
  if(doc.back.type==='none')$('format').value='png';$('format').disabled=doc.back.type==='none';
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  for(const id of ['export','zip','pdf','save','marks','lightAll'])$(id).disabled=!p;
  for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
  for(const b of document.querySelectorAll('[data-brush]'))b.setAttribute('aria-pressed',b.dataset.brush===brush);
  list();paint();sheet();
}
function list(){
  $('photos').replaceChildren(...doc.photos.map((p,i)=>{
    const d=document.createElement('div'),c=surface(116,116),name=document.createElement('b'),row=document.createElement('span');
    cover(c.getContext('2d'),photo(files.get(p.file).src,''),0,0,116,116);
    name.textContent=p.name;row.className='flex';if(i===current)d.setAttribute('aria-current','true');
    row.append(button('Chọn',()=>{current=i;sync();}),button('Đổi tên',()=>{const v=prompt('Tên ảnh',p.name);if(v?.trim()){change();p.name=v.trim().slice(0,60);sync();}}),button('Bỏ',()=>{if(confirm('Bỏ ảnh này khỏi dự án?')){change();doc.photos.splice(i,1);sync();}}));
    d.append(c,name,row);return d;
  }));
  const s=sizeOf();
  $('compare').replaceChildren(...(doc.photos.length>1?doc.photos:[]).map(p=>{const f=document.createElement('figure'),n=document.createElement('span');n.textContent=p.name;f.append(shot(p,Math.round(150*s.w/s.h*1.4),210),n);return f;}));
}
function showTab(name){
  tab=name;if(name!=='back')brush='';
  if(name==='print'||name==='light')view='frame';
  for(const b of $('tabs').children)b.setAttribute('aria-pressed',b.dataset.tab===name);
  for(const x of document.querySelectorAll('[data-pane]'))x.hidden=x.dataset.pane!==name;
  sync();
}
buttons('[data-tab]',b=>showTab(b.dataset.tab));
buttons('[data-view]',b=>{view=b.dataset.view;sync();});
buttons('[data-brush]',b=>{if(!item())return;brush=brush===b.dataset.brush?'':b.dataset.brush;if(brush){view='photo';if(doc.back.type==='keep')return say('Hãy chọn một kiểu nền mới trước.');}sync();});
$('before').onchange=paint;
function travel(a,b){if(!a.length)return;b.push(copy({doc,current}));const v=a.pop();doc=v.doc;current=v.current;dirty=true;sync();}
$('undo').onclick=()=>travel(past,future);$('redo').onclick=()=>travel(future,past);
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=='range')return;const k=e.key.toLowerCase();if(k==='z'&&!e.shiftKey){e.preventDefault();travel(past,future);}else if(k==='y'||k==='z'){e.preventDefault();travel(future,past);}});

idSizes.forEach(s=>$('size').add(new Option(s.name,s.id)));
$('size').onchange=()=>{change();doc.size=val('size');sync();};
$('person').onchange=()=>{change();doc.person=val('person').trim();sync();};
// Kéo thanh trượt: lưu một mốc hoàn tác khi bắt đầu, dựng lại phần nặng khi thả.
function bind(el,write){
  let armed=true;
  el.addEventListener('input',()=>{if(armed){change();armed=false;}write(num2(el));slide(el,el.value);paint();});
  el.addEventListener('change',()=>{armed=true;sync();});
}
const num2=el=>clamp(+el.value,+el.min,+el.max);
bind($('head'),v=>doc.frame.head=v);bind($('top'),v=>doc.frame.top=v);
for(const el of document.querySelectorAll('[data-place]'))bind(el,v=>{if(item())item().place[el.dataset.place]=v;});
for(const el of document.querySelectorAll('[data-light]'))bind(el,v=>{if(item())item().light[el.dataset.light]=v;});
for(const el of document.querySelectorAll('[data-cut]'))el.onchange=()=>{if(!item())return;change();item().cut[el.dataset.cut]=num2(el);sync();};
$('brush').oninput=()=>slide($('brush'),val('brush'));
$('marks').onclick=()=>{
  const p=item();if(!p)return;change();
  if(!p.place.points)Object.assign(p.place,{points:[[.41,.4],[.59,.4],[.5,.14],[.5,.62]],x:0,y:0,zoom:100,turn:0});
  view='photo';sync();say('Kéo từng mốc vào đúng chỗ, rồi bấm Khung ảnh để xem.');
};
$('clearMarks').onclick=()=>{if(item()?.place.points){change();item().place.points=null;sync();}};
$('center').onclick=()=>{if(item()){change();Object.assign(item().place,{x:0,y:0,zoom:100,turn:0});sync();}};
$('resetLight').onclick=()=>{if(item()){change();item().light={...portraitDefaults};sync();}};
$('lightAll').onclick=()=>{change();const l=item().light;for(const p of doc.photos)p.light={...l};sync();say('Đã áp ánh sáng và màu da cho '+doc.photos.length+' ảnh.');};
$('undoStroke').onclick=()=>{if(item()?.cut.strokes.length){change();item().cut.strokes.pop();sync();}};
$('backType').onchange=()=>{change();doc.back.type=val('backType');if(doc.back.type==='image'&&!backImage())say('Hãy chọn ảnh nền.');sync();report();};
for(const id of ['color','color2'])$(id).onchange=()=>{change();doc.back[id]=val(id);sync();};
for(const [name,a,b] of [['Trắng','#ffffff','#ffffff'],['Xanh thẻ','#2f7fd0','#9fc4ee'],['Xanh nhạt','#cfe3f7','#f3f9ff'],['Xám','#8a93a3','#dfe3ea']]){
  const x=button(name,()=>{change();doc.back.color=a;doc.back.color2=b;sync();});x.style.borderBottom='5px solid '+a;$('colors').append(x);
}
function report(){
  const p=item();if(!p||doc.back.type==='keep')return;
  const k=matteFor(p).kept;
  if(k>.93)say('Gần như chưa tách được nền. Tăng mức nhận nền hoặc tô bằng Cọ bỏ đi.');
  else if(k<.12)say('Người bị tách mất nhiều. Giảm mức nhận nền hoặc tô bằng Cọ giữ lại.');
}

// ---- Ảnh vào
let serial=0;const newId=()=>'p'+Date.now().toString(36)+(++serial);
async function put(file){const id=newId(),src=await decode(file);files.set(id,{name:file.name,blob:file,src});return id;}
function addFiles(list){
  return job('Đọc ảnh',async tick=>{
    if(doc.photos.length+list.length>40)throw Error('Mỗi nhân vật tối đa 40 ảnh.');
    const added=[],bad=[];
    for(const [i,f] of list.entries()){tick(i+1,list.length);try{const id=await put(f);added.push({id:newId(),file:id,name:f.name.replace(/\.[^.]+$/,'').slice(0,60),place:freshPlace(),light:{...portraitDefaults},cut:freshCut()});}catch{bad.push(f.name);}}
    if(added.length){change();current=doc.photos.length;doc.photos.push(...added);sync();}
    if(bad.length)say('Không đọc được: '+bad.join(', ').slice(0,160));
  });
}
inputFiles('first',addFiles);inputFiles('add',addFiles);dropFiles($('stage'),addFiles);
inputFiles('backFile',([f])=>job('Đọc ảnh nền',async()=>{const id=await put(f);change();doc.back.image=id;sync();}));
$('demo').onclick=()=>job('Tạo ảnh mẫu',async()=>{
  const face=demoPortraits()[0].src,made=[];
  for(const [name,turn,k,bg,shade] of [['Ảnh 1',0,1,'#dbe6ff',0],['Ảnh nghiêng',-.1,.86,'#dbe6ff',.18],['Ảnh tối',.05,1.1,'#dbe6ff',.42]]){
    const c=surface(900,1200),g=c.getContext('2d');rect(g,bg,0,0,900,1200);g.save();g.translate(450,1200);g.rotate(turn);g.scale(1.5*k,1.5*k);g.drawImage(face,-300,-800);g.restore();
    if(shade){g.fillStyle='rgba(20,18,40,'+shade+')';g.fillRect(0,0,900,1200);}
    made.push(new File([await blobOf(c,'image/png')],name+'.png',{type:'image/png'}));
  }
  change();doc=freshDoc();doc.person='Nhân vật mẫu';current=0;
  for(const f of made)doc.photos.push({id:newId(),file:await put(f),name:f.name.replace('.png',''),place:freshPlace(),light:{...portraitDefaults},cut:freshCut()});
  [[0,1],[-.1,.86],[.05,1.1]].forEach(([a,k],i)=>{const q=(x,y)=>{const X=(x-300)*1.5*k,Y=(y-800)*1.5*k;return [(450+X*Math.cos(a)-Y*Math.sin(a))/900,(1200+X*Math.sin(a)+Y*Math.cos(a))/1200];};doc.photos[i].place.points=[q(235,355),q(365,355),q(300,94),q(300,556)];});
  sync();say('Đã mở ba ảnh mẫu của một nhân vật.');
});

// ---- Xuất
const encode=c=>val('format')==='png'||doc.back.type==='none'?png300(c):jpegWithDpi(c,300),ext=()=>val('format')==='png'||doc.back.type==='none'?'png':'jpg';
const label=p=>plain((doc.person?doc.person+' ':'')+p.name);
$('export').onclick=()=>job('Tạo ảnh',async()=>({blob:await encode(fullShot(item())),name:label(item())+'-'+doc.size+'.'+ext()}));
$('zip').onclick=()=>job('Tạo ZIP',async tick=>{let i=0;const blob=await imageZip(doc.photos.map(p=>({p,label:label(p)})),ext(),async({p})=>{tick(++i,doc.photos.length);await new Promise(r=>setTimeout(r,0));return encode(fullShot(p));});return {blob,name:plain(doc.person)+'-'+doc.size+'.zip'};});
function plan(){
  const [W,H]=val('paper').split('x').map(Number),s=sizeOf(),m=4,n=clamp(Math.round(num('copies'))||1,1,60),list=$('printAll').checked?doc.photos:item()?[item()]:[],pages=[];
  let left=list.map(p=>({p,n}));
  while(left.some(v=>v.n)){
    const items=[];
    // Lần lượt từng ảnh vào chỗ còn trống của trang.
    const fit=(w,h)=>gridPack(W-2*m+2,H-2*m+2,[{key:'a',P:{w,h},n:null}],2,true).items,a=fit(s.w,s.h),b=fit(s.h,s.w),turn=b.length>a.length,cells=turn?b:a;
    if(!cells.length)return {W,H,pages:[],turn};
    for(const c of cells){const v=left.find(v=>v.n);if(!v)break;v.n--;items.push({...c,x:c.x+m,y:c.y+m,p:v.p});}
    pages.push(items);
  }
  return {W,H,pages,turn:pages.length&&pages[0][0].P.w!==s.w};
}
function sheetCanvas(q,items,dpi){
  const c=surface(mmToPx(q.W,dpi),mmToPx(q.H,dpi)),g=c.getContext('2d'),k=dpi/25.4,made=new Map(),s=sizeOf();
  rect(g,'#fff',0,0,c.width,c.height);
  for(const it of items){
    if(!made.has(it.p.id))made.set(it.p.id,shot(it.p,Math.max(8,mmToPx(s.w,dpi)),Math.max(8,mmToPx(s.h,dpi))));
    g.save();g.translate((it.x+it.P.w/2)*k,(it.y+it.P.h/2)*k);if(q.turn)g.rotate(Math.PI/2);
    g.drawImage(made.get(it.p.id),-s.w*k/2,-s.h*k/2,s.w*k,s.h*k);g.strokeStyle='#c4cad6';g.lineWidth=Math.max(.5,k*.08);g.strokeRect(-s.w*k/2,-s.h*k/2,s.w*k,s.h*k);g.restore();
  }
  return c;
}
function sheet(){
  if(tab!=='print')return;
  const q=plan(),c=$('sheet');c.hidden=!q.pages.length;
  $('sheetNote').textContent=!item()?'Chưa có ảnh.':q.pages.length?q.pages.length+' trang, '+q.pages[0].length+' ảnh trên trang đầu.':'Ảnh lớn hơn khổ giấy.';
  if(!q.pages.length)return;
  const s=sheetCanvas(q,q.pages[0],60);c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);
}
for(const id of ['paper','copies','printAll'])$(id).onchange=sheet;
$('pdf').onclick=()=>job('Tạo PDF',async tick=>{const q=plan();if(!q.pages.length)throw Error('Ảnh lớn hơn khổ giấy đã chọn.');return {blob:await a4Pdf(q.pages.length,async i=>{tick(i+1,q.pages.length);await new Promise(r=>setTimeout(r,0));return sheetCanvas(q,q.pages[i],300);},q.W,q.H),name:plain(doc.person)+'-in-'+doc.size+'.pdf'};});

// ---- Dự án
const dataUrl=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(b);});
async function projectBlob(tick=()=>{}){
  const used=[...new Set([...doc.photos.map(p=>p.file),doc.back.image].filter(id=>files.has(id)))],images=[];
  for(const [i,id] of used.entries()){tick(i+1,used.length);const f=files.get(id);images.push({id,name:f.name,data:await dataUrl(f.blob)});}
  return new Blob([JSON.stringify({format:'cong-cu-anh/portrait',version:1,doc,images})],{type:'application/json'});
}
$('save').onclick=()=>job('Lưu dự án',async tick=>{const blob=await projectBlob(tick);dirty=false;return {blob,name:plain(doc.person)+'-chan-dung.json'};});
inputFiles('open',([file])=>job('Mở dự án',async tick=>{
  let data;try{data=JSON.parse(await file.text());}catch{throw Error('Tệp dự án không đọc được.');}
  if(data?.format!=='cong-cu-anh/portrait'||data.version!==1||!Array.isArray(data.images)||!Array.isArray(data.doc?.photos))throw Error('Đây không phải dự án của Studio chân dung.');
  const loaded=new Map();
  for(const [i,f] of data.images.entries()){
    tick(i+1,data.images.length);const m=/^data:([\w/+.-]*);base64,(.*)$/.exec(f.data||'');if(!m||/svg/i.test(m[1]))throw Error('Ảnh trong dự án không hợp lệ.');
    const blob=new File([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],String(f.name||'anh'),{type:m[1]});loaded.set(String(f.id),{name:blob.name,blob,src:await decode(blob)});
  }
  const N=(v,a,b,d)=>Number.isFinite(v)?clamp(v,a,b):d,D=data.doc,hex=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v:d,xy=v=>[N(v?.[0],0,1,.5),N(v?.[1],0,1,.5)],next=freshDoc();
  next.person=String(D.person||'').slice(0,60);next.size=idSizes.some(s=>s.id===D.size)?D.size:'3x4';
  next.frame={head:N(D.frame?.head,35,85,68),top:N(D.frame?.top,2,30,10)};
  next.back={type:['keep','color','gradient','image','none'].includes(D.back?.type)?D.back.type:'keep',color:hex(D.back?.color,'#ffffff'),color2:hex(D.back?.color2,'#9fc4ee'),image:loaded.has(D.back?.image)?D.back.image:''};
  next.photos=D.photos.filter(p=>loaded.has(p?.file)).slice(0,40).map(p=>({id:newId(),file:p.file,name:String(p.name||'Ảnh').slice(0,60),
    place:{points:Array.isArray(p.place?.points)&&p.place.points.length===4?p.place.points.map(xy):null,zoom:N(p.place?.zoom,30,300,100),turn:N(p.place?.turn,-20,20,0),x:N(p.place?.x,-3,3,0),y:N(p.place?.y,-3,3,0)},
    light:Object.fromEntries(Object.keys(portraitDefaults).map(k=>[k,N(p.light?.[k],-100,100,0)])),
    cut:{tolerance:N(p.cut?.tolerance,10,100,50),soft:N(p.cut?.soft,5,100,30),strokes:(Array.isArray(p.cut?.strokes)?p.cut.strokes:[]).slice(0,400).filter(s=>Array.isArray(s?.pts)&&s.pts.length).map(s=>({keep:!!s.keep,r:N(s.r,.001,.1,.018),pts:s.pts.slice(0,3000).map(v=>[N(v?.[0],-1,2,0),N(v?.[1],-1,2,0)])}))}}));
  if(!next.photos.length)throw Error('Dự án không có ảnh nào đọc được.');
  for(const [k,v] of loaded)files.set(k,v);
  doc=next;current=0;past=[];future=[];mattes.clear();dirty=false;view='frame';sync();say('Đã mở dự án '+(doc.person||'')+' với '+doc.photos.length+' ảnh.');
}));
addEventListener('beforeunload',e=>{if(dirty&&doc.photos.length)e.preventDefault();});
new ResizeObserver(paint).observe($('stage'));
showTab({'#nen':'back','#anh-sang':'light','#in':'print'}[location.hash]||'align');
