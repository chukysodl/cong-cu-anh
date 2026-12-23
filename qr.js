'use strict';
const fields=['type','code','content','ssid','security','password','hiddenNet','person','org','role','phone','email','title','note'];
const blank=()=>Object.fromEntries(fields.map(k=>[k,k==='type'?'text':k==='security'?'WPA':k==='hiddenNet'?false:'']));
const sample=[['Loại','Mã','Tiêu đề','Nội dung','Chú thích'],...Array.from({length:12},(_,i)=>{
  const code='TB-'+String(i+1).padStart(3,'0');
  return ['Văn bản',code,['Máy chiếu','Máy tính','Loa lớp học','Hồ sơ lớp'][i%4],'Ban Mai • '+code,'Phòng '+(201+i)];
})];
let records=[],index=0,logo='',revision=0,checking=false,paper=false,debounce;
const active=()=>records[index];
const codeName=(r,i)=>r.code||r.title||r.person||'QR-'+String(i+1).padStart(3,'0');
function recordsFrom(table){
  const headers=table[0].map(plain);
  const types={text:'text',vanban:'text',taisan:'text',thietbi:'text',hoso:'text',url:'url',link:'url',duongdan:'url',
    wifi:'wifi',card:'card',vcard:'card',danhthiep:'card',lienhe:'card',phone:'phone',tel:'phone',dienthoai:'phone',sdt:'phone',email:'mail',mail:'mail'};
  const result=table.slice(1).map(row=>{
    const get=(...names)=>row[headers.findIndex(k=>names.includes(k))]||'';
    const code=get('ma','mataisan','mathietbi','mahoso','id','code');
    const raw=get('loai','loaima','type');
    const link=get('url','duongdan','link'),ssid=get('ssid','tenmang'),person=get('hoten','hovaten','name');
    const phone=get('sdt','sodienthoai','dienthoai','tel','phone'),email=get('email','mail');
    const content=get('noidung','vanban','content','text','qr','data')||link||code;
    const type=raw?types[plain(raw)]:(ssid?'wifi':link?'url':person?'card':content?'text':phone?'phone':email?'mail':'text');
    const auth=plain(get('baomat','security'));
    return {...blank(),type:type||'text',unknown:!type,code,content,ssid,password:get('matkhau','password'),
      security:['nopass','mo','mangmo'].includes(auth)?'nopass':auth==='wep'?'WEP':'WPA',
      hiddenNet:['1','true','co','yes'].includes(plain(get('mangan','hidden'))),
      person,org:get('donvi','congty','org'),role:get('chucvu','role'),phone:phone||(type==='phone'?content:''),
      email:email||(type==='mail'?content:''),title:get('tieude','tentaisan','tenthietbi','title','ten'),note:get('chuthich','ghichu','note','vitri')};
  });
  if(!result.length)throw Error('Bảng chưa có dòng dữ liệu. Tải CSV mẫu để xem các cột.');
  return result;
}
function load(rows){
  records=recordsFrom(rows);index=0;paper=false;$('onlyBad').checked=false;sync();validateAll(0);
}
const importQR=readTable('file','sheet',load,false);
dropFiles($('labelView').parentElement,files=>importQR(files[0]));
$('demo').onclick=()=>{$('sheetBox').hidden=true;load(sample);};
$('sample').onclick=()=>csvFile('Danh-sach-QR',sample);
$('add').onclick=()=>{
  records.push(blank());index=records.length-1;paper=false;$('onlyBad').checked=false;sync();validateAll();
};
$('remove').onclick=()=>{
  records.splice(index,1);if(!records.length)records=[blank()];
  index=Math.min(index,records.length-1);sync();validateAll();
};
$('reset').onclick=()=>{
  if(!confirm('Bắt đầu danh sách mới và bỏ các mã đang mở?'))return;
  records=[blank()];index=0;paper=false;$('onlyBad').checked=false;$('sheetBox').hidden=true;sync();validateAll();
};
function visibleFields(){
  const type=active().type;
  $('contentBox').hidden=!['url','text'].includes(type);
  $('dataLabel').textContent=type==='url'?'Đường dẫn đầy đủ':'Văn bản';
  $('wifi').hidden=type!=='wifi';$('passwordBox').hidden=active().security==='nopass';
  $('cardFields').hidden=type!=='card';
  $('phoneBox').hidden=!['phone','card'].includes(type);
  $('emailBox').hidden=!['mail','card'].includes(type);
}
function sync(){
  for(const key of fields){
    if(key==='hiddenNet')$(key).checked=active()[key];
    else $(key).value=active()[key];
  }
  visibleFields();
}
for(const key of fields)$(key).oninput=()=>{
  if(key==='type'&&active().initial){
    records[index]=blank();
    records[index].type=val('type');sync();
  }
  active().initial=false;
  active()[key]=key==='hiddenNet'?$(key).checked:val(key);
  if(key==='type')active().unknown=false;
  visibleFields();validateAll(260,active());
};
for(const key of ['color','logoSize','layout'])$(key).oninput=()=>validateAll();
inputFiles('logo',([file])=>job('Mở logo',async tick=>{
  const src=await decode(file,420),c=surface(src.width,src.height);
  c.getContext('2d').drawImage(src,0,0);src.close?.();tick();
  logo=c.toDataURL('image/png');$('clearLogo').disabled=false;validateAll(0);
}));
$('clearLogo').onclick=()=>{logo='';$('clearLogo').disabled=true;validateAll(0);};
function list(){
  const panel=$('list'),scroll=panel.scrollTop;
  panel.replaceChildren();
  records.forEach((r,i)=>{
    if($('onlyBad').checked&&!r.error)return;
    const b=button((r.error?'! ':r.checked?'✓ ':'… ')+(i+1)+' · '+codeName(r,i),()=>go(i),index===i);
    if(r.error){b.className='bad';b.title=r.error;}
    panel.append(b);
  });
  if(!panel.childElementCount)panel.textContent='Không có tem lỗi.';
  panel.scrollTop=scroll;
}
$('onlyBad').onchange=list;
function update(){
  const good=records.filter(r=>r.checked).length,bad=records.filter(r=>r.error).length;
  $('proof').textContent=(checking?'Đang đọc lại • ':'Đã đọc đúng ')+good+' / '+records.length+' mã'+(bad?' • '+bad+' lỗi':'');
  $('proof').classList.toggle('bad',bad>0);
  const all=['pdf','zip'].includes(val('format'));
  $('export').disabled=checking||(all?good!==records.length:!active().checked);
  const layout=qrPacking();
  $('hint').textContent=layout.count+' tem / A4 • '+Math.ceil(records.length/layout.count)+' trang. '+
    (bad?'Sửa tem lỗi trước khi xuất cả lô. ':'')+'In 100% và quét thử trên giấy.';
  $('summary').textContent=paper?'Trang A4':'Tem '+(index+1);
  pager(paper?Math.floor(index/layout.count):index,paper?Math.ceil(records.length/layout.count):records.length,paper?'Trang':'Tem');
  $('single').setAttribute('aria-pressed',!paper);$('paperView').setAttribute('aria-pressed',paper);
}
$('format').onchange=update;
function message(s){
  $('problem').textContent=s;$('problem').hidden=!s;$('labelView').hidden=!!s;
}
async function build(r){
  if(r.unknown)throw Error('Loại mã trong bảng chưa được hỗ trợ. Chọn lại loại mã.');
  const label=makeLabel(r,logo),c=await rasterLabel(label);
  readBack(c,label);
  return {label,c};
}
async function sheet(page,verify,tick=()=>{},ticket=revision){
  const layout=qrPacking(),c=pageSurface(),g=c.getContext('2d'),zones=[];
  for(let j=0;j<layout.count;j++){
    const i=page*layout.count+j;
    if(i>=records.length)break;
    if(ticket!==revision)throw Error('Danh sách đã đổi.');
    tick(i+1,records.length);
    const [x,y]=layout.at(j),r=records[i];
    if(!verify&&!r.checked){
      rect(g,'#fff1eb',x,y,layout.w,layout.h);
      fitted(g,'Tem '+(i+1)+' • '+(r.error?'Lỗi':'Đang kiểm tra'),x+layout.w/2,y+layout.h/2,layout.w-20,32,'#903f22');continue;
    }
    const {label,c:im}=await build(r);
    g.drawImage(im,x,y);zones.push({x,y,label,i});
  }
  if(verify){
    // Validate crops from the very same JPEG encoding used by a4Pdf().
    const jpeg=await createImageBitmap(await jpegWithDpi(c,300));
    const proof=pageSurface();proof.getContext('2d',{willReadFrequently:true}).drawImage(jpeg,0,0);jpeg.close();
    for(const {x,y,label,i} of zones){
      try{readBack(proof,label,x,y);}catch{throw Error('Tem '+(i+1)+' bị lỗi khi in PDF. Hãy giảm logo hoặc tăng khổ.');}
    }
    proof.width=0;
  }
  return c;
}
let previewId=0;
async function preview(){
  const ticket=++previewId;
  try{
    const c=paper?await sheet(Math.floor(index/qrPacking().count),false):(await build(active())).c;
    if(ticket===previewId){message('');showPage($('labelView'),c);}
  }catch(e){if(ticket===previewId)message(e.message);}
}
function go(i){
  index=clamp(i,0,records.length-1);sync();list();update();preview();
}
$('prev').onclick=()=>go(index-(paper?qrPacking().count:1));
$('next').onclick=()=>go(paper?(Math.floor(index/qrPacking().count)+1)*qrPacking().count:index+1);
$('single').onclick=()=>{paper=false;go(index);};$('paperView').onclick=()=>{paper=true;go(index);};
function validateAll(delay=170,changed=null){
  const rev=++revision;
  clearTimeout(debounce);previewId++;
  for(const r of records)if(!changed||r===changed){r.checked=false;r.error='';}
  checking=true;update();list();message('Đang kiểm tra mã…');
  debounce=setTimeout(async()=>{
    for(const [i,r] of records.entries()){
      if(rev!==revision)return;
      if(r.checked||r.error)continue;
      try{
        const {c}=await build(r);
        if(rev!==revision)return;
        r.checked=true;
        if(i===index&&!paper){message('');showPage($('labelView'),c);}
      }catch(e){
        if(rev!==revision)return;
        r.error=e.message||'Không tạo được mã.';
        if(i===index&&!paper)message(r.error);
      }
      if(i%5===0){update();await pausePaint();}
    }
    if(rev!==revision)return;
    checking=false;list();update();preview();
  },delay);
}
$('verify').onclick=()=>validateAll(0);
$('export').onclick=()=>job('Kiểm tra và xuất tem',async tick=>{
  const format=val('format');
  if(format==='pdf'){
    const count=Math.ceil(records.length/qrPacking().count);
    return {blob:await a4Pdf(count,i=>sheet(i,true,tick)),name:'Tem-QR-A4.pdf'};
  }
  if(format==='zip'){
    const items=records.map((r,i)=>({r,i,label:codeName(r,i)}));
    const blob=await imageZip(items,'png',async ({r,i})=>{
      tick(i+1,records.length);return png300((await build(r)).c);
    });
    return {blob,name:'Tem-QR.zip'};
  }
  const {label,c}=await build(active());
  return {name:'Tem-QR-'+(index+1)+'.'+format,blob:format==='svg'?label.blob:await png300(c)};
});
load(sample.slice(0,2));active().initial=true;
