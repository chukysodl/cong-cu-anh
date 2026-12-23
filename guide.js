'use strict';
const steps=[],canvas=$('board');
let index=0,tool='arrow',drawing=null;
const current=()=>steps[index];
const instructions={
  number:'Chạm để đặt số tiếp theo.',text:'Nhập nội dung rồi chạm vào ảnh.',
  mask:'Kéo phủ kín vùng cần ẩn. Màu che luôn đặc.',curve:'Giữ và vẽ theo đường bạn muốn.',
  arrow:'Kéo từ đuôi đến đầu mũi tên.',line:'Kéo từ điểm đầu tới điểm cuối.',
  rect:'Kéo để khoanh vùng chữ nhật.',ellipse:'Kéo để khoanh vùng elip.'
};
function choose(key){
  tool=key;
  for(const b of $('tools').children)b.setAttribute('aria-pressed',b.dataset.tool===key);
  $('textBox').hidden=key!=='text';
  $('instruction').textContent=instructions[key];
  if(key==='mask')$('color').value='#161b2a';
}
buttons('[data-tool]',b=>choose(b.dataset.tool));
function paintStroke(g,stroke){
  const {points,type,color,width}=stroke;
  const [x,y]=points[0],[a,b]=points.at(-1);
  g.save();g.strokeStyle=g.fillStyle=color;
  g.lineWidth=width;g.lineJoin=g.lineCap='round';
  if(type==='mask'){
    const l=Math.floor(Math.min(x,a)),top=Math.floor(Math.min(y,b));
    g.fillRect(l,top,Math.ceil(Math.max(x,a))-l+1,Math.ceil(Math.max(y,b))-top+1);
  }else if(type==='rect')g.strokeRect(x,y,a-x,b-y);
  else if(type==='ellipse'){
    g.beginPath();g.ellipse((x+a)/2,(y+b)/2,Math.abs(a-x)/2,Math.abs(b-y)/2,0,0,Math.PI*2);g.stroke();
  }else if(type==='number'){
    const radius=width*3.6;
    oval(g,'white',x,y,radius+width*.36);
    oval(g,color,x,y,radius);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink(color.slice(1));g.font='bold '+width*4.2+'px Arial';
    g.fillText(stroke.text,x,y+width*.16,radius*1.6);
  }else if(type==='text'){
    g.font='bold '+width*5+'px Arial';g.textBaseline='middle';
    g.strokeStyle=ink(color.slice(1));g.lineWidth=width*.5;
    const max=g.canvas.width-2*width;
    const start=clamp(x,width,Math.max(width,g.canvas.width-width-g.measureText(stroke.text).width));
    const baseline=clamp(y,width*3,g.canvas.height-width*3);
    g.strokeText(stroke.text,start,baseline,max);g.fillText(stroke.text,start,baseline,max);
  }else{
    g.beginPath();g.moveTo(x,y);
    if(type==='curve'){
      for(let i=1;i<points.length-1;i++){
        const [u,v]=points[i],[r,s]=points[i+1];
        g.quadraticCurveTo(u,v,(u+r)/2,(v+s)/2);
      }
    }
    g.lineTo(a,b);g.stroke();
    if(type==='arrow'){
      const angle=Math.atan2(b-y,a-x),length=Math.min(width*4.8,Math.hypot(b-y,a-x)*.55);
      g.beginPath();g.moveTo(a,b);
      for(const sign of [-1,1])g.lineTo(a-length*Math.cos(angle+sign*.55),b-length*Math.sin(angle+sign*.55));
      g.closePath();g.fill();
    }
  }
  g.restore();
}

// Flatten every mask into opaque pixels before resizing or encoding. Never embed
// the imported bitmap or a reversible layer in a guide export.
function flatten(step,target=surface(1,1),pending=null){
  const {src,strokes}=step;
  if(target.width!==src.width||target.height!==src.height){
    target.width=src.width;target.height=src.height;
  }
  const g=target.getContext('2d');
  rect(g,'#ffffff',0,0,target.width,target.height);g.drawImage(src,0,0);
  const all=pending?[...strokes,pending]:strokes;
  for(const mask of [false,true])for(const s of all)if((s.type==='mask')===mask)paintStroke(g,s);
  return target;
}
function show(){
  const step=current();
  if(step)flatten(step,canvas,drawing);
  else canvas.width=0;
  $('undo').disabled=!step?.strokes.length;$('redo').disabled=!step?.redo.length;
  $('dims').textContent=step?step.src.width+' × '+step.src.height+' px':'';
  $('hint').textContent=steps.length?steps.length+' bước • '+Math.ceil(steps.length/num('perPage'))+' trang PDF, 300 dpi':'Chọn một hoặc nhiều ảnh để bắt đầu.';
}
function sync(){
  drawing=null;
  const step=current();
  canvas.hidden=!step;$('blank').hidden=!!step;
  for(const key of ['remove','pdf','long','single','caption'])$(key).disabled=!step;
  $('caption').value=step?.caption||'';
  $('prev').disabled=!index;$('next').disabled=index>=steps.length-1;
  $('count').textContent='Các bước ('+steps.length+')';
  $('steps').replaceChildren(...steps.map((item,i)=>{
    const b=button('Bước '+(i+1),()=>{index=i;sync();},i===index);
    if(!item.thumb){
      item.thumb=surface(112,68);
      const k=Math.min(112/item.src.width,68/item.src.height);
      const src=item.strokes.length?flatten(item):item.src;
      item.thumb.getContext('2d').drawImage(src,0,0,src.width*k,src.height*k);
      if(src!==item.src)src.width=0;
    }
    b.prepend(item.thumb);return b;
  }));
  if(step)$('steps').scrollLeft=$('steps').children[index].offsetLeft-$('steps').firstChild.offsetLeft-55;
  show();
}
function addSteps(images){
  if(!images.length)return;
  index=steps.length;
  for(const src of images)steps.push({src,caption:'',strokes:[],redo:[]});
  sync();
}
function load(files){
  job('Nhập ảnh',async tick=>{
    const images=[];
    for(const [i,file] of files.entries()){
      tick(i+1,files.length);
      images.push(await decode(file,4096));
    }
    tick();addSteps(images);
  });
}
inputFiles('files',load);dropFiles($('drop'),load);
$('demo').onclick=()=>addSteps([landscape(),landscape(2)]);
$('caption').oninput=()=>current().caption=val('caption');
$('perPage').onchange=show;
$('remove').onclick=()=>{
  if(!confirm('Xóa ảnh và chú thích của bước này?'))return;
  steps.splice(index,1)[0].src.close?.();index=Math.max(0,Math.min(index,steps.length-1));sync();
};
for(const [id,offset] of [['prev',-1],['next',1]])$(id).onclick=()=>{
  const to=index+offset;
  [steps[index],steps[to]]=[steps[to],steps[index]];index=to;sync();
};
document.addEventListener('paste',e=>{
  const files=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'));
  if(files.length&&!$('wait').open){e.preventDefault();load(files);}
});
$('paste').onclick=async()=>{
  try{
    const items=await navigator.clipboard.read();
    for(const item of items){
      const type=item.types.find(t=>t.startsWith('image/'));
      if(type){load([await item.getType(type)]);return;}
    }
    say('Bộ nhớ tạm chưa có ảnh.');
  }catch{say('Hãy dán bằng Ctrl + V hoặc chọn tệp ảnh.');}
};
$('capture').onclick=async()=>{
  if(!navigator.mediaDevices?.getDisplayMedia)return say('Trình duyệt chưa hỗ trợ chụp màn hình. Hãy dán ảnh hoặc chọn tệp.');
  let stream;
  const video=document.createElement('video');
  try{
    stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
    video.srcObject=stream;video.muted=true;video.playsInline=true;
    await video.play();
    const w=video.videoWidth,h=video.videoHeight;
    if(!w||!h)throw Error();
    const k=Math.min(1,4096/Math.max(w,h)),c=surface(Math.round(w*k),Math.round(h*k));
    c.getContext('2d').drawImage(video,0,0,c.width,c.height);
    stream.getTracks().forEach(t=>t.stop());
    addSteps([c]);
  }catch{say('Chưa chụp được. Bạn có thể chọn cửa sổ khác hoặc dán ảnh bằng Ctrl + V.');}
  finally{stream?.getTracks().forEach(t=>t.stop());video.srcObject=null;}
};

function pos(e){
  const [x,y]=point(e,canvas);
  return [clamp(x,0,canvas.width),clamp(y,0,canvas.height)];
}
canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||!current())return;
  if(tool==='text'&&!val('annotation').trim())return $('annotation').focus();
  canvas.setPointerCapture(e.pointerId);
  const number=current().strokes.filter(s=>s.type==='number').length+1;
  drawing={type:tool,color:val('color'),points:[pos(e)],width:Math.max(1,num('weight')*Math.min(canvas.width,canvas.height)/660),
    text:tool==='number'?String(number):val('annotation')};
  show();
};
canvas.onpointermove=e=>{
  if(!drawing||!canvas.hasPointerCapture(e.pointerId))return;
  if(tool==='curve')drawing.points.push(pos(e));
  else if(['text','number'].includes(tool))drawing.points[0]=pos(e);
  else drawing.points[1]=pos(e);
  show();
};
canvas.onpointerup=e=>{
  if(!drawing||!canvas.hasPointerCapture(e.pointerId))return;
  canvas.onpointermove(e);
  const [x,y]=drawing.points[0],[a,b]=drawing.points.at(-1);
  if(['number','text'].includes(tool)||Math.hypot(a-x,b-y)>1){
    current().strokes.push(drawing);current().redo.length=0;current().thumb=null;
  }
  drawing=null;sync();
};
canvas.onpointercancel=()=>{drawing=null;show();};
function undo(from,to){
  const s=current();
  if(!s?.[from].length)return;
  s[to].push(s[from].pop());s.thumb=null;sync();
}
$('undo').onclick=()=>undo('strokes','redo');
$('redo').onclick=()=>undo('redo','strokes');
document.addEventListener('keydown',e=>{
  if(e.target.matches('textarea,input,select')||!(e.ctrlKey||e.metaKey))return;
  if(['z','y'].includes(e.key.toLowerCase())){
    e.preventDefault();$(e.key.toLowerCase()==='y'||e.shiftKey?'redo':'undo').click();
  }
});

function guidePage(c,first,count,total,page=0){
  const w=c.width,h=c.height,scale=w/2480;
  const g=c.getContext('2d');
  g.save();g.scale(scale,scale);g.imageSmoothingQuality='high';
  const H=h/scale;
  rect(g,'#ffffff',0,0,2480,H);
  const title=val('title').trim()||'Hướng dẫn thực hiện';
  const tooLong=lettering(g,title,[128,62,2224,240],{size:90,color:'#102444',lines:2,weight:700});
  if(tooLong)throw Error('Tiêu đề quá dài. Hãy rút gọn trước khi xuất.');
  rect(g,'#304fde',128,335,2224,8);
  const block=(H-495)/count;
  for(let j=0;j<count;j++){
    const i=first+j,s=steps[i];
    if(!s)break;
    const top=400+j*block;
    rect(g,'#304fde',128,top+13,130,92,22);
    lettering(g,String(i+1),[128,top+13,130,92],{size:51,color:'#ffffff',center:true});
    const clip=lettering(g,s.caption||'Bước '+(i+1),[290,top,2060,216],{size:51,color:'#182e51',lines:4});
    if(clip)throw Error('Chú thích bước '+(i+1)+' quá dài. Hãy rút gọn để không mất chữ.');
    const img=flatten(s),k=Math.min(2224/img.width,(block-310)/img.height);
    g.drawImage(img,1240-img.width*k/2,top+234,img.width*k,img.height*k);
    img.width=0;
    rect(g,'#d9e0ed',128,top+block-34,2224,3);
  }
  if(total)lettering(g,'Trang '+(page+1)+' / '+total,[130,H-114,2220,79],{size:38,color:'#556079',center:true});
  g.restore();
  return c;
}
for(const id of ['pdf','single','long'])$(id).onclick=()=>job('Xuất hướng dẫn',async tick=>{
  const n=num('perPage'),total=Math.ceil(steps.length/n);
  if(id==='pdf'){
    const c=surface(2480,3508);
    const blob=await a4Pdf(total,i=>{tick(i+1,total);return guidePage(c,i*n,n,total,i);});
    c.width=0;
    return {blob,name:'Huong-dan.pdf'};
  }
  let c;
  if(id==='single')c=flatten(current());
  else{
    const h=495+steps.length*1570;
    const k=Math.min(1,16000/h,Math.sqrt(31000000/(2480*h)));
    if(k<.3)throw Error('Tài liệu quá dài cho một ảnh rõ nét. Hãy xuất PDF A4.');
    c=guidePage(surface(Math.floor(2480*k),Math.floor(h*k)),0,steps.length,0);
  }
  const jpg=val('format')==='JPG';
  const blob=jpg?await jpegWithDpi(c,300):await png300(c);
  c.width=0;
  return {blob,name:(id==='single'?'Buoc-'+(index+1):'Huong-dan')+(jpg?'.jpg':'.png')};
});
choose('arrow');sync();
