'use strict';

const $=id=>document.getElementById(id);
const val=id=>$(id).value;
const num=id=>Number(val(id));
const clamp=(v,min,max)=>Math.max(min,Math.min(v,max));
const copy=v=>structuredClone(v);
const buttons=(selector,fn)=>document.querySelectorAll(selector).forEach(b=>b.onclick=()=>fn(b));
let timer;
function say(s){
  clearTimeout(timer);
  $('status').textContent=s;
  timer=setTimeout(()=>$('status').textContent='',4800);
}
function sizeText(n){
  return n>=1048576?(n/1048576).toFixed(2)+' MB':Math.ceil(n/1024)+' KB';
}
function inputFiles(id,fn){
  $(id).onchange=e=>{
    const files=Array.from(e.target.files);
    e.target.value='';
    if(files.length)fn(files);
  };
}
function dropFiles(element,fn){
  element.addEventListener('dragover',e=>e.preventDefault());
  element.addEventListener('drop',e=>{
    e.preventDefault();
    if(e.dataTransfer.files.length)fn(Array.from(e.dataTransfer.files),e);
  });
}
function checkCanvas(w,h){
  if(!(w>=1&&h>=1&&w<=16384&&h<=16384&&w*h<=32000000))
    throw Error('Kích thước ngoài giới hạn. Hãy chọn tối đa 32 triệu điểm ảnh và 16.384 px mỗi cạnh.');
}

async function decode(file,limit=4096){
  if(!file || /svg/i.test(file.type)||/\.svgz?$/i.test(file.name))throw Error('Hãy chọn ảnh JPG, PNG hoặc WebP.');
  let src;
  try{src=await createImageBitmap(file,{imageOrientation:'from-image'});}
  catch{throw Error('Không đọc được ảnh '+(file.name||'đã chọn')+'.');}
  if(!limit||Math.max(src.width,src.height)<=limit)return src;
  const scale=limit/Math.max(src.width,src.height);
  const c=surface(Math.max(1,Math.round(src.width*scale)),Math.max(1,Math.round(src.height*scale)));
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';
  g.drawImage(src,0,0,c.width,c.height);
  src.close();
  return c;
}

function point(e,c){
  const r=c.getBoundingClientRect();
  return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];
}
function blobOf(c,type,quality){
  return new Promise((resolve,reject)=>c.toBlob(blob=>blob&&blob.type===type?resolve(blob):
    reject(Error('Trình duyệt chưa hỗ trợ định dạng hoặc kích thước đã chọn.')),type,quality));
}
function button(label,click,active=false){
  const b=document.createElement('button');
  b.textContent=label;b.onclick=click;
  if(active)b.setAttribute('aria-pressed','true');
  return b;
}
function remember(stack,value){
  stack.push(copy(value));
  if(stack.length>60)stack.shift();
}
async function job(label,fn){
  const modal=$('wait');
  if(modal.open)return;
  let stopped=false;
  $('stop').onclick=()=>stopped=true;
  modal.oncancel=e=>{e.preventDefault();stopped=true;};
  $('meter').removeAttribute('value');
  $('message').textContent=label;
  function tick(index,total){
    if(stopped)throw Error('Đã dừng xử lý.');
    if(total){
      $('message').textContent=label+' • '+index+' / '+total;
      $('meter').max=total;$('meter').value=index;
    }
  }
  modal.showModal();
  try{
    const result=await fn(tick);
    tick();
    if(result?.blob)download(result.blob,result.name);
  }catch(e){say(e.message||'Không xử lý được. Vui lòng thử lại.');}
  finally{modal.close();}
}
