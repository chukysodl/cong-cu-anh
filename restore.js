'use strict';
const engine=new RestoreEngine(),images=new Map(),view=$('view'),libraryKey='cong-cu-anh/ai-prompts-v1';
const areaNames={adjust:'Chỉnh riêng',heal:'Vá vết hỏng',protect:'Giữ ảnh gốc',mark:'Đánh dấu AI'};
const areaHelp={adjust:'Vùng có bộ thanh trượt riêng, thay cho mức chỉnh chung.',heal:'Mượn kết cấu bên cạnh để lấp vết xước, đốm. Khoanh sát vết, không dùng để dựng lại mắt, miệng.',
  protect:'Lấy lại đúng điểm ảnh từ ảnh gốc trong vùng này.',mark:'Chỉ dùng làm mặt nạ khi gửi yêu cầu AI, không đổi ảnh.'};
const roles=[['Nhận dạng khuôn mặt','Facial identity reference'],['Màu sắc, ánh sáng','Color and lighting reference only'],['Trang phục','Clothing reference only'],['Bối cảnh','Background reference only']];
const blankProject=()=>({name:'anh',original:null,refs:[],persons:[],versions:[]});
let project=blankProject(),state=null,past=[],future=[],dirty=false;
let tab='tune',mode='move',target=-1,region=-1,person=null,cam={z:1,x:.5,y:.5},serial=0;
let promptLang='vi',manual={vi:null,en:null},workflow=null,library=[],connected='';
const newId=p=>p+(++serial)+'-'+Date.now().toString(36);
const originalSrc=()=>images.get(project.original)?.src;
const baseSrc=(s=state)=>images.get(s.base).src;
const currentPerson=()=>project.persons.find(p=>p.id===person);
const freshParams=()=>({...neutral});

// ---- Lịch sử thao tác
const snap=()=>({state,persons:project.persons,target,region,person});
function change(){remember(past,snap());future.length=0;dirty=true;}
function stepHistory(from,to){
  if(!from.length)return;
  remember(to,snap());
  const s=from.pop();state=s.state;project.persons=s.persons;target=s.target;region=s.region;person=s.person;
  dirty=true;sync();
}
$('undo').onclick=()=>stepHistory(past,future);
$('redo').onclick=()=>stepHistory(future,past);

// ---- Thanh trượt
const sliders={};
for(const box of document.querySelectorAll('[data-sliders]'))for(const spec of box.dataset.sliders.split('|')){
  const [key,name,min,max]=spec.split(':'),label=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output');
  label.className='slide';Object.assign(input,{type:'range',min,max,id:'p-'+key});
  label.append(name,input,out);box.append(label);
  let editing=false;
  input.oninput=()=>{
    if(!state)return;
    if(!editing)change();editing=true;
    activeParams()[key]=+input.value;out.textContent=input.value;paint(true);
  };
  input.onchange=()=>{editing=false;paint();};
  sliders[key]={input,out};
}
const activeParams=()=>target>=0&&state.regions[target]?.type==='adjust'?state.regions[target].params:state.params;
function setParams(values){if(!state)return say('Hãy mở ảnh trước.');change();Object.assign(activeParams(),values);sync();}
buttons('[data-level]',b=>setParams(strengths[b.dataset.level]));
buttons('[data-tone]',b=>setParams({tone:b.dataset.tone}));
$('zero').onclick=()=>setParams(neutral);
$('target').onchange=()=>{target=num('target');region=target>=0?target:region;sync();};

// ---- Khung xem
let frame=0,settle=0,after=null,compared=null,shapeDraft=null;
function geometry(){
  const s=baseSrc(),W=view.width,H=view.height,scale=Math.min(W/s.width,H/s.height)*.97*cam.z;
  return {scale,x:W/2-cam.x*s.width*scale,y:H/2-cam.y*s.height*scale,w:s.width*scale,h:s.height*scale};
}
function visible(o){
  const x0=Math.max(0,-o.x/o.w),y0=Math.max(0,-o.y/o.h),x1=Math.min(1,(view.width-o.x)/o.w),y1=Math.min(1,(view.height-o.y)/o.h);
  return x1>x0&&y1>y0?{x:x0,y:y0,w:x1-x0,h:y1-y0}:null;
}
function paint(quick=false){
  cancelAnimationFrame(frame);clearTimeout(settle);
  frame=requestAnimationFrame(()=>renderView(quick));
  if(quick)settle=setTimeout(()=>renderView(false),180);
}
function comparedView(rect,w,h){
  const id=val('against'),v=project.versions.find(v=>v.id===id);
  if(v)return engine.view(baseSrc(v.state),v.state,rect,w,h,originalSrc());
  return engine.draw(originalSrc(),[],rect,w,h);
}
function renderView(quick){
  const box=$('stage').getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  view.width=Math.max(1,Math.round(box.width*dpr));view.height=Math.max(1,Math.round(box.height*dpr));
  if(!state)return;
  const o=geometry(),rect=visible(o);
  if(!rect){after=null;compose2();return;}
  const w=rect.w*o.w,h=rect.h*o.h,k=Math.min(1,Math.sqrt((quick?280000:1300000)/(w*h)));
  const rw=Math.max(1,Math.round(w*k)),rh=Math.max(1,Math.round(h*k));
  after={c:engine.view(baseSrc(),state,rect,rw,rh,originalSrc()),rect};
  compared=comparedView(rect,rw,rh);
  compose2();
  if(!quick)inspect();
}
function compose2(){
  const g=view.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,view.width,view.height);
  if(!state||!after)return;
  const o=geometry(),r=after.rect,x=o.x+r.x*o.w,y=o.y+r.y*o.h,w=r.w*o.w,h=r.h*o.h,cut=o.x+o.w*num('split')/100;
  g.imageSmoothingQuality='high';
  g.drawImage(after.c,x,y,w,h);
  g.save();g.beginPath();g.rect(0,0,cut,view.height);g.clip();g.clearRect(x,y,Math.max(0,cut-x),h);g.drawImage(compared,x,y,w,h);g.restore();
  const dpr=view.width/Math.max(1,view.clientWidth),line=(draw,color,wide=2)=>{
    g.lineWidth=(wide+2)*dpr;g.strokeStyle='#ffffffd0';draw();g.stroke();g.lineWidth=wide*dpr;g.strokeStyle=color;draw();g.stroke();
  };
  const whole={x:-o.x/o.w,y:-o.y/o.h,w:view.width/o.w,h:view.height/o.h};
  if(tab==='area'||tab==='plus'||shapeDraft)for(const [i,a] of [...state.regions,...(shapeDraft&&mode!=='face'?[shapeDraft]:[])].entries())
    line(()=>outline(g,a,whole,view.width,view.height),i===region?'#2949d8':'#c2571b',i===region?2.5:1.5);
  if(tab==='people'){
    const list=project.persons.map((p,i)=>({box:p.box,n:i+1,on:p.id===person}));
    if(shapeDraft&&mode==='face')list.push({box:shapeDraft.box,n:'',on:true});
    for(const f of list)if(f.box){
      line(()=>outline(g,{shape:'rect',box:f.box},whole,view.width,view.height),f.on?'#2949d8':'#0b7c68');
      if(f.n){
        const fx=o.x+f.box[0]*o.w,fy=o.y+f.box[1]*o.h;
        rect2(g,f.on?'#2949d8':'#0b7c68',fx,fy-22*dpr,24*dpr,22*dpr);
        g.fillStyle='#fff';g.font='bold '+14*dpr+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(f.n,fx+12*dpr,fy-10*dpr);
      }
    }
  }
  if(cut>=x&&cut<=x+w&&!shapeDraft){
    line(()=>{g.beginPath();g.moveTo(cut,Math.max(0,y));g.lineTo(cut,Math.min(view.height,y+h));},'#1b2f66',1.5);
    oval(g,'#ffffff',cut,view.height/2,17*dpr);oval(g,'#2949d8',cut,view.height/2,14*dpr);
    g.fillStyle='#fff';g.font='bold '+15*dpr+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('↔',cut,view.height/2+dpr);
  }
  $('zoomText').textContent=Math.round(o.scale/dpr*100)+'%';
}
const rect2=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
$('split').oninput=()=>compose2();
$('against').onchange=()=>{warnRatio();paint();};
function zoomTo(z,px,py){
  if(!state)return;
  const old=geometry(),nx=px===undefined?cam.x:(px-old.x)/old.w,ny=py===undefined?cam.y:(py-old.y)/old.h;
  cam.z=clamp(z,1,24);
  const o=geometry();
  if(px!==undefined){cam.x=nx-(px-view.width/2)/o.w;cam.y=ny-(py-view.height/2)/o.h;}
  if(cam.z===1){cam.x=cam.y=.5;}
  cam.x=clamp(cam.x,0,1);cam.y=clamp(cam.y,0,1);paint(true);
}
$('zoomIn').onclick=()=>zoomTo(cam.z*1.5);$('zoomOut').onclick=()=>zoomTo(cam.z/1.5);$('fit').onclick=()=>zoomTo(1);
function zoomFace(p){
  if(!p?.box)return say('Hãy khoanh khuôn mặt trước.');
  const [x,y,w,h]=p.box,s=baseSrc();
  cam={z:1,x:x+w/2,y:y+h/2};
  const o=geometry();
  cam.z=clamp(Math.min(view.width/(w*o.w),view.height/(h*o.h))*.72,1,24);
  $('split').value=clamp((x+w/2)*100,0,100);paint();
}
new ResizeObserver(()=>state&&paint(true)).observe($('stage'));
view.addEventListener('wheel',e=>{if(!state)return;e.preventDefault();zoomTo(cam.z*Math.exp(-e.deltaY*.0016),...point(e,view));},{passive:false});
view.addEventListener('dblclick',()=>mode==='move'&&zoomTo(1));

// ---- Con trỏ: kéo vạch, di chuyển, chụm hai ngón, khoanh vùng
const touches=new Map();
let grip=null;
function norm(e){const [x,y]=point(e,view),o=geometry();return [clamp((x-o.x)/o.w,0,1),clamp((y-o.y)/o.h,0,1)];}
view.onpointerdown=e=>{
  if(!state||e.button)return;
  view.setPointerCapture(e.pointerId);touches.set(e.pointerId,point(e,view));
  if(touches.size===2){shapeDraft=null;grip={type:'pinch',gap:gapOf(),z:cam.z};return;}
  const [x]=point(e,view),o=geometry(),dpr=view.width/view.clientWidth;
  if(mode==='move')grip=Math.abs(x-(o.x+o.w*num('split')/100))<16*dpr?{type:'split'}:{type:'pan',at:point(e,view),x:cam.x,y:cam.y};
  else if(mode==='white'){const [x,y]=norm(e);setMode('move');balance('Cân màu theo điểm chấm',src=>pointGains(src,x,y));return;}
  else{const p=norm(e);grip={type:'shape',at:p,line:[p]};shapeDraft=mode==='brush'?strokeShape([p],num('brush')/1000,baseSrc()):mode==='lasso'?{shape:'lasso',pts:[p]}:{shape:mode==='ellipse'?'ellipse':'rect',box:[...p,0,0]};}
};
const gapOf=()=>{const [a,b]=[...touches.values()];return Math.max(8,Math.hypot(a[0]-b[0],a[1]-b[1]));};
view.onpointermove=e=>{
  if(!state)return;
  if(!grip){
    if(mode==='move'){const o=geometry(),near=Math.abs(point(e,view)[0]-(o.x+o.w*num('split')/100))<16*view.width/view.clientWidth;view.style.cursor=near?'ew-resize':'grab';}
    else view.style.cursor='crosshair';
    return;
  }
  if(touches.has(e.pointerId))touches.set(e.pointerId,point(e,view));
  const p=point(e,view),o=geometry();
  if(grip.type==='pinch'){if(touches.size>1){const [a,b]=[...touches.values()];zoomTo(grip.z*gapOf()/grip.gap,(a[0]+b[0])/2,(a[1]+b[1])/2);}return;}
  if(grip.type==='split'){$('split').value=(p[0]-o.x)/o.w*100;compose2();return;}
  if(grip.type==='pan'){cam.x=clamp(grip.x-(p[0]-grip.at[0])/o.w,0,1);cam.y=clamp(grip.y-(p[1]-grip.at[1])/o.h,0,1);paint(true);return;}
  const q=norm(e);
  if(mode==='brush'){const last=grip.line.at(-1);if(Math.hypot((q[0]-last[0])*o.w,(q[1]-last[1])*o.h)>5){grip.line.push(q);shapeDraft=strokeShape(grip.line,num('brush')/1000,baseSrc());}}
  else if(mode==='lasso'){const last=shapeDraft.pts.at(-1);if(Math.hypot((q[0]-last[0])*o.w,(q[1]-last[1])*o.h)>4)shapeDraft.pts.push(q.map(v=>+v.toFixed(5)));}
  else shapeDraft.box=[Math.min(q[0],grip.at[0]),Math.min(q[1],grip.at[1]),Math.abs(q[0]-grip.at[0]),Math.abs(q[1]-grip.at[1])];
  compose2();
};
view.onpointerup=view.onpointercancel=e=>{
  touches.delete(e.pointerId);
  if(!grip)return;
  const done=grip.type,draft=shapeDraft;
  if(done==='pinch'&&touches.size)return;
  grip=null;shapeDraft=null;
  if(done==='shape'&&e.type==='pointerup'&&draft){
    const b=regionBox(draft),s=baseSrc();
    if(b[2]*s.width<4||b[3]*s.height<4||(draft.pts&&draft.pts.length<3)){say('Vùng quá nhỏ. Hãy kéo rộng hơn hoặc phóng to ảnh.');compose2();return;}
    if(mode==='face')finishFace(b);else addRegion(draft,tab==='plus'?{type:'mark'}:{});
  }else paint();
};
view.onkeydown=e=>{
  const d={ArrowLeft:-2,ArrowRight:2}[e.key];
  if(d){$('split').value=num('split')+d;compose2();e.preventDefault();}
  if(e.key==='+'||e.key==='=')zoomTo(cam.z*1.3);
  if(e.key==='-')zoomTo(cam.z/1.3);
};
function setMode(m){mode=m;for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===m);$('markFace').setAttribute('aria-pressed',m==='face');for(const b of document.querySelectorAll('[data-draw]'))b.setAttribute('aria-pressed',b.dataset.draw===m);}
buttons('[data-mode]',b=>state?setMode(mode===b.dataset.mode?'move':b.dataset.mode):say('Hãy mở ảnh trước.'));
document.addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&e.target.type!=='range')return;
  if(!(e.ctrlKey||e.metaKey)||$('wait').open)return;
  const k=e.key.toLowerCase();
  if(k==='z'&&!e.shiftKey){e.preventDefault();stepHistory(past,future);}
  if(k==='y'||(k==='z'&&e.shiftKey)){e.preventDefault();stepHistory(future,past);}
  if(k==='s'){e.preventDefault();$('save').click();}
});

// ---- Vùng chỉnh sửa
function addRegion(shape,extra={}){
  change();
  const type=extra.type||val('areaType');
  state.regions.push({id:newId('r'),type,...shape,feather:type==='mark'||type==='heal'?0:30,off:false,
    ...(type==='adjust'?{params:copy(state.params)}:{}),...(type==='protect'?{amount:100,match:state.base!==project.original}:{}),...extra});
  region=state.regions.length-1;
  if(type==='adjust'){target=region;setMode('move');showTab('tune');say('Đã tạo vùng '+(region+1)+'. Các thanh trượt đang áp dụng cho vùng này.');}
  sync();
}
$('areaType').onchange=()=>{$('areaHelp').textContent=areaHelp[val('areaType')];};
for(const id of ['feather','amount'])$(id).oninput=e=>{
  const r=state.regions[region];if(!e.target.editing){change();e.target.editing=true;}
  state.regions[region][id]=num(id);paint(true);
};
for(const id of ['feather','amount'])$(id).onchange=e=>{e.target.editing=false;paint();};
$('match').onchange=()=>{change();state.regions[region].match=$('match').checked;paint();};
function showRegions(){
  const list=state?.regions||[];
  if(region>=list.length)region=-1;
  if(target>=list.length||list[target]?.type!=='adjust')target=-1;
  $('regions').replaceChildren(...list.map((r,i)=>{
    const row=document.createElement('div');
    const pick=button((i+1)+'. '+areaNames[r.type]+(r.off?' (đang tắt)':''),()=>{region=i;if(r.type==='adjust')target=i;sync();},i===region);
    const off=button(r.off?'Bật':'Tắt',()=>{change();state.regions[i].off=!r.off;sync();});
    const del=button('Xóa',()=>{change();state.regions.splice(i,1);region=target=-1;sync();});del.className='danger';
    row.append(pick,off,del);return row;
  }));
  const r=list[region];
  $('regionTools').hidden=!r||r.type==='mark'||r.type==='heal';
  if(r){$('feather').value=r.feather;$('amountBox').hidden=$('matchBox').hidden=r.type!=='protect';$('amount').value=r.amount??100;$('match').checked=!!r.match;}
  $('target').replaceChildren(new Option('Toàn ảnh',-1),...list.flatMap((r,i)=>r.type==='adjust'?[new Option('Vùng '+(i+1),i)]:[]));
  $('target').value=target;
}

// ---- Nhân vật (IMG-14)
for(const [key,name] of traits){
  const label=document.createElement('label'),box=document.createElement('input');
  label.className='check';box.type='checkbox';box.id='keep-'+key;
  box.onchange=()=>{change();currentPerson().keep[key]=box.checked;refreshAi();};
  label.append(box,name);$('keep').append(label);
}
$('addPerson').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  change();
  const p={id:newId('p'),name:'Người '+(project.persons.length+1),box:null,refs:[],note:'',keep:Object.fromEntries(traits.map(t=>[t[0],true]))};
  project.persons.push(p);person=p.id;setMode('face');sync();say('Kéo trên ảnh để khoanh khuôn mặt.');
};
function finishFace(box){change();currentPerson().box=box.map(v=>+v.toFixed(5));setMode('move');sync();}
$('markFace').onclick=()=>setMode(mode==='face'?'move':'face');
$('zoomFace').onclick=()=>zoomFace(currentPerson());
for(const [id,key] of [['personName','name'],['personNote','note']]){
  let editing=false;
  $(id).oninput=()=>{if(!editing)change();editing=true;currentPerson()[key]=val(id);if(key==='name')showFaces();refreshAi();};
  $(id).onblur=()=>{editing=false;};
}
$('removePerson').onclick=()=>{
  const p=currentPerson();if(!confirm('Xóa '+p.name+' và các ảnh tham chiếu gắn với người này?'))return;
  change();project.persons=project.persons.filter(v=>v.id!==p.id);state.regions=state.regions.filter(r=>r.person!==p.id);person=null;sync();
};
$('holdFace').onclick=()=>{
  const p=currentPerson(),i=state.regions.findIndex(r=>r.person===p.id);
  if(i>=0){change();state.regions.splice(i,1);sync();return;}
  if(!p.box)return say('Hãy khoanh khuôn mặt trước.');
  const [x,y,w,h]=p.box;
  addRegion({shape:'ellipse',box:[x-w*.04,y-h*.04,w*1.08,h*1.08]},{type:'protect',person:p.id});
  say(ratioGap()>.02?'Ảnh kết quả khác tỷ lệ ảnh gốc nên khuôn mặt có thể lệch chỗ. Hãy kiểm tra kỹ.':'Đã lấy lại vùng mặt từ ảnh gốc.');
};
function showFaces(){
  $('faces').replaceChildren(...project.persons.filter(p=>p.box).map(p=>button('◎ '+p.name,()=>{person=p.id;sync();zoomFace(p);},p.id===person)));
}
function showPeople(){
  const p=currentPerson();
  $('persons').replaceChildren(...project.persons.map((v,i)=>{
    const row=document.createElement('div');
    row.append(button((i+1)+'. '+v.name+(v.box?'':' • chưa khoanh mặt'),()=>{person=v.id;sync();},v.id===person));
    const n=document.createElement('span');n.className='badge';n.textContent=v.refs.length+' ảnh';row.append(n);return row;
  }));
  $('personTools').hidden=!p;showFaces();
  if(!p)return;
  if(document.activeElement!==$('personName'))$('personName').value=p.name;
  if(document.activeElement!==$('personNote'))$('personNote').value=p.note;
  for(const [key] of traits)$('keep-'+key).checked=p.keep[key];
  const held=state.regions.some(r=>r.person===p.id);
  $('holdFace').textContent=held?'✓ Đang giữ mặt theo ảnh gốc':'Giữ mặt theo ảnh gốc';$('holdFace').setAttribute('aria-pressed',held);
  $('personThumbs').replaceChildren(...p.refs.filter(id=>images.has(id)).map(id=>{
    const f=document.createElement('figure');
    f.append(thumbOf(images.get(id)),button('Bỏ',()=>{change();currentPerson().refs=currentPerson().refs.filter(v=>v!==id);sync();}));return f;
  }));
}
let inspecting=0;
function inspect(){
  const p=currentPerson();
  $('inspect').hidden=!p?.box||tab==='ai';
  if(!p?.box)return;
  clearTimeout(inspecting);
  inspecting=setTimeout(()=>{
    if(!state||!p.box)return;
    const [x,y,w,h]=p.box,m=.12,rect={x:Math.max(0,x-w*m),y:Math.max(0,y-h*m)};
    rect.w=Math.min(1,x+w*(1+m))-rect.x;rect.h=Math.min(1,y+h*(1+m))-rect.y;
    const s=originalSrc(),ratio=rect.w*s.width/(rect.h*s.height),cw=Math.max(8,Math.round(ratio>1?300:300*ratio)),ch=Math.max(8,Math.round(ratio>1?300/ratio:300));
    const a=engine.draw(s,[],rect,cw,ch),b=engine.view(baseSrc(),state,rect,cw,ch,s),d=compareCrops(a,b,cw,ch);
    const cell=(c,text)=>{const f=document.createElement('figure');f.append(c,text);return f;};
    $('inspectName').textContent='Kiểm tra '+p.name;
    $('inspectText').textContent='Chênh trung bình '+d.mean.toFixed(1)+'/255 • '+d.changed.toFixed(1)+'% điểm đổi rõ • sáng '+(d.light>=0?'+':'')+d.light.toFixed(0);
    $('faceRow').replaceChildren(cell(a,'Ảnh gốc'),cell(b,'Bản đang chỉnh'),cell(d.map,'Phần đã đổi'),
      ...p.refs.filter(id=>images.has(id)).map((id,i)=>cell(thumbOf(images.get(id),300,true),'Tham chiếu '+(i+1))));
  },120);
}

// ---- Ảnh gốc, tham chiếu, phiên bản
function thumbOf(item,size=150,whole=false){
  const s=item.src,k=size/Math.max(s.width,s.height),c=whole?surface(Math.max(1,s.width*k),Math.max(1,s.height*k)):surface(size,size);
  if(whole)c.getContext('2d').drawImage(s,0,0,c.width,c.height);else cover(c.getContext('2d'),photo(s,''),0,0,size,size);
  return c;
}
async function register(file,role){
  const src=await decode(file),id=newId('i');
  images.set(id,{id,name:file.name||'Ảnh',type:file.type,blob:file,src,role});
  return id;
}
async function openOriginal(file,persons=[]){
  if(dirty&&!confirm('Mở ảnh khác sẽ đóng dự án hiện tại. Tiếp tục?'))return;
  const src=await decode(file),id=newId('i');
  images.clear();images.set(id,{id,name:file.name||'Ảnh gốc',type:file.type,blob:file,src,role:'original'});
  project={...blankProject(),name:(file.name||'anh').replace(/\.[^.]+$/,'').slice(0,60),original:id,persons};
  state={base:id,params:freshParams(),regions:[]};
  past=[];future=[];target=region=-1;person=persons[0]?.id||null;cam={z:1,x:.5,y:.5};manual={vi:null,en:null};
  $('split').value=50;dirty=false;setMode('move');sync();
}
const chooseOriginal=([file])=>job('Mở ảnh gốc',()=>openOriginal(file).then(()=>{}));
inputFiles('first',chooseOriginal);inputFiles('source',chooseOriginal);
dropFiles($('stage'),chooseOriginal);
function addImages(files,done){
  return job('Đọc ảnh tham chiếu',async tick=>{
    const ids=[];
    for(const [i,f] of files.entries()){tick(i+1,files.length);ids.push(await register(f,'reference'));}
    change();done(ids);sync();
  });
}
inputFiles('references',files=>state?addImages(files,ids=>project.refs.push(...ids.map(id=>({id,role:1})))):say('Hãy mở ảnh gốc trước.'));
inputFiles('personRefs',files=>addImages(files,ids=>currentPerson().refs.push(...ids)));
function showImages(){
  const item=images.get(project.original);
  $('originalCard').replaceChildren(...(item?[(()=>{
    const f=document.createElement('figure');
    f.append(thumbOf(item,240,true),item.src.width+' × '+item.src.height+' px • '+sizeText(item.blob.size)+' ',button('Tải lại nguyên bản',()=>download(item.blob,item.name)));return f;
  })()]:[]));
  $('refs').replaceChildren(...project.refs.filter(r=>images.has(r.id)).map((r,i)=>{
    const row=document.createElement('div'),select=document.createElement('select');
    roles.forEach((v,j)=>select.add(new Option(v[0],j)));select.value=r.role;select.setAttribute('aria-label','Vai trò ảnh '+(i+1));
    select.onchange=()=>{r.role=+select.value;dirty=true;refreshAi();};
    row.append(thumbOf(images.get(r.id)),select,button('Bỏ',()=>{project.refs.splice(i,1);dirty=true;sync();}));return row;
  }));
  const old=val('against');
  $('against').replaceChildren(new Option('Ảnh gốc',''),...project.versions.map(v=>new Option(v.name,v.id)));
  $('against').value=project.versions.some(v=>v.id===old)?old:'';
  $('versions').replaceChildren(...project.versions.map((v,i)=>{
    const row=document.createElement('div'),b=document.createElement('b'),flex=document.createElement('div');
    b.textContent=v.name;b.title=v.name+' • '+new Date(v.time).toLocaleString('vi-VN');flex.className='flex';
    row.setAttribute('aria-current',JSON.stringify(v.state)===JSON.stringify(state));
    v.thumb??=versionThumb(v);
    flex.append(button('Mở',()=>{change();state=copy(v.state);target=region=-1;sync();say('Đã mở '+v.name+'. Hoàn tác để quay lại bản trước.');}),
      button('Đổi tên',()=>{const n=prompt('Tên phiên bản',v.name)?.trim();if(n){v.name=n.slice(0,60);dirty=true;sync();}}),
      button('Xóa',()=>{if(confirm('Xóa '+v.name+'?')){project.versions.splice(i,1);dirty=true;sync();}}));
    row.append(v.thumb,b,flex);return row;
  }).reverse());
}
function versionThumb(v){
  const s=baseSrc(v.state),k=116/Math.max(s.width,s.height);
  return engine.view(s,v.state,{x:0,y:0,w:1,h:1},Math.max(1,Math.round(s.width*k)),Math.max(1,Math.round(s.height*k)),originalSrc());
}
function keepVersion(name){
  project.versions.push({id:newId('v'),name:name||'Phiên bản '+(project.versions.length+1),time:Date.now(),state:copy(state)});dirty=true;
}
$('saveVersion').onclick=()=>{if(!state)return say('Hãy mở ảnh trước.');keepVersion();sync();say('Đã lưu phiên bản. Ảnh gốc không đổi.');};
function ratioGap(){const a=originalSrc(),b=baseSrc();return Math.abs(a.width/a.height/(b.width/b.height)-1);}
function warnRatio(){
  $('warning').textContent=state&&ratioGap()>.02?'Ảnh nền và ảnh gốc khác tỷ lệ. Hai bên được kéo khớp khung nên vị trí so sánh chỉ gần đúng.':'';
}

// ---- Tệp
$('export').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  job('Dựng ảnh đầy đủ',async tick=>{
    const c=await engine.full(baseSrc(),state,originalSrc(),tick),type=val('format'),same=project.versions.findLast(v=>JSON.stringify(v.state)===JSON.stringify(state));
    let out=c;
    if(type==='jpg'){out=surface(c.width,c.height);const g=out.getContext('2d');rect2(g,'#fff',0,0,c.width,c.height);g.drawImage(c,0,0);}
    return {name:project.name+'-phuc-che'+(same?'-'+plainName(same.name):'')+'.'+type,blob:type==='jpg'?await jpegWithDpi(out,300):await blobOf(out,'image/png')};
  });
};
$('save').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  job('Lưu dự án',async tick=>{
    const used=new Set([project.original,...(project.raw?[project.raw]:[]),state.base,...project.refs.map(r=>r.id),...project.persons.flatMap(p=>p.refs),...project.versions.map(v=>v.state.base)]);
    const list=[...images.values()].filter(i=>used.has(i.id)),parts=[];
    for(const [i,item] of list.entries()){tick(i+1,list.length);parts.push((i?',':'')+JSON.stringify({id:item.id,name:item.name,type:item.blob.type||item.type,role:item.role,data:await base64(item.blob)}));}
    const data={format:'cong-cu-anh/restore',version:1,project:{...project,versions:project.versions.map(({thumb,...v})=>v)},state,prompts:manual,task:val('task')};
    dirty=false;
    return {name:project.name+'-du-an.json',blob:new Blob([JSON.stringify(data).slice(0,-1),',"images":[',...parts,']}'],{type:'application/json'})};
  });
};
function cleanState(s,ids){
  const value=(v,min,max,d)=>Number.isFinite(v)?clamp(v,min,max):d;
  const params=p=>({repair:value(p?.repair,0,100,0),smooth:value(p?.smooth,0,100,0),fade:value(p?.fade,0,100,0),sharp:value(p?.sharp,0,100,0),bright:value(p?.bright,-100,100,0),
    contrast:value(p?.contrast,-100,100,0),warm:value(p?.warm,-100,100,0),sat:value(p?.sat,0,200,100),tone:['color','bw','sepia'].includes(p?.tone)?p.tone:'color'});
  if(!ids.has(s?.base)||!Array.isArray(s.regions))throw Error('Dự án thiếu ảnh hoặc phiên bản bị hỏng.');
  return {base:s.base,params:params(s.params),regions:s.regions.slice(0,200).filter(r=>areaNames[r?.type]&&(r.shape==='lasso'?goodPoints(r.pts):['rect','ellipse'].includes(r.shape)&&goodBox(r.box))).map(r=>({
    id:String(r.id),type:r.type,shape:r.shape,...(r.shape==='lasso'?{pts:r.pts.map(p=>[p[0],p[1]])}:{box:r.box.slice(0,4)}),feather:value(r.feather,0,100,30),off:!!r.off,
    ...(r.type==='adjust'?{params:params(r.params)}:{}),...(r.type==='protect'?{amount:value(r.amount,0,100,100),match:!!r.match}:{}),...(r.person?{person:String(r.person)}:{})}))};
}
const goodBox=b=>Array.isArray(b)&&b.length===4&&b.every(v=>Number.isFinite(v)&&v>=-1&&v<=2)&&b[2]>0&&b[3]>0;
const goodPoints=p=>Array.isArray(p)&&p.length>2&&p.length<20000&&p.every(v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1));
inputFiles('open',([file])=>job('Mở dự án',async tick=>{
  let data;
  try{data=JSON.parse(await file.text());}catch{throw Error('Tệp dự án không đọc được.');}
  if(data?.format!=='cong-cu-anh/restore'||data.version!==1||!Array.isArray(data.images))throw Error('Đây không phải dự án của Studio phục chế ảnh.');
  if(dirty&&!confirm('Mở dự án khác sẽ đóng dự án hiện tại. Tiếp tục?'))return;
  const loaded=new Map();
  for(const [i,m] of data.images.entries()){
    tick(i+1,data.images.length);
    const bytes=Uint8Array.from(atob(m.data),c=>c.charCodeAt(0)),blob=new File([bytes],String(m.name||'Ảnh'),{type:/^image\/(?!svg)/.test(m.type)?m.type:''});
    loaded.set(String(m.id),{id:String(m.id),name:blob.name,type:blob.type,blob,src:await decode(blob),role:String(m.role)});
  }
  const p=data.project||{};
  if(!loaded.has(p.original))throw Error('Dự án thiếu ảnh gốc.');
  const has=id=>loaded.has(id);
  const next={name:String(p.name||'anh').slice(0,60),original:p.original,...(has(p.raw)?{raw:p.raw}:{}),refs:(p.refs||[]).filter(r=>has(r.id)).map(r=>({id:r.id,role:clamp(r.role|0,0,roles.length-1)})),
    persons:(p.persons||[]).map(v=>({id:String(v.id),name:String(v.name||'').slice(0,60),box:goodBox(v.box)?v.box:null,refs:(v.refs||[]).filter(has),note:String(v.note||'').slice(0,400),keep:Object.fromEntries(traits.map(t=>[t[0],v.keep?.[t[0]]!==false]))})),
    versions:(p.versions||[]).map(v=>({id:String(v.id),name:String(v.name||'Phiên bản').slice(0,60),time:Number(v.time)||0,state:cleanState(v.state,loaded)}))};
  const nextState=cleanState(data.state,loaded);
  images.clear();for(const [k,v] of loaded)images.set(k,v);
  project=next;state=nextState;manual={vi:typeof data.prompts?.vi==='string'?data.prompts.vi:null,en:typeof data.prompts?.en==='string'?data.prompts.en:null};
  if(aiTasks.some(t=>t[0]===data.task))$('task').value=data.task;
  past=[];future=[];target=region=-1;person=next.persons[0]?.id||null;cam={z:1,x:.5,y:.5};dirty=false;setMode('move');sync();
}));
window.addEventListener('beforeunload',e=>{if(dirty)e.preventDefault();});

// ---- Kết nối AI (IMG-16)
aiTasks.forEach(t=>$('task').add(new Option(t[1],t[0])));
aiAdapters.forEach(a=>$('adapter').add(new Option(a.name,a.id)));
// mo-cung-comfyui.bat phục vụ trang ở cổng này và chuyển tiếp /comfy tới ComfyUI.
const bridge=isLoopback(location.hostname)&&/^877\d$/.test(location.port);
const adapter=()=>aiAdapters.find(a=>a.id===val('adapter'));
const marks=()=>state?.regions.filter(r=>r.type==='mark'&&!r.off)||[];
function imagePlan(){
  if(!state)return [];
  const list=[{id:val('aiSource')==='original'?project.original:'current',label:'anh-chinh',role:'Ảnh cần chỉnh sửa',roleEn:'Source image to edit'}];
  project.persons.forEach((p,i)=>p.refs.forEach((id,j)=>list.push({id,person:p.id,label:'nguoi-'+(i+1)+'-tham-chieu-'+(j+1),role:'Tham chiếu của Người '+(i+1),roleEn:'Reference for Person '+(i+1)})));
  project.refs.forEach((r,i)=>list.push({id:r.id,label:'tham-chieu-'+(i+1),role:roles[r.role][0],roleEn:roles[r.role][1]}));
  return list.filter(r=>r.id==='current'||images.has(r.id));
}
const sourceSize=()=>{const s=val('aiSource')==='original'?originalSrc():baseSrc();return [s.width,s.height];};
function ratioName(){
  const [w,h]=sourceSize(),r=w/h;
  const [name,v]=[['1:1',1],['4:3',4/3],['3:4',.75],['3:2',1.5],['2:3',2/3],['16:9',16/9],['9:16',9/16],['4:5',.8]].sort((a,b)=>Math.abs(a[1]-r)-Math.abs(b[1]-r))[0];
  return Math.abs(v/r-1)<.02?name:w+':'+h;
}
const composed=lang=>state?composeStudioPrompt(lang,{task:val('task'),persons:project.persons,images:imagePlan(),mask:$('sendMask').checked&&marks().length>0,ratio:ratioName()}):'';
const promptFor=lang=>manual[lang]??composed(lang);
function refreshAi(){
  const plan=imagePlan(),a=adapter(),limit=a.maxImages||Infinity;
  $('aiCount').textContent='('+Math.min(plan.length,limit)+')';
  $('aiImages').replaceChildren(...plan.map((r,i)=>{const li=document.createElement('li');li.textContent=r.role+(i>=limit?' • không gửi với dịch vụ này':'');return li;}));
  $('langVi').setAttribute('aria-pressed',promptLang==='vi');$('langEn').setAttribute('aria-pressed',promptLang==='en');
  $('aiPrompt').lang=promptLang;
  if(document.activeElement!==$('aiPrompt'))$('aiPrompt').value=promptFor(promptLang);
  $('exportTools').hidden=a.kind!=='export';$('localTools').hidden=a.kind!=='local';
  $('generate').disabled=!state||connected!==a.id+'|'+val('address')||(a.workflow&&!workflow&&!val('model'));
  $('dropFlow').hidden=!a.workflow||!workflow;$('flowNote').hidden=!a.workflow;
  if(a.workflow)$('flowNote').textContent=workflow?'Dùng workflow bạn nạp.':val('model')?'Dùng quy trình có sẵn: '+($('sendMask').checked&&marks().length?'sửa trong mặt nạ, ngoài vùng giữ nguyên điểm ảnh.':'sửa cả ảnh theo mức thay đổi.'):'Chưa có mô hình checkpoint nào trong ComfyUI. Trang không tự tải mô hình.';
  $('recompose').disabled=manual.vi===null&&manual.en===null;
}
function setAdapter(){
  const a=adapter();connected='';
  $('steps').replaceChildren(...(a.steps||[]).map(s=>{const li=document.createElement('li');li.textContent=s;return li;}));
  $('site').hidden=!a.site;if(a.site){$('site').href=a.site;$('site').textContent='Mở '+a.name+' ↗';}
  if(a.kind==='local'){
    $('setup').textContent=a.setup;$('address').value=a.id==='comfy'&&bridge?location.origin+'/comfy':a.address;$('serverNote').textContent='';$('modelBox').hidden=true;$('model').replaceChildren();$('token').value='';
    $('tokenBox').hidden=!a.token;$('flowBox').hidden=!a.workflow;$('probeState').textContent='Chưa kiểm tra';
  }
  refreshAi();
}
$('adapter').onchange=setAdapter;
for(const id of ['task','aiSource','sendMask'])$(id).onchange=()=>{
  if(id==='sendMask'&&$('sendMask').checked&&!marks().length)say('Chưa có vùng nào. Vào mục Vùng, chọn Đánh dấu cho AI rồi khoanh trên ảnh.');
  refreshAi();
};
$('langVi').onclick=()=>{promptLang='vi';refreshAi();};$('langEn').onclick=()=>{promptLang='en';refreshAi();};
$('aiPrompt').oninput=()=>{manual[promptLang]=val('aiPrompt');dirty=!!state;$('recompose').disabled=false;};
$('recompose').onclick=()=>{manual={vi:null,en:null};refreshAi();};
$('address').oninput=()=>{connected='';$('probeState').textContent='Chưa kiểm tra';refreshAi();};
async function cleanJpeg(source){
  const c=surface(source.width,source.height),g=c.getContext('2d');rect2(g,'#fff',0,0,c.width,c.height);g.drawImage(source,0,0);
  return blobOf(c,'image/jpeg',.95);
}
async function buildRequest(tick,limit=Infinity,long=0){
  if(!state)throw Error('Hãy mở ảnh trước.');
  const plan=imagePlan().slice(0,limit),list=[];
  for(const [i,r] of plan.entries()){
    tick(i+1,plan.length);
    const src=r.id==='current'?await engine.full(baseSrc(),state,originalSrc()):images.get(r.id).src;
    list.push({...r,file:await cleanJpeg(src)});
  }
  let mask=null;
  const [w,h]=sourceSize();
  if($('sendMask').checked){
    if(!marks().length)throw Error('Chưa có vùng Đánh dấu cho AI. Hãy khoanh vùng hoặc bỏ chọn mặt nạ.');
    const c=surface(w,h),g=c.getContext('2d');rect2(g,'#000',0,0,w,h);g.fillStyle='#fff';
    for(const r of marks()){outline(g,r,{x:0,y:0,w:1,h:1},w,h);g.fill();}
    mask=await blobOf(c,'image/png');
  }
  const k=long?long/Math.max(w,h):1,fit=v=>long?Math.max(64,Math.round(v*k/64)*64):v;
  return {task:val('task'),promptVi:promptFor('vi'),promptEn:promptFor('en'),negative:'plastic skin, distorted face, extra fingers, added text, watermark',ratio:ratioName(),
    width:fit(w),height:fit(h),strength:clamp(num('strength'),5,100)/100,seed:Math.round(num('seed')),images:list,mask};
}
$('copyAi').onclick=async()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  const a=adapter(),plan=imagePlan().map(r=>({...r,file:{type:'image/jpeg'}}));
  const text=a.format({promptVi:promptFor('vi'),promptEn:promptFor('en'),negative:'',images:plan,mask:$('sendMask').checked&&marks().length},promptLang);
  try{await navigator.clipboard.writeText(text);say('Đã sao chép yêu cầu. Ảnh nằm trong gói ZIP.');}
  catch{$('aiPrompt').select();say('Đã chọn nội dung. Dùng lệnh Sao chép của thiết bị.');}
};
$('bundle').onclick=()=>job('Đóng gói yêu cầu',async tick=>{const a=adapter(),req=await buildRequest(tick);return {name:project.name+'-yeu-cau-'+a.id+'.zip',blob:await exportBundle(a,req)};});
// job() chỉ dừng ở các mốc, yêu cầu mạng cần AbortController riêng.
function cancellable(fn){
  const c=new AbortController(),stop=()=>c.abort();
  $('stop').addEventListener('click',stop);$('wait').addEventListener('cancel',stop);
  return Promise.resolve(fn(c.signal)).finally(()=>{$('stop').removeEventListener('click',stop);$('wait').removeEventListener('cancel',stop);});
}
const localSettings=()=>({address:val('address'),token:val('token'),model:val('model'),workflow});
$('probe').onclick=()=>{
  const a=adapter();connected='';refreshAi();$('probeState').textContent='Chưa kết nối';
  job('Kiểm tra '+a.name,()=>cancellable(async signal=>{
    const info=await probeLocalAdapter(a.id,localSettings(),AbortSignal.any([signal,AbortSignal.timeout(15000)]));
    connected=a.id+'|'+val('address');
    $('probeState').textContent='Đã kết nối'+(info.models.length?' • '+info.models.length+' mô hình':'');
    $('serverNote').textContent=info.note||'';
    $('modelBox').hidden=!info.models.length;$('model').replaceChildren(...(a.workflow?[]:[new Option('Mặc định của máy chủ','')]),...info.models.map(m=>new Option(m,m)));
    refreshAi();
  }));
};
inputFiles('workflow',([file])=>job('Đọc workflow',async()=>{
  let data;try{data=JSON.parse(await file.text());}catch{throw Error('Workflow không phải JSON hợp lệ.');}
  if(!data||Array.isArray(data)||!Object.values(data).some(n=>n?.class_type))throw Error('Hãy lưu workflow ở dạng API trong ComfyUI rồi nạp lại.');
  workflow=data;$('flowName').textContent=file.name;refreshAi();
}));
$('dropFlow').onclick=()=>{workflow=null;$('flowName').textContent='Nạp workflow API (.json)';refreshAi();};
$('model').onchange=()=>refreshAi();
function receive(id,name){
  change();
  state={base:id,params:freshParams(),regions:[]};target=region=-1;keepVersion(name);
  $('against').value='';sync();showTab('people');
  say('Đã thêm '+name+' làm phiên bản mới. Hãy so khuôn mặt với ảnh gốc.');
}
$('generate').onclick=()=>{
  const a=adapter(),n=Math.min(imagePlan().length,a.maxImages);
  if(!confirm('Gửi '+n+' ảnh tới '+val('address')+' trên máy này để tạo ảnh?'))return;
  job('Đang tạo bằng '+a.name,tick=>cancellable(async signal=>{
    const req=await buildRequest(()=>tick(),a.maxImages,num('aiSize'));
    const onProgress=({text,value,max})=>{$('message').textContent=text+(max?' '+value+' / '+max:'');if(max){$('meter').max=max;$('meter').value=value;}else $('meter').removeAttribute('value');};
    let blob=await runLocalAdapter(a.id,req,{...localSettings(),onProgress},signal);
    tick();
    if(req.mask){const sent=await createImageBitmap(req.images[0].file),joined=await pasteInside(blob,sent,req.mask);if(joined)blob=await blobOf(joined,'image/png');}
    receive(await register(new File([blob],'ket-qua-'+a.id+'.png',{type:blob.type}),'result'),'Kết quả '+a.name.replace(' (cục bộ)',''));
  }));
};
inputFiles('result',([file])=>{
  if(!state)return say('Hãy mở ảnh gốc trước để có thể so sánh.');
  const a=adapter();
  job('Nhập ảnh kết quả',async()=>receive(await register(file,'result'),a.kind==='export'&&a.site?'Kết quả từ '+a.name:'Ảnh nhập '+(file.name||'').slice(0,40)));
});
function storeLibrary(next){
  try{localStorage.setItem(libraryKey,JSON.stringify(next));library=next;showLibrary();}catch{say('Không lưu được yêu cầu trên trình duyệt này.');}
}
function showLibrary(){
  $('library').replaceChildren(...library.map((p,i)=>{
    const row=document.createElement('div');
    row.append(button(p.name,()=>{manual={vi:p.vi,en:p.en};refreshAi();say('Đã mở yêu cầu đã lưu.');}),button('Xóa',()=>storeLibrary(library.filter((_,j)=>j!==i))));return row;
  }));
}
$('keepPrompt').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  const name=prompt('Đặt tên yêu cầu. Chỉ lưu phần chữ trên trình duyệt này.',aiTasks.find(t=>t[0]===val('task'))[1])?.trim();
  if(name)storeLibrary([{name:name.slice(0,60),vi:promptFor('vi'),en:promptFor('en')},...library].slice(0,50));
};
try{const list=JSON.parse(localStorage.getItem(libraryKey));if(Array.isArray(list))library=list.filter(p=>['name','vi','en'].every(k=>typeof p?.[k]==='string'));}catch{}

// ---- Đồng bộ giao diện
function showTab(name){
  tab=name;
  for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===name);
  for(const s of document.querySelectorAll('[data-pane]'))s.hidden=s.dataset.pane!==name;
  if((name!=='area'&&name!=='plus'&&mode!=='face')||(name!=='people'&&mode==='face'))setMode('move');
  refreshAi();if(state){compose2();inspect();}
}
buttons('[data-tab]',b=>showTab(b.dataset.tab));
function sync(){
  $('blank').hidden=!!state;
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  showRegions();
  const p=state?activeParams():neutral;
  for(const [key,s] of Object.entries(sliders)){s.input.value=p[key];s.out.textContent=p[key];s.input.disabled=!state;}
  for(const b of document.querySelectorAll('[data-tone]'))b.setAttribute('aria-pressed',b.dataset.tone===p.tone);
  showPeople();showImages();warnRatio();refreshAi();window.dispatchEvent(new Event('studio-sync'));
  if(state){const s=baseSrc();$('dims').textContent='Bản làm việc '+s.width+' × '+s.height+' px'+(Math.max(s.width,s.height)===4096?' (giới hạn cạnh dài 4096)':'');}
  paint();
}
// Ảnh mẫu vẽ bằng canvas, không phải người thật.
async function sampleFamily(){
  const c=surface(1200,900),g=c.getContext('2d');
  g.drawImage(landscape(3),0,0,1200,900);
  demoPortraits().slice(0,3).forEach((p,i)=>{
    const t=surface(600,800),q=t.getContext('2d',{willReadFrequently:true});q.drawImage(p.src,0,0);
    const img=q.getImageData(0,0,600,800),d=img.data,bg=[d[0],d[1],d[2]];
    for(let j=0;j<d.length;j+=4)if(Math.abs(d[j]-bg[0])+Math.abs(d[j+1]-bg[1])+Math.abs(d[j+2]-bg[2])<12)d[j+3]=0;
    q.putImageData(img,0,0);g.drawImage(t,60+i*350,310+(i===1?-40:0),440,590);
  });
  const img=g.getImageData(0,0,1200,900),d=img.data;
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<d.length;i+=4){const n=(rnd()+rnd()-1)*22;for(let q=0;q<3;q++)d[i+q]=d[i+q]*[.55,.5,.4][q]+[92,76,56][q]+n;}
  g.putImageData(img,0,0);
  for(let i=0;i<150;i++)oval(g,i%4?'#f3ead8':'#3d3020',rnd()*1200,rnd()*900,1+rnd()*1.6);
  g.strokeStyle='#f6eedd';g.lineWidth=2;
  for(const [a,b,e,f] of [[190,0,240,900],[760,0,735,900],[0,640,1200,600]]){g.beginPath();g.moveTo(a,b);g.quadraticCurveTo((a+e)/2+18,(b+f)/2,e,f);g.stroke();}
  return new File([await blobOf(c,'image/jpeg',.94)],'anh-mau-gia-dinh.jpg',{type:'image/jpeg'});
}
$('demo').onclick=()=>job('Tạo ảnh mẫu',async()=>{
  const keep=()=>Object.fromEntries(traits.map(t=>[t[0],true]));
  await openOriginal(await sampleFamily(),[0,1,2].map(i=>({id:newId('p'),name:'Người '+(i+1),box:[(60+i*350+90)/1200,(310+(i===1?-40:0)+68)/900,262/1200,345/900],refs:[],note:'',keep:keep()})));
  Object.assign(state.params,strengths.medium);sync();
});
$('areaHelp').textContent=areaHelp.adjust;
setMode('move');setAdapter();showLibrary();
const startTab={'#nhan-vat':'people','#ket-noi':'ai','#vung':'area','#nang-cao':'plus','#anh-giay':'plus'}[location.hash]||'tune';
showTab(startTab);sync();
