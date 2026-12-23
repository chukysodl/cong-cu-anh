'use strict';
const documents=[],before=$('before');
let selected=0,printView=false,drag=-1,pending=null;
const current=()=>documents[selected];
const perPage=()=>val('layout')==='pair'?2:1;
function detect(item){
  const q=findPaper(item.src);
  item.corners=q||fullPage();
  item.message=q?'Đã ước lượng 4 góc. Kiểm tra và kéo lại nếu cần.':'Mép giấy chưa rõ. Đang lấy cả ảnh, hãy chỉnh bằng tay.';
}
function createItem(src,name){
  const item={src,name,mode:'color',strength:65,threshold:160};
  detect(item);return item;
}
function importDocs(files){
  job('Nhận diện giấy tờ',async tick=>{
    const incoming=[];
    for(const [i,file] of files.entries()){
      tick(i+1,files.length);await pausePaint();
      const image=await decode(file,3600);
      if(Math.min(image.width,image.height)<12)throw Error('Ảnh quá nhỏ. Hãy chọn ảnh rõ hơn.');
      const src=surface(image.width,image.height),g=src.getContext('2d',{willReadFrequently:true});
      rect(g,'white',0,0,src.width,src.height);g.drawImage(image,0,0);image.close?.();
      incoming.push(createItem(src,file.name));
    }
    tick();selected=documents.length;documents.push(...incoming);printView=false;sync();
  });
}
inputFiles('files',importDocs);inputFiles('camera',importDocs);dropFiles($('board'),importDocs);
$('demo').onclick=()=>{
  const c=surface(1100,900),g=c.getContext('2d');
  rect(g,'#445168',0,0,1100,900);
  g.translate(174,112);g.transform(1,.12,-.09,1,0,0);
  const paper=g.createLinearGradient(0,0,780,530);
  paper.addColorStop(0,'#fefcf7');paper.addColorStop(.45,'#fff');paper.addColorStop(.75,'#abacb2');paper.addColorStop(1,'#efefef');
  rect(g,paper,0,0,800,575);
  fitted(g,'THƯ VIỆN BAN MAI',400,83,650,38,'#285663');
  fitted(g,'PHIẾU MƯỢN SÁCH',400,163,700,45);
  fitted(g,'Tài liệu minh họa   •   Lớp 4A',400,232,650,24);
  ['Tên sách','Ngày mượn','Ngày trả'].forEach((s,i)=>{
    fitted(g,s,78,315+i*76,185,26,'#303340',false,'left');
    rect(g,'#676977',259,323+i*76,466,2);
  });
  selected=documents.length;documents.push(createItem(c,'Phiếu mượn sách mẫu'));printView=false;sync();
};
function dimensions(item){
  const maxH=perPage()===1?287:140;
  switch(val('dimensions')){
    case 'custom':{
      const w=num('mmW'),h=num('mmH');
      if(w<5||h<5||w>200||h>maxH)throw Error('Chọn kích thước từ 5 mm đến 200 × '+maxH+' mm.');
      return [w,h];
    }
    case 'page':
      if(perPage()===2)throw Error('Hãy chọn mỗi ảnh một trang cho tài liệu A4.');
      return [200,200*297/210];
    case 'card':return [85.6,54];
    default:{
      const ratio=pageRatio(item),w=Math.min(200,maxH*ratio);
      return [w,w/ratio];
    }
  }
}
function flat(item,scale){
  const [w,h]=dimensions(item);
  return flattenPage(item,Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
}
function pageAt(page,preview=false){
  const c=pageSurface(false,preview?810:2480),g=c.getContext('2d');
  const scale=preview?c.width/210:300/25.4;
  for(let i=0;i<perPage();i++){
    const doc=documents[page*perPage()+i];if(!doc)continue;
    const src=flat(doc,scale);
    g.drawImage(src,Math.round((c.width-src.width)/2),Math.round((i+.5)*c.height/perPage()-src.height/2));
    src.width=0;
  }
  return c;
}
function drawOriginal(){
  const {src,corners}=current(),scale=Math.min(1400/Math.max(src.width,src.height),1);
  before.width=Math.round(src.width*scale);before.height=Math.round(src.height*scale);
  const g=before.getContext('2d'),w=before.width,h=before.height;
  g.drawImage(src,0,0,w,h);
  const unit=w/Math.max(130,before.clientWidth);
  g.beginPath();g.rect(0,0,w,h);
  const pts=corners.map(([x,y])=>[x*w,y*h]);
  g.moveTo(...pts[0]);pts.slice(1).forEach(p=>g.lineTo(...p));g.closePath();
  g.fillStyle='#06163775';g.fill('evenodd');
  g.lineWidth=2*unit;g.strokeStyle='#235aff';g.stroke();
  pts.forEach(([x,y],i)=>{
    oval(g,'white',x,y,10*unit);oval(g,i===drag?'#ff7532':'#2150f5',x,y,8*unit);
    fitted(g,i+1,x,y,12*unit,11*unit,'white');
  });
}
function preview(){
  clearTimeout(pending);
  $('export').disabled=!documents.length;
  $('mmH').max=perPage()===1?287:140;
  $('custom').hidden=val('dimensions')!=='custom';
  if(!current()){$('measure').textContent='Chọn ảnh để xem kích thước.';return;}
  const item=current(),page=Math.floor(selected/perPage());
  $('pages').textContent='Trang '+(page+1)+' / '+Math.ceil(documents.length/perPage());
  $('amount').textContent=item.strength+'%';
  $('darkBox').hidden=item.mode!=='bw';
  for(const b of $('modes').children)b.setAttribute('aria-pressed',b.dataset.mode===item.mode);
  try{
    const mm=dimensions(item);
    $('measure').textContent='Mặt đang chọn • '+mm.map(n=>Number(n.toFixed(2))).join(' × ')+' mm';
    const result=printView?pageAt(page,true):flat(item,1200/Math.max(...mm));
    showPage($('after'),result);
    $('result').textContent=item.message;
  }catch(e){
    $('after').width=1;$('measure').textContent=$('result').textContent=e.message;$('export').disabled=true;
  }
}
function sync(){
  const item=current();
  $('empty').hidden=!!item;$('active').hidden=!item;
  $('name').textContent=item?(selected+1)+' · '+item.name:'Thêm tài liệu';
  $('compare').setAttribute('aria-pressed',!printView);$('paperView').setAttribute('aria-pressed',printView);
  $('adjust').hidden=$('original').hidden=printView;$('views').classList.toggle('single',printView);
  $('caption').textContent=printView?'Bản in A4 • 300 dpi':'Sau khi nắn thẳng';
  $('apply').disabled=!item;
  if(item){
    $('strength').value=item.strength;$('threshold').value=item.threshold;
    $('stripScan').replaceChildren(...documents.map(({src},i)=>{
      const b=button((i+1)+(perPage()===2?(i%2?' · Mặt sau':' · Mặt trước'):''),()=>{selected=i;sync();},i===selected);
      const c=surface(125,78);
      cover(c.getContext('2d'),photo(src,''),0,0,125,78);b.prepend(c);return b;
    }));
    $('stripScan').scrollLeft=$('stripScan').children[selected].offsetLeft-$('stripScan').offsetLeft-5;
    $('up').disabled=selected===0;$('down').disabled=selected===documents.length-1;
    if(!printView)drawOriginal();
  }
  preview();
}
new ResizeObserver(()=>{if(current()&&!printView)drawOriginal();}).observe(before.parentElement);
before.onpointerdown=e=>{
  if(!e.isPrimary||drag!==-1)return;
  const [x,y]=point(e,before),dist=current().corners.map(([u,v])=>Math.hypot(u*before.width-x,v*before.height-y));
  drag=dist.indexOf(Math.min(...dist));before.setPointerCapture(e.pointerId);drawOriginal();
};
before.onpointermove=e=>{
  if(drag<0||!before.hasPointerCapture(e.pointerId))return;
  const [x,y]=point(e,before),q=current().corners.slice();
  q[drag]=[clamp(x/before.width,0,1),clamp(y/before.height,0,1)];
  if(validQuad(q)){
    current().corners=q;current().message='Đã căn góc thủ công.';drawOriginal();
    clearTimeout(pending);pending=setTimeout(preview,100);
  }
};
before.onlostpointercapture=()=>{drag=-1;drawOriginal();preview();};
$('rotate').onclick=()=>{const q=current().corners;q.unshift(q.pop());drawOriginal();preview();};
$('detect').onclick=()=>{detect(current());sync();};
$('full').onclick=()=>{current().corners=fullPage();current().message='Đang lấy toàn bộ ảnh.';sync();};
$('up').onclick=()=>move(-1);$('down').onclick=()=>move(1);
function move(delta){
  const to=selected+delta;
  [documents[to],documents[selected]]=[documents[selected],documents[to]];selected=to;sync();
}
$('remove').onclick=()=>{
  documents.splice(selected,1)[0].src.width=0;selected=Math.max(0,Math.min(selected,documents.length-1));sync();
};
$('compare').onclick=()=>{printView=false;sync();};
$('paperView').onclick=()=>{printView=true;sync();};
buttons('[data-mode]',b=>{if(current()){current().mode=b.dataset.mode;preview();}});
for(const id of ['strength','threshold'])$(id).oninput=()=>{
  if(!current())return;
  current()[id]=num(id);clearTimeout(pending);pending=setTimeout(preview,60);
};
$('apply').onclick=()=>{
  const {strength,mode,threshold}=current();
  for(const doc of documents)Object.assign(doc,{strength,mode,threshold});
  preview();say('Đã áp dụng cho '+documents.length+' ảnh.');
};
$('layout').onchange=()=>{
  if(perPage()===2&&val('dimensions')==='page')$('dimensions').value='fit';
  sync();
};
$('dimensions').onchange=()=>{if(val('dimensions')==='page')$('layout').value='one';sync();};
for(const id of ['mmW','mmH'])$(id).oninput=preview;
$('export').onclick=()=>outPages('Tai-lieu',val('format'),Math.ceil(documents.length/perPage()),Math.floor(selected/perPage()),pageAt);
sync();
