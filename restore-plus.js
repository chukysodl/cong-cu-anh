'use strict';
// IMG-17. Giao diện phục chế nâng cao. Mỗi thao tác dựng bản đang xem ở đủ điểm ảnh, xử lý,
// rồi thêm thành ảnh nền của một phiên bản mới. Ảnh gốc và phiên bản cũ không đổi.

// ---- Cọ vẽ mặt nạ: nét cọ được lưu thành đa giác như vùng vẽ tự do.
function strokeShape(line,radius,src){
  const W=src.width,H=src.height,pts=line.map(([x,y])=>[x*W,y*H]),r=radius*Math.max(W,H),left=[],right=[],arc=(c,from,sweep)=>Array.from({length:9},(_,i)=>[c[0]+Math.cos(from+sweep*i/8)*r,c[1]+Math.sin(from+sweep*i/8)*r]);
  const out=[];
  if(pts.length===1||pts.every(p=>Math.hypot(p[0]-pts[0][0],p[1]-pts[0][1])<1))out.push(...Array.from({length:20},(_,i)=>[pts[0][0]+Math.cos(i*Math.PI/10)*r,pts[0][1]+Math.sin(i*Math.PI/10)*r]));
  else{
    const dir=i=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];return Math.atan2(b[1]-a[1],b[0]-a[0]);};
    pts.forEach((p,i)=>{const t=dir(i);left.push([p[0]+Math.sin(t)*r,p[1]-Math.cos(t)*r]);right.unshift([p[0]-Math.sin(t)*r,p[1]+Math.cos(t)*r]);});
    out.push(...left,...arc(pts.at(-1),dir(pts.length-1)-Math.PI/2,Math.PI),...right,...arc(pts[0],dir(0)+Math.PI/2,Math.PI));
  }
  return {shape:'lasso',pts:out.map(([x,y])=>[clamp(+(x/W).toFixed(5),0,1),clamp(+(y/H).toFixed(5),0,1)])};
}

buttons('[data-draw]',b=>state?setMode(mode===b.dataset.draw?'move':b.dataset.draw):say('Hãy mở ảnh trước.'));
const keepFaces=()=>$('guardFaces').checked?project.persons.filter(p=>p.box).map(p=>({shape:'ellipse',box:p.box})):[];
const plusNumber=(id,min,max)=>clamp(Number.isFinite(num(id))?num(id):min,min,max);
async function bake(name,tick,run,guard=true){
  const before=await engine.full(baseSrc(),state,originalSrc(),()=>tick());
  const faces=guard?keepFaces():[];
  let after=await run(before,tick,faces);
  after=keepRegions(before,after,faces);
  tick();
  const file=new File([await blobOf(after,'image/png')],plainName(name)+'.png',{type:'image/png'}),id=newId('i');
  images.set(id,{id,name:file.name,type:file.type,blob:file,src:after,role:'result'});
  change();
  state={base:id,params:freshParams(),regions:state.regions.filter(r=>r.type==='mark')};target=region=-1;keepVersion(name);sync();
  return faces.length?' Khuôn mặt đã khoanh được giữ nguyên điểm ảnh.':'';
}
function plusJob(label,name,run,guard=true,done=()=>''){
  if(!state)return say('Hãy mở ảnh trước.');
  return job(label,async tick=>{const note=await bake(name,tick,run,guard);say('Đã thêm phiên bản “'+name+'”.'+note+done());});
}
const needMarks=()=>{const list=marks();if(!list.length)throw Error('Chưa có vùng đánh dấu. Dùng cọ hoặc khoanh vùng trên ảnh trước.');return list;};

$('denoise').onclick=()=>plusJob('Khử nhiễu','Khử nhiễu',(src,tick)=>{
  const sigma=noiseOf(src),amount=plusNumber('denoiseAmount',5,100),grain=plusNumber('grain',0,60);
  return byTiles(src,14,(d,w,h)=>denoisePixels(d,w,h,{amount,grain,sigma}),tick);
});
$('deblur').onclick=()=>plusJob('Khử mờ','Khử mờ',(src,tick)=>{
  const o={type:val('blurType'),radius:plusNumber('blurRadius',5,60)/10,length:plusNumber('blurLength',3,40),angle:plusNumber('blurAngle',0,180),amount:plusNumber('deblurAmount',10,100),sigma:noiseOf(src)};
  return byTiles(src,Math.ceil(o.type==='motion'?o.length*3:o.radius*12)+8,(d,w,h)=>deblurPixels(d,w,h,o),tick);
});
$('blurType').onchange=()=>{const motion=val('blurType')==='motion';$('focusBox').hidden=motion;$('motionBox').hidden=!motion;};
const balance=(name,find)=>plusJob('Cân bằng màu',name,(src,tick)=>{const gains=find(src);return byTiles(src,0,(d,w,h)=>balancePixels(d,w,h,{gains,amount:plusNumber('balanceAmount',10,100)}),tick);},false);
$('autoWhite').onclick=()=>balance('Cân màu tự động',autoGains);
$('pickWhite').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  setMode(mode==='white'?'move':'white');if(mode==='white')say('Chấm vào chỗ đáng lẽ có màu trắng hoặc xám trong ảnh.');
};
$('relight').onclick=()=>plusJob('Làm đều ánh sáng','Đều ánh sáng',(src,tick)=>{
  const field=lightField(src,val('relightWay')),amount=plusNumber('relightAmount',10,100);
  return byTiles(src,0,(d,w,h,x0,y0)=>relightPixels(d,w,h,{field,amount,x0,y0,W:src.width,H:src.height}),tick);
},false);
$('findGlare').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  job('Tìm vùng lóa',async()=>{
    const found=findGlare(engine.draw(baseSrc(),[],{x:0,y:0,w:1,h:1},...(s=>{const k=Math.min(1,900/Math.max(s.width,s.height));return [Math.round(s.width*k),Math.round(s.height*k)];})(baseSrc())));
    if(!found.length)return say('Không thấy mảng lóa rõ. Bạn có thể tự khoanh bằng cọ.');
    change();for(const r of found)state.regions.push({id:newId('r'),type:'mark',...r,feather:0,off:false});
    sync();say('Đã gợi ý '+found.length+' vùng. Áo hoặc vật màu trắng có thể bị nhận nhầm, hãy xóa vùng không phải lóa.');
  });
};
let glareNote='';
$('deglare').onclick=()=>plusJob('Giảm phản sáng','Giảm phản sáng',async(src,tick)=>{
  const list=needMarks(),out=surface(src.width,src.height),g=out.getContext('2d'),amount=plusNumber('glareAmount',10,100);
  g.drawImage(src,0,0);let blown=0,area=0;
  for(const [i,r] of list.entries()){tick(i+1,list.length);await new Promise(r=>setTimeout(r,0));const p=deglarePatch(out,r,amount);if(p){g.drawImage(p.c,p.x,p.y);blown+=p.blown;area+=p.area;}}
  const part=area?blown/area*100:0;
  glareNote=part>1?' Khoảng '+Math.round(part)+'% vùng đã cháy trắng, không còn chi tiết để lấy lại. Có thể dùng Vá theo mặt nạ cho phần đó.':'';
  return out;
},true,()=>glareNote);
$('fill').onclick=()=>plusJob('Vá vùng hỏng','Vá theo mặt nạ',async(src,tick,faces)=>{
  const groups=groupRegions(needMarks(),src),out=surface(src.width,src.height),g=out.getContext('2d');
  g.drawImage(src,0,0);
  for(const list of groups){const p=await fillHole(out,list,faces,tick);if(p)g.drawImage(p.c,p.x,p.y);}
  return out;
});
$('clearMarks').onclick=()=>{if(!marks().length)return;change();state.regions=state.regions.filter(r=>r.type!=='mark');region=target=-1;sync();};
inputFiles('maskFile',([file])=>state?job('Đọc mặt nạ',async()=>{
  // Mặt nạ PNG: trắng là vùng hỏng. Chuyển thành các dải ngang gộp theo mảng.
  const src=await decode(file),k=Math.min(1,300/Math.max(src.width,src.height)),w=Math.max(2,Math.round(src.width*k)),h=Math.max(2,Math.round(src.height*k)),c=surface(w,h),g=c.getContext('2d');
  if(Math.abs(src.width/src.height/(baseSrc().width/baseSrc().height)-1)>.03)throw Error('Mặt nạ khác tỷ lệ với ảnh đang sửa.');
  rect2(g,'#000',0,0,w,h);g.drawImage(src,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,on=Uint8Array.from({length:w*h},(_,i)=>lum(d[i*4],d[i*4+1],d[i*4+2])>100?1:0),list=[];
  for(let s=0;s<on.length;s++)if(on[s]){
    const rows=new Map(),q=[s];on[s]=0;let m=0;
    while(q.length){const i=q.pop(),x=i%w,y=(i/w)|0,r=rows.get(y)||[x,x];m++;rows.set(y,[Math.min(r[0],x),Math.max(r[1],x)]);for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<on.length&&on[j]){on[j]=0;q.push(j);}}
    if(m<2)continue;
    const ys=[...rows.keys()].sort((a,b)=>a-b),L=[],R=[];
    for(const y of ys){const [a,b]=rows.get(y);L.push([a/w,y/h],[a/w,(y+1)/h]);R.unshift([(b+1)/w,(y+1)/h],[(b+1)/w,y/h]);}
    list.push({shape:'lasso',pts:[...L,...R].map(p=>p.map(v=>+clamp(v,0,1).toFixed(5)))});
  }
  if(!list.length)throw Error('Mặt nạ không có vùng trắng.');
  if(list.length>150)throw Error('Mặt nạ có quá nhiều mảnh rời ('+list.length+'). Hãy gộp lại hoặc dùng Xóa bụi, xước.');
  change();for(const r of list)state.regions.push({id:newId('r'),type:'mark',...r,feather:0,off:false});
  sync();say('Đã nạp '+list.length+' vùng từ mặt nạ.');
}):say('Hãy mở ảnh trước.'));
function showPlus(){
  const n=marks().length;
  $('markCount').textContent=n?n+' vùng đã đánh dấu':'Chưa đánh dấu vùng nào';
  const faces=project.persons.filter(p=>p.box).length;
  $('guardNote').textContent=faces?'Đang bảo vệ '+faces+' khuôn mặt đã khoanh.':'Chưa khoanh khuôn mặt nào. Vào mục Nhân vật để khoanh trước khi sửa.';
  $('rawBack').hidden=!project.raw;
}

// ---- So sánh từng vùng
let comparing=0;
function compareAreas(){
  clearTimeout(comparing);
  if(tab!=='plus'||!state||!$('areaCompare').open)return;
  comparing=setTimeout(()=>{
    if(!state)return;
    const list=[...project.persons.filter(p=>p.box).map(p=>[p.name,p.box]),...state.regions.filter(r=>!r.off).map((r,i)=>['Vùng '+(i+1)+' · '+areaNames[r.type],regionBox(r)])];
    if($('gridCompare').checked||!list.length)for(let i=0;i<9;i++)list.push(['Ô '+(i+1),[(i%3)/3,((i/3)|0)/3,1/3,1/3]]);
    const src=originalSrc(),v=project.versions.find(v=>v.id===val('against'));
    $('areaCards').replaceChildren(...list.slice(0,24).map(([name,[x,y,w,h]])=>{
      const m=name.startsWith('Ô')?0:.18,rect={x:clamp(x-w*m,0,.999),y:clamp(y-h*m,0,.999)};
      rect.w=Math.max(.004,Math.min(1,x+w*(1+m))-rect.x);rect.h=Math.max(.004,Math.min(1,y+h*(1+m))-rect.y);
      const ratio=rect.w*src.width/(rect.h*src.height),cw=Math.max(8,Math.round(ratio>1?240:240*ratio)),ch=Math.max(8,Math.round(ratio>1?240/ratio:240));
      const a=v?engine.view(baseSrc(v.state),v.state,rect,cw,ch,src):engine.draw(src,[],rect,cw,ch),b=engine.view(baseSrc(),state,rect,cw,ch,src),d=compareCrops(a,b,cw,ch);
      const card=document.createElement('button'),row=document.createElement('span'),text=document.createElement('span');
      row.className='trio';row.append(a,b,d.map);text.textContent=name+' • '+d.changed.toFixed(1)+'% điểm đổi rõ';card.append(row,text);
      card.onclick=()=>{const s=baseSrc();cam={z:1,x:x+w/2,y:y+h/2};const o=geometry();cam.z=clamp(Math.min(view.width/(w*o.w),view.height/(h*o.h))*.8,1,24);$('split').value=clamp((x+w/2)*100,0,100);paint();$('stage').scrollIntoView({block:'nearest'});};
      return card;
    }));
  },150);
}
$('areaCompare').ontoggle=compareAreas;$('gridCompare').onchange=compareAreas;

// ---- Nắn ảnh chụp lại từ ảnh giấy
let paper=null,corner=-1;
function paperView(){
  const c=$('paperView'),g=c.getContext('2d'),k=Math.min(1,900/Math.max(paper.src.width,paper.src.height));
  c.width=Math.round(paper.src.width*k);c.height=Math.round(paper.src.height*k);
  g.drawImage(paper.src,0,0,c.width,c.height);
  const p=paper.corners.map(([x,y])=>[x*c.width,y*c.height]),good=validQuad(paper.corners);
  g.fillStyle='#0c173866';g.beginPath();g.rect(0,0,c.width,c.height);p.slice().reverse().forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill('evenodd');
  g.lineWidth=3;g.strokeStyle=good?'#3f7bff':'#e0483d';g.beginPath();p.forEach(q=>g.lineTo(...q));g.closePath();g.stroke();
  p.forEach(([x,y],i)=>{oval(g,'#fff',x,y,13);oval(g,i===corner?'#d8662a':'#2949d8',x,y,9);});
  if(corner>=0){
    // Kính lúp ở góc đối diện để đặt điểm sát mép giấy.
    const [x,y]=paper.corners[corner],r=78,cx=p[corner][0]<c.width/2?c.width-r-10:r+10,cy=r+10,z=52;
    g.save();g.beginPath();g.arc(cx,cy,r,0,7);g.clip();rect2(g,'#dde3ee',cx-r,cy-r,2*r,2*r);
    g.drawImage(paper.src,x*paper.src.width-z,y*paper.src.height-z,2*z,2*z,cx-r,cy-r,2*r,2*r);
    g.strokeStyle='#d8662a';g.lineWidth=1.5;g.beginPath();g.moveTo(cx-r,cy);g.lineTo(cx+r,cy);g.moveTo(cx,cy-r);g.lineTo(cx,cy+r);g.stroke();g.restore();
    g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
  }
  $('paperDone').disabled=!good;
}
$('openPaper').onclick=()=>{
  if(!state)return say('Hãy mở ảnh trước.');
  const raw=images.get(project.raw||project.original).src,c=surface(raw.width,raw.height);c.getContext('2d').drawImage(raw,0,0);
  const guess=findPaper(c),size=guess?Math.abs(guess.reduce((s,[x,y],i)=>{const [u,v]=guess[(i+1)%4];return s+x*v-u*y;},0))/2:0,found=size>.3?guess:null;paper={src:c,corners:found||[[.04,.04],[.96,.04],[.96,.96],[.04,.96]]};corner=-1;
  $('paperNote').textContent=found?'Đã tìm thấy mép giấy. Kiểm tra lại từng góc.':'Chưa tìm được mép giấy rõ. Kéo bốn góc tới mép ảnh.';
  $('paperBox').showModal();paperView();
};
$('paperView').onpointerdown=e=>{
  const c=$('paperView'),q=point(e,c),near=paper.corners.map(([x,y])=>Math.hypot(x*c.width-q[0],y*c.height-q[1]));
  corner=near.indexOf(Math.min(...near));c.setPointerCapture(e.pointerId);$('paperView').onpointermove(e);
};
$('paperView').onpointermove=e=>{if(corner<0)return;const c=$('paperView'),[x,y]=point(e,c);paper.corners[corner]=[clamp(x/c.width,0,1),clamp(y/c.height,0,1)];paperView();};
$('paperView').onpointerup=$('paperView').onpointercancel=()=>{corner=-1;paperView();};
$('paperFull').onclick=()=>{paper.corners=fullPage();paperView();};
$('paperCancel').onclick=()=>$('paperBox').close();
$('paperDone').onclick=()=>{
  const busy=state.regions.length||project.versions.length||project.persons.some(p=>p.box);
  if(busy&&!confirm('Nắn ảnh làm đổi vị trí nên các vùng, khung mặt và phiên bản hiện có sẽ được bỏ. Ảnh chụp ban đầu vẫn giữ. Tiếp tục?'))return;
  $('paperBox').close();
  job('Nắn ảnh giấy',async tick=>{
    tick();
    const {src,corners:p}=paper,len=(a,b)=>Math.hypot((a[0]-b[0])*src.width,(a[1]-b[1])*src.height),wide=Math.max(len(p[0],p[1]),len(p[3],p[2])),tall=Math.max(len(p[0],p[3]),len(p[1],p[2]));
    let ratio=pageRatio({src,corners:p});const chosen=num('paperRatio');if(chosen)ratio=ratio>=1?chosen:1/chosen;
    let w=wide,h=w/ratio;if(h<tall){h=tall;w=h*ratio;}
    const k=Math.min(1,4096/Math.max(w,h));w=Math.max(8,Math.round(w*k));h=Math.max(8,Math.round(h*k));
    const flat=flattenPage({src,corners:p,strength:0,mode:'color'},w,h);tick();
    const old=images.get(project.raw||project.original),raw=old.id,file=new File([await blobOf(flat,'image/png')],project.name+'-da-nan.png',{type:'image/png'}),id=newId('i');
    images.set(id,{id,name:file.name,type:file.type,blob:file,src:flat,role:'original'});
    // Lịch sử cũ gắn với hệ tọa độ khác nên bắt đầu lại từ ảnh đã nắn.
    project={...project,raw,original:id,versions:[],persons:project.persons.map(v=>({...v,box:null}))};
    state={base:id,params:freshParams(),regions:[]};past=[];future=[];target=region=-1;cam={z:1,x:.5,y:.5};dirty=true;sync();
    say('Đã nắn thành '+w+' × '+h+' px. Ảnh chụp ban đầu vẫn được giữ trong dự án.');
  });
};
$('rawBack').onclick=()=>{const v=images.get(project.raw);download(v.blob,v.name);};
$('guardFaces').onchange=showPlus;
window.addEventListener('studio-sync',()=>{showPlus();compareAreas();});
$('sidebar').addEventListener('click',e=>{if(e.target.dataset?.tab==='plus')compareAreas();});
$('against').addEventListener('change',compareAreas);
for(const label of document.querySelectorAll('[data-pane=plus] .slide')){const [i,o]=[label.querySelector('input'),label.querySelector('output')];i.addEventListener('input',()=>{o.textContent=i.value;});o.textContent=i.value;}
showPlus();
if(location.hash==='#anh-giay')$('paperCard').open=true;
