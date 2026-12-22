'use strict';
const $=id=>document.getElementById(id);
const canvas=$('canvas');
const fields=['title','subtitle','kicker','color'];
const drafts=structuredClone(layouts);
const limits={mau:4,lo:60};
let samples;
const albums={mau:[],lo:[]};
const selection={mau:0,lo:0};
let mode='mau', type='poster', page=0, regions=[], noticeTimer, frame;
const album=()=>albums[mode]||[];
const current=()=>album()[selection[mode]];
const batch=()=>mode==='lo';
const clamp=(n,max)=>Math.min(max,Math.max(0,n));
const px=mm=>mmToPx(mm,300);

function notify(message) {
  clearTimeout(noticeTimer);
  $('status').textContent=message;
  noticeTimer=setTimeout(()=>$('status').textContent='',4500);
}

function setMode() {
  const hash=location.hash.slice(1);
  mode=['ai','lo'].includes(hash)?hash:'mau';
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+mode)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  const ai=mode==='ai';
  $('heading').textContent={mau:'Tạo ảnh theo mẫu',ai:'Soạn yêu cầu AI',lo:'Ảnh thẻ hàng loạt'}[mode];
  document.title=$('heading').textContent+' · Công cụ ảnh';
  $('batch').hidden=$('zip').hidden=!batch();
  $('ai').hidden=$('promptBox').hidden=!ai;
  $('preview').hidden=$('photos').hidden=$('demo').hidden=ai;
  $('templates').hidden=$('settings').hidden=mode!=='mau';
  $('loadError').hidden=true;
  if(ai)updatePrompt();
  else setLayout(type);
  window.scrollTo(0,0);
}

function setLayout(key) {
  type=key;
  for(const id of fields)$(id).value=drafts[type][id];
  document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.layout===type));
  $('files').multiple=batch()||type==='paper';
  $('portraitBox').hidden=!batch();
  $('pdf').hidden=!batch()&&type!=='paper';
  $('captionBox').hidden=batch()||type!=='paper';
  $('hint').textContent=batch()?'ZIP gồm một JPG mỗi người. PNG/JPG chỉ tải trang đang xem. PDF gồm tất cả các trang, in ở tỷ lệ 100%.':
    type==='paper'?'Chọn tối đa 4 ảnh. Kéo để căn ảnh, chọn từng ảnh để thêm chú thích. In ở tỷ lệ 100%.':
    'Kéo ảnh trong khung để căn chỉnh. Tệp tải về giữ kích thước gốc của mẫu.';
  refresh();
}

for(const id of fields)$(id).oninput=()=>{
  drafts[type][id]=$(id).value;
  requestDraw();
};
for(const button of document.querySelectorAll('[data-layout]'))button.onclick=()=>setLayout(button.dataset.layout);
for(const [color,name] of Object.entries({'#2347b6':'Xanh lam','#146756':'Xanh lá','#a83754':'Đỏ mận','#673ca5':'Tím','#b74d12':'Cam đất'})){
  const b=document.createElement('button');
  b.style.background=color;
  b.setAttribute('aria-label',name);
  b.dataset.color=color;
  b.onclick=()=>{$('color').value=color;$('color').oninput();};
  $('palette').append(b);
}

const storageKey=()=>'cong-cu-anh/v1/'+type;
$('save').onclick=()=>{
  try{
    const config=Object.fromEntries(fields.map(id=>[id,$(id).value]));
    localStorage.setItem(storageKey(),JSON.stringify(config));
    notify('Đã lưu chữ và màu trên thiết bị.');
  }catch{notify('Không thể lưu. Hãy kiểm tra quyền lưu trữ của trình duyệt.');}
};
$('restore').onclick=()=>{
  try{
    const data=JSON.parse(localStorage.getItem(storageKey()));
    if(!data)return notify('Bố cục này chưa có mẫu đã lưu.');
    if(!fields.every(k=>typeof data[k]==='string')||!/^#[0-9a-f]{6}$/i.test(data.color))throw Error();
    for(const id of fields)drafts[type][id]=data[id];
    setLayout(type);
    notify('Đã mở mẫu đã lưu.');
  }catch{notify('Không đọc được mẫu trên thiết bị này.');}
};

// Decode sequentially. Only the reduced source is retained, never the original file.
async function readPhoto(file,maxSide) {
  if(!file || /svg/i.test(file.type)||/\.svgz?$/i.test(file.name))throw Error();
  const source=await createImageBitmap(file,{imageOrientation:'from-image'});
  try{
    const scale=Math.min(1,maxSide/Math.max(source.width,source.height));
    const src=surface(Math.max(1,Math.round(source.width*scale)),Math.max(1,Math.round(source.height*scale)));
    const ctx=src.getContext('2d');
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,0,0,src.width,src.height);
    return photo(src,file.name.replace(/\.[^.]+$/,'')||'Ảnh');
  }finally{source.close();}
}

function insert(item,target,multiple) {
  const list=albums[target];
  if(!multiple && list.length)list[selection[target]]=item;
  else {
    selection[target]=list.length;
    list.push(item);
  }
}

let busy=false;
async function task(action) {
  if(busy)return;
  busy=true;
  document.querySelector('main').inert=true;
  try{await action();}
  catch(error){console.error(error);notify('Không thể xử lý. Hãy thử ít ảnh hơn hoặc dùng ảnh nhỏ hơn.');}
  finally{busy=false;document.querySelector('main').inert=false;}
}

function loadFiles(files) {
  if(!files.length || mode==='ai')return;
  const target=mode, multiple=$('files').multiple;
  task(async()=>{
    const firstNew=albums[target].length;
    const previousSelection=selection[target];
    $('loadError').hidden=true;
    let failed=0, added=0;
    for(const file of files){
      if(multiple ? albums[target].length>=limits[target] : added)break;
      try{
        notify('Đang đọc ảnh '+(added+failed+1)+' / '+files.length+'…');
        const item=await readPhoto(file,target==='lo'?1200:3600);
        insert(item,target,multiple);
        added++;
      }catch{
        failed++;
        // Dropping a broken file would shift every subsequent name by one.
        // Keep earlier imports and the user's list intact for a clean retry.
        if(target==='lo'){
          albums.lo.splice(firstNew);
          selection.lo=previousSelection;
          $('loadError').textContent='Không đọc được “'+file.name+'” (tệp thứ '+(added+1)+
            '). Chưa thêm đợt này để tránh lệch tên. Hãy sửa tệp rồi chọn lại cả đợt.';
          $('loadError').hidden=!batch();
          notify('Không đọc được ảnh thứ '+(added+1)+'. Chưa thêm đợt này.');
          if(batch())refresh();
          return;
        }
      }
    }
    if(multiple && added)selection[target]=firstNew;
    if(mode===target)refresh();
    const skipped=files.length-added-failed;
    notify('Đã nhận '+added+' ảnh.'+(failed?' Không đọc được '+failed+' tệp.':'')+
      (skipped?' Bỏ qua '+skipped+' ảnh do giới hạn bố cục.':''));
  });
}
$('start').onclick=()=>$('files').click();
$('files').onchange=e=>{loadFiles([...e.target.files]);e.target.value='';};
for(const event of ['dragover','drop'])$('drop').addEventListener(event,e=>{
  e.preventDefault();
  if(event==='drop')loadFiles([...e.dataTransfer.files]);
});

$('demo').onclick=()=>{
  if(album().length&&!confirm('Thay danh sách ảnh đang chỉnh bằng ảnh mẫu?'))return;
  $('loadError').hidden=true;
  albums[mode]=batch()?demoPortraits():(samples??=demoPhotos()).map(item=>({...item}));
  selection[mode]=!batch()&&type==='card'?1:0;
  if(batch())$('names').value='Nguyễn Hồng Hà\nĐỗ Minh Khôi\nVũ Ánh Nguyệt\nLê Bảo An';
  else drafts[type]={...layouts[type]};
  setLayout(type);
};

$('clear').onclick=()=>{
  if(!confirm('Xóa tất cả ảnh trong danh sách này?'))return;
  $('loadError').hidden=true;
  albums[mode]=[];
  selection[mode]=0;
  if(batch())$('names').value='';
  refresh();
};
$('remove').onclick=()=>{
  const i=selection[mode];
  album().splice(i,1);
  if(batch()){
    const lines=$('names').value.split('\n');
    lines.splice(i,1);
    $('names').value=lines.join('\n');
  }
  selection[mode]=Math.max(0,Math.min(i,album().length-1));
  refresh();
};
function refresh() {
  const list=album();
  const multi=batch()||type==='paper';
  $('photoHeading').textContent=multi?'Ảnh ('+list.length+'/'+limits[mode]+')':'Ảnh của bạn';
  $('pickLabel').textContent=multi?(list.length===limits[mode]?'Đã đủ ảnh • Bỏ bớt để thêm':'+ Thêm ảnh'):(list.length?'Thay ảnh đã chọn':'+ Chọn ảnh');
  $('files').disabled=multi && list.length===limits[mode];
  $('adjust').hidden=$('clear').hidden=!list.length;
  $('start').hidden=!!list.length;
  $('exports').hidden=!list.length;
  $('strip').replaceChildren();
  list.forEach((item,i)=>{
    const b=document.createElement('button'), thumb=surface(100,86);
    cover(thumb.getContext('2d'),{...item,x:50,y:50,zoom:100},0,0,100,86);
    b.append(thumb,String(i+1));
    b.setAttribute('aria-label','Ảnh '+(i+1)+' • '+item.name);
    b.onclick=()=>selectPhoto(i);
    $('strip').append(b);
  });
  selectPhoto(selection[mode]);
}
function selectPhoto(i,follow=true) {
  selection[mode]=i;
  const item=current();
  if(item){
    $('fileName').textContent=item.name;
    $('caption').value=item.caption;
    for(const k of ['x','y','zoom'])$(k).value=item[k];
    [...$('strip').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
    const b=$('strip').children[i];
    $('strip').scrollLeft=b.offsetLeft-$('strip').firstElementChild.offsetLeft-90;
  }
  if(batch()&&follow)page=Math.floor(i*Number($('copies').value)/sheet().capacity);
  draw();
}
$('caption').oninput=()=>{current().caption=$('caption').value;requestDraw();};
for(const k of ['zoom','x','y'])$(k).oninput=()=>{current()[k]=+$(k).value;requestDraw();};
$('center').onclick=()=>{
  Object.assign(current(),{zoom:100,x:50,y:50});
  selectPhoto(selection[mode],false);
};

let drag;
canvas.onclick=()=>{if(!album().length&&!busy)$('files').click();};
canvas.onpointerdown=e=>{
  if(busy || !e.isPrimary)return;
  if(!album().length)return;
  const r=canvas.getBoundingClientRect(), sx=canvas.width/r.width, sy=canvas.height/r.height;
  const x=(e.clientX-r.left)*sx,y=(e.clientY-r.top)*sy;
  const hit=regions.find(h=>x>=h.x&&x<h.x+h.w&&y>=h.y&&y<h.y+h.h);
  if(!hit)return;
  selectPhoto(album().indexOf(hit.item),false);
  drag={hit,sx,sy,mouseX:e.clientX,mouseY:e.clientY,x:hit.item.x,y:hit.item.y};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
  const {hit,sx,sy,mouseX,mouseY,x,y}=drag;
  if(hit.dx>0.01)hit.item.x=clamp(x-(e.clientX-mouseX)*sx*100/hit.dx,100);
  if(hit.dy>0.01)hit.item.y=clamp(y-(e.clientY-mouseY)*sy*100/hit.dy,100);
  $('x').value=hit.item.x;
  $('y').value=hit.item.y;
  requestDraw();
};
canvas.onlostpointercapture=()=>drag=null;

// A4 portrait pages, with the original tool's millimetre packing algorithm.
for(let i=1;i<=12;i++)$('copies').add(new Option(i,i));
function sheet() {
  const w=+$('size').value,h={20:30,30:40,35:45,40:60}[w], labels=$('labels').checked;
  const gap=2, margin=8, copies=+$('copies').value;
  const {items}=gridPack(210-2*margin+gap,297-2*margin+gap,[{key:'id',P:{w,h:h+(labels?6:0)}}],gap,0);
  const capacity=items.length;
  const people=album();
  const names=$('names').value.split('\n').map(s=>s.trim());
  people.forEach((person,i)=>person.label=names[i]||person.name);
  const pages=Math.max(1,Math.ceil(people.length*copies/capacity));
  return {w:px(w),h:px(h),items,labels,capacity,copies,pages,margin,people,names};
}
function drawName(g,name,x,y,width) {
  return lettering(g,name,[x,y,width,px(6)],{size:31,color:'#132948',center:true,lines:2});
}

function drawSheet(target,plan,number) {
  const {w,h,items,labels,capacity,copies,margin,people}=plan;
  if(target.width!==2480 || target.height!==3508){
    target.width=2480;target.height=3508;
  }
  const g=target.getContext('2d');
  g.imageSmoothingQuality='high';
  rect(g,'white',0,0,target.width,target.height);
  const hits=[], errors=[];
  if(!people.length)lettering(g,'Thêm ảnh thẻ để bắt đầu',[100,1300,2280,850],{center:true,size:126,color:'#566886'});
  items.forEach((pos,j)=>{
    const i=Math.floor((number*capacity+j)/copies), person=people[i];
    if(!person)return;
    const x=px(margin+pos.x), y=px(margin+pos.y);
    hits.push(cover(g,person,x,y,w,h));
    g.strokeStyle='#bdc6d2';
    g.strokeRect(x-.5,y-.5,w+1,h+1);
    if(labels && drawName(g,person.label,x,y+h+3,w))errors.push('Tên ảnh '+(i+1));
  });
  return {regions:hits,errors:[...new Set(errors)]};
}

function requestDraw(){
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(draw);
}
function updatePortrait(plan) {
  const item=current();
  if(!item)return;
  const portrait=$('portrait'), i=selection.lo;
  $('earlier').disabled=i===0;
  $('later').disabled=i===album().length-1;
  if(document.activeElement!==$('person'))$('person').value=plan.names[i]||'';
  $('person').placeholder=item.name;
  portrait.width=plan.w;
  portrait.height=plan.h;
  const g=portrait.getContext('2d');
  g.imageSmoothingQuality='high';
  rect(g,'white',0,0,plan.w,plan.h);
  cover(g,item,0,0,plan.w,plan.h);
}

$('person').oninput=()=>{
  const names=$('names').value.split('\n');
  names[selection.lo]=$('person').value;
  $('names').value=names.join('\n');
  requestDraw();
};
function swapPhoto(direction) {
  const i=selection.lo, j=i+direction;
  const list=album();
  if(!list[j])return;
  [list[i],list[j]]=[list[j],list[i]];
  selection.lo=j;
  refresh();
}
$('earlier').onclick=()=>swapPhoto(-1);
$('later').onclick=()=>swapPhoto(1);

function draw(){
  if(mode==='ai')return;
  const list=album(), plan=batch()?sheet():null;
  $('pager').hidden=!plan||plan.pages===1;
  let result;
  if(plan){
    page=clamp(page,plan.pages-1);
    $('page').textContent='Trang '+(page+1)+' / '+plan.pages;
    $('prev').disabled=page===0;
    $('next').disabled=page===plan.pages-1;
    const named=list.filter((_,i)=>plan.names[i]).length;
    const extra=plan.names.slice(list.length).filter(Boolean).length;
    $('counts').textContent=named+'/'+list.length+' ảnh có tên • '+plan.w+' × '+plan.h+' px mỗi ảnh'+(extra?' • Dư '+extra+' tên':'');
    updatePortrait(plan);
    result=drawSheet(canvas,plan,page);
  }else{
    const display=list.length?(type==='paper'?list:[current()]):[];
    result=compose(canvas,type,drafts[type],display);
    for(const b of $('palette').children)b.setAttribute('aria-pressed',b.dataset.color===drafts[type].color);
  }
  regions=result.regions;
  $('warning').textContent=result.errors.length?'Chữ tràn khung. Hãy rút gọn '+result.errors.join(', ').toLowerCase()+'.':'';
  $('dims').textContent=canvas.width+' × '+canvas.height+' px'+(plan||type==='paper'?' • 300 dpi':'');
  for(const key of ['png','jpg','zip','pdf','print'])$(key).disabled=!list.length;
}

for(const id of ['size','copies','labels'])$(id).onchange=()=>selectPhoto(selection.lo);
$('names').oninput=requestDraw;
function goPage(direction) {
  const plan=sheet();
  page=clamp(page+direction,plan.pages-1);
  selectPhoto(Math.floor(page*plan.capacity/plan.copies),false);
}
$('prev').onclick=()=>goPage(-1);
$('next').onclick=()=>goPage(1);

// Test one name per person, without rasterizing every page twice.
function confirmOtherPages(plan) {
  if(!plan?.labels || plan.pages===1)return true;
  const probe=surface(1,1).getContext('2d');
  for(const [i,item] of plan.people.entries()){
    const first=Math.floor(i*plan.copies/plan.capacity);
    const last=Math.floor(((i+1)*plan.copies-1)/plan.capacity);
    if(first<=page && page<=last)continue;
    if(drawName(probe,item.label,0,0,plan.w)){
      return confirm('Tên ảnh '+(i+1)+' tràn khung ở trang '+(first+1)+'. Vẫn tiếp tục?');
    }
  }
  return true;
}

async function exportPages(format,plan) {
  if(!confirmOtherPages(plan))return;
  const count=plan?.pages||1;
  const temp=surface(1,1);
  let cancelled=false;
  $('cancel').onclick=()=>cancelled=true;
  $('progressBox').hidden=false;
  $('progress').max=count;
  const render=i=>{
    if(cancelled)throw new DOMException('Đã dừng','AbortError');
    $('progress').value=i+1;
    $('progressText').textContent='Đang tạo trang '+(i+1)+' / '+count;
    if(!plan)return canvas;
    drawSheet(temp,plan,i);
    return temp;
  };
  try{
    if(format==='pdf'){
      const blob=await a4Pdf(count,render);
      if(!cancelled)download(blob,plan?'Anh-the-A4.pdf':'Phu-luc-A4.pdf');
    }else await printPages(count,render,()=>cancelled);
  }catch(error){
    if(!cancelled)throw error;
  }finally{
    temp.width=0;
    $('progressBox').hidden=true;
    $('cancel').onclick=null;
    if(cancelled)notify('Đã dừng. Danh sách ảnh vẫn được giữ.');
  }
}

for(const format of ['png','jpg','print','pdf','zip'])$(format).onclick=()=>task(async()=>{
  draw();
  const plan=batch()?sheet():null;
  const name=plan?'Anh-the-A4-trang-'+(page+1):{poster:'Thong-bao',card:'Thiep',paper:'Phu-luc-A4'}[type];
  if(format!=='zip' && $('warning').textContent && !confirm('Có chữ bị tràn. Vẫn tiếp tục?'))return;
  if(format==='zip'){
    download(await portraitZip(plan.people,plan),'Anh-the.zip');
  }else if(format==='print'||format==='pdf'){
    await exportPages(format,plan);
  }else{
    const blob=format==='jpg'?await jpegWithDpi(canvas,300):await png300(canvas);
    download(blob,name+'.'+format);
  }
});

// AI prompt composer. Reference images never leave this page or enter the clipboard.
function updatePrompt(){
  const subject=$('topic').value.trim()||'[Nhập chủ đề của bạn]';
  const ref=$('refBox').hidden?'':'\nDựa trên ảnh tham chiếu đính kèm. Giữ lại '+($('refNote').value.trim()||'các chi tiết chính')+'.';
  $('prompt').value='Tạo ảnh về '+subject+'.\nPhong cách '+$('style').value.toLowerCase()+', tỷ lệ '+$('ratio').value+'.'+ref+
    '\nBố cục rõ ràng, ánh sáng hài hòa. Chừa khoảng trống để thêm tiêu đề sau. Không chèn chữ hoặc logo.';
  $('copy').disabled=!$('topic').value.trim();
}
for(const id of ['topic','style','ratio','refNote'])$(id).oninput=updatePrompt;
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('prompt').value);
    notify('Đã sao chép yêu cầu.');
  }catch{
    $('prompt').focus();$('prompt').select();
    notify('Đã chọn nội dung. Dùng lệnh Sao chép trên thiết bị.');
  }
};
$('removeRef').onclick=()=>{
  URL.revokeObjectURL($('refView').src);
  $('refView').removeAttribute('src');
  $('refBox').hidden=true;
  updatePrompt();
};
for(const id of ['ref','result'])$(id).onchange=e=>{
  const file=e.target.files[0];
  e.target.value='';
  if(!file)return;
  task(async()=>{
    let image;
    try{image=await readPhoto(file,id==='ref'?600:3600);}
    catch{return notify('Không đọc được ảnh. Hãy dùng PNG, JPG hoặc WebP.');}
    if(id==='ref'){
      $('removeRef').click();
      $('refView').src=URL.createObjectURL(await png300(image.src));
      $('refBox').hidden=false;
      updatePrompt();
    }else{
      const ratio=$('ratio').value;
      type=ratio==='16:9'?'poster':ratio==='1:1'?'card':'paper';
      const list=albums.mau;
      if(list.length>=limits.mau&&!confirm('Thay ảnh đang chọn trong danh sách đã đầy?'))return;
      insert(image,'mau',list.length<limits.mau);
      if(mode==='mau')setLayout(type);
      else location.hash='mau';
    }
  });
};
window.addEventListener('hashchange',setMode);
setMode();
