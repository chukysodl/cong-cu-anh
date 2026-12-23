'use strict';
const queue=[];
let selected=0,logo=null,refreshToken=0,debounce;
const controls=[...$('options').querySelectorAll('input:not([type=file]),select')];
const defaults=controls.map(el=>[el,el.type==='checkbox'?el.checked:el.value]);

function options(){
  const data={};
  for(const el of controls){
    if(!el.validity.valid)throw Error('Kiểm tra lại giá trị '+el.parentElement.firstChild.textContent+'.');
    data[el.id]=el.type==='checkbox'?el.checked:['number','range'].includes(el.type)?Number(el.value):el.value;
  }
  if(!val('from'))throw Error('Vui lòng nhập số bắt đầu.');
  data.extension=data.format.toLowerCase();
  data.logo=logo;
  return data;
}
function dimensions(item,opt){
  const factor=opt.unit==='cm'?300/2.54:1;
  const x=opt.width?Math.max(1,Math.round(opt.width*factor)):0;
  const y=opt.height?Math.max(1,Math.round(opt.height*factor)):0;
  const scale=x||y?Math.min(x?x/item.w:Infinity,y?y/item.h:Infinity):1;
  const exact=x&&y&&opt.fit!=='fit';
  const w=exact?x:Math.max(1,Math.round(item.w*scale));
  const h=exact?y:Math.max(1,Math.round(item.h*scale));
  checkCanvas(w,h);
  return {w,h};
}
function mark(g,w,h,opt){
  if(!opt.water&&!opt.logo)return;
  const side=Math.min(w,h), padding=.035*side;
  const length=side*opt.markSize/100;
  const font=length/6;
  g.save();g.globalAlpha=opt.opacity/100;
  g.font='bold '+font+'px Arial';g.fillStyle=opt.color;
  g.textBaseline='middle';g.textAlign='center';
  const textWidth=Math.min(w-padding*2,g.measureText(opt.water).width);
  const lw=opt.logo?length*Math.min(1,opt.logo.width/opt.logo.height):0;
  const lh=lw?lw*opt.logo.height/opt.logo.width:0;
  const bw=Math.max(lw,textWidth),bh=lh+(opt.water?font*1.5:0);
  function stamp(x,y){
    if(lw)g.drawImage(opt.logo,x-lw/2,y-bh/2,lw,lh);
    if(opt.water){
      g.shadowColor='#000a';g.shadowBlur=font*.16;g.shadowOffsetY=font*.06;
      g.fillText(opt.water,x,y+bh/2-font*.7,textWidth);
    }
  }
  if(opt.position==='tile'){
    const d=Math.hypot(w,h);
    g.translate(w/2,h/2);g.rotate(-.45);
    const stepX=Math.max(bw+padding*2,d/25),stepY=Math.max(bh+padding*3,d/25);
    for(let x=-Math.ceil(d/stepX/2);x<=Math.ceil(d/stepX/2);x++)
      for(let y=-Math.ceil(d/stepY/2);y<=Math.ceil(d/stepY/2);y++)stamp(x*stepX,y*stepY);
  }else{
    const axes=opt.position;
    stamp(axes[1]==='c'?w/2:axes[1]==='r'?w-padding-bw/2:padding+bw/2,
      axes[0]==='c'?h/2:axes[0]==='b'?h-padding-bh/2:padding+bh/2);
  }
  g.restore();
}
function paintBatch(c,src,w,h,opt){
  c.width=w;c.height=h;
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';
  if(opt.extension==='jpg')rect(g,'#ffffff',0,0,w,h);
  const scale=(opt.fit==='crop'?Math.max:Math.min)(w/src.width,h/src.height);
  const sw=src.width*scale,sh=src.height*scale;
  g.drawImage(src,(w-sw)/2,(h-sh)/2,sw,sh);
  mark(g,w,h,opt);
}


// Preserve a JPEG EXIF segment only on explicit opt-in. The pixels have already
// been oriented by the browser. Reset orientation and drop the thumbnail pointer.
async function originalExif(file){
  if(!file)return null;
  const bytes=new Uint8Array(await file.slice(0,1048576).arrayBuffer());
  const v=new DataView(bytes.buffer);
  if(bytes.length<4||v.getUint16(0)!==0xffd8)return null;
  for(let p=2;p+4<=bytes.length;){
    const marker=v.getUint16(p),len=v.getUint16(p+2);
    if(marker===0xffda||marker===0xffd9||len<2||p+2+len>bytes.length)break;
    const end=p+2+len,base=p+10;
    if(marker===0xffe1&&len>=16&&v.getUint32(p+4)===0x45786966&&v.getUint16(p+8)===0){
      const le=v.getUint16(base)===0x4949;
      if(v.getUint16(base+2,le)!==42)return null;
      const first=base+v.getUint32(base+4,le);
      if(first<base+8||first+2>end)return null;
      const n=v.getUint16(first,le),tail=first+2+12*n;
      if(tail+4>end)return null;
      for(let k=first+2;k<tail;k+=12){
        if(v.getUint16(k,le)===0x112)v.setUint16(k+8,1,le);
      }
      v.setUint32(tail,0,le);
      return bytes.slice(p,end);
    }
    p=end;
  }
  return null;
}
async function compress(c,opt,exif){
  const type={jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[opt.extension];
  async function encode(q){
    if(type==='image/png')return png300(c);
    const blob=await blobOf(c,type,q);
    if(type!=='image/jpeg')return blob;
    const bytes=new Uint8Array(await blob.arrayBuffer());
    if(bytes[2]===255&&bytes[3]===224){
      bytes.set([1,1,44,1,44],13);
    }
    return exif?new Blob([bytes.subarray(0,2),exif,bytes.subarray(2)],{type}):new Blob([bytes],{type});
  }
  const target=opt.target*1024;
  let hi=opt.quality/100,lo=.08;
  let best=await encode(hi);
  if(!target||best.size<=target||type==='image/png')return best;
  best=await encode(lo);
  if(best.size>target)return best;
  for(let i=0;i<8;i++){
    const mid=(lo+hi)/2,test=await encode(mid);
    if(test.size<=target){best=test;lo=mid;}else hi=mid;
  }
  return best;
}
function label(item,i,opt){
  const base=opt.prefix.trim()||item.name;
  return base+((opt.prefix.trim()||opt.number)?'_'+String(opt.from+i).padStart(+opt.digits,'0'):'');
}
async function processPhoto(item,opt,tick){
  const {w,h}=dimensions(item,opt);
  const src=item.file?await decode(item.file,0):item.src;
  const c=surface(1,1);
  try{
    const exif=opt.stripExif||opt.extension!=='jpg'?null:await originalExif(item.file);
    let blob,scale=1;
    do{
      tick();
      paintBatch(c,src,Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),opt);
      blob=await compress(c,opt,exif);
      if(!opt.target||blob.size<=opt.target*1024)break;
      if(!opt.shrink||Math.min(c.width,c.height)<=32)
        throw Error('Ảnh “'+item.name+'” vẫn còn '+sizeText(blob.size)+'. Hãy tăng giới hạn KB, cho phép thu nhỏ hoặc chọn JPG/WebP.');
      scale*=Math.min(.86,Math.sqrt(opt.target*1024/blob.size)*.94);
    }while(true);
    item.result=c.width+' × '+c.height+' • '+sizeText(blob.size);
    return blob;
  }finally{src.close?.();c.width=0;}
}
function list(){
  $('count').textContent=queue.length?'Danh sách • '+queue.length+' ảnh':'Chưa có ảnh';
  $('list').replaceChildren(...queue.map((item,i)=>{
    const b=button('',()=>{selected=i;list();preview();},i===selected);
    const name=document.createElement('span'),result=document.createElement('small');
    name.textContent=(i+1)+'. '+item.name;result.textContent=item.result||(item.file?sizeText(item.bytes):'Ảnh mẫu');
    b.append(item.thumb,name,result);b.title=item.name;
    return b;
  }));
  for(const k of ['remove','clear','zip','one'])$(k).disabled=!queue.length;
  $('view').hidden=!queue.length;$('blank').hidden=!!queue.length;
}
function preview(){
  const token=++refreshToken;
  clearTimeout(debounce);
  $('warning').textContent='';$('summary').textContent='';$('info').textContent='';
  $('q').value=val('quality')+'%';
  $('qualityBox').hidden=val('format')==='PNG';
  $('note').textContent=val('format')==='PNG'?'PNG nén không mất dữ liệu. Với giới hạn thấp, hãy cho phép thu nhỏ.':'Khi đặt giới hạn KB, công cụ tìm mức chất lượng phù hợp cho từng ảnh.';
  $('stripExif').disabled=val('format')!=='JPG';
  $('privacy').textContent=val('format')!=='JPG'||$('stripExif').checked?'Ảnh xuất mới không giữ EXIF gốc.':'Có thể giữ vị trí, ngày và thông tin máy ảnh từ JPG gốc. Chỉ dùng khi bạn đồng ý chia sẻ thông tin này.';
  if(!queue.length)return;
  let opt,dim;
  const item=queue[selected];
  try{
    opt=options();dim=dimensions(item,opt);
    const scale=Math.min(1,1300/Math.max(dim.w,dim.h));
    paintBatch($('view'),item.thumb,Math.max(1,Math.round(dim.w*scale)),Math.max(1,Math.round(dim.h*scale)),opt);
    $('info').textContent=label(item,selected,opt)+'.'+opt.extension;
    $('summary').textContent=item.w+' × '+item.h+' → '+dim.w+' × '+dim.h+' px • Đang tính dung lượng…';
  }catch(e){$('warning').textContent=e.message;return;}
  debounce=setTimeout(async()=>{
    try{
      const test={...item};
      const blob=await processPhoto(test,opt,()=>{if(token!==refreshToken)throw Error();});
      if(token!==refreshToken)return;
      const image=await createImageBitmap(blob);
      if(token===refreshToken){
        const view=$('view'),g=view.getContext('2d');
        g.clearRect(0,0,view.width,view.height);
        g.drawImage(image,0,0,view.width,view.height);
        $('summary').textContent='Gốc '+item.w+' × '+item.h+' px → '+test.result;
      }
      image.close();
    }catch(e){if(token===refreshToken){$('summary').textContent='';$('warning').textContent=e.message;}}
  },350);
}
function changed(){
  const resetList=queue.some(item=>item.result)||$('list').childElementCount!==queue.length;
  for(const item of queue)item.result=null;
  if(resetList)list();
  preview();
}
function add(files){
  job('Đọc ảnh',async tick=>{
    const group=[];
    for(const [i,file] of files.entries()){
      tick(i+1,files.length);
      const source=await decode(file,0);
      const w=source.width,h=source.height,k=Math.min(1,280/Math.max(w,h));
      const thumb=surface(Math.max(1,Math.round(w*k)),Math.max(1,Math.round(h*k)));
      thumb.getContext('2d').drawImage(source,0,0,thumb.width,thumb.height);source.close();
      group.push({file,name:file.name.replace(/\.[^.]+$/,'')||'Ảnh',w,h,thumb,bytes:file.size});
    }
    tick();selected=queue.length;queue.push(...group);changed();
  });
}
inputFiles('files',add);dropFiles($('drop'),add);
$('demo').onclick=()=>{
  selected=queue.length;
  for(const item of demoPhotos()){
    const thumb=surface(240,216);
    thumb.getContext('2d').drawImage(item.src,0,0,240,216);
    queue.push({name:item.caption,src:item.src,thumb,w:1000,h:900,bytes:0});
  }
  changed();
};
$('remove').onclick=()=>{queue.splice(selected,1);selected=Math.max(0,Math.min(selected,queue.length-1));changed();};
$('clear').onclick=()=>{queue.length=0;selected=0;changed();};
for(const el of controls)el.oninput=changed;
inputFiles('logo',files=>job('Đọc logo',async()=>{logo=await decode(files[0],1200);$('removeLogo').disabled=false;changed();}));
$('removeLogo').onclick=()=>{logo=null;$('removeLogo').disabled=true;changed();};
$('reset').onclick=()=>{
  for(const [el,v] of defaults)el[el.type==='checkbox'?'checked':'value']=v;
  $('removeLogo').click();
};
for(const kind of ['zip','one'])$(kind).onclick=()=>job('Xử lý ảnh',async tick=>{
  const opt=options();
  clearTimeout(debounce);refreshToken++;
  queue.forEach((item,i)=>item.label=label(item,i,opt));
  let i=0;
  const run=item=>{tick(++i,kind==='zip'?queue.length:1);return processPhoto(item,opt,tick);};
  try{
    const blob=kind==='zip'?await imageZip(queue,opt.extension,run):await run(queue[selected]);
    $('summary').textContent='Đã xử lý '+i+' ảnh • '+sizeText(blob.size);
    $('warning').textContent='';
    return {blob,name:kind==='zip'?'Anh-da-xu-ly.zip':queue[selected].label.replace(/[\\/:*?"<>|]/g,'_')+'.'+opt.extension};
  }catch(e){$('warning').textContent=e.message;$('summary').textContent='';throw e;}
  finally{list();}
});
list();preview();
