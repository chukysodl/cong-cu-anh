'use strict';
const columns={
  ma:['Mã','Mã HS','Mã NV','Mã học sinh','Mã nhân viên','Mã số','Mã số học sinh','Mã số nhân viên','Mã số HS','Mã số NV','MSHS','MSNV','Code','ID','Student ID','Employee ID','Mã đại biểu'],
  ten:['Họ và tên','Họ tên','Tên','Tên học sinh','Tên nhân viên','Họ tên học sinh','Họ tên nhân viên','Full name','Name'],
  lop:['Lớp','Phòng ban','Bộ phận','Class','Group'],
  donvi:['Đơn vị','Trường','Tên trường','Cơ quan','Công ty','Organization','School'],
  chucvu:['Chức vụ','Chức danh','Vai trò','Title','Role'],
  noidung:['Nội dung','Thành tích','Danh hiệu','Khen thưởng','Content'],
  ngay:['Ngày','Ngày cấp','Ngày tháng','Thời gian','Date']
};
const keys=Object.keys(columns);
const codeKey=s=>s.trim().normalize('NFC').toUpperCase();
const norm=s=>s.toLowerCase().normalize('NFD').replace(/đ/g,'d').replace(/[^a-z0-9]/g,'');
const brokenPhotos=new WeakSet();
const portraits=demoPortraits().map(o=>o.src);
const dataHeaders=keys.map(k=>columns[k][0]);
const example=Array.from({length:100},(_,i)=>{
  const name=['Nguyễn Minh','Trần Hoàng','Lê Thanh','Bùi Bảo','Đỗ Khánh','Vũ Hà','Phạm Gia','Đặng Quỳnh','Ngô Thùy','Hoàng Phương'][Math.floor(i/10)]
    +' '+['Anh','Bình','Chi','Dung','Hà','Linh','Nam','Ngọc','Phúc','Trang'][i%10];
  return ['HS'+String(i+1).padStart(3,'0'),name,'5A'+(i%4+1),'TRƯỜNG TIỂU HỌC BAN MAI',
    'Đại diện lớp','Đã có thành tích xuất sắc trong học tập','25/05/2027'];
});
let active=mergeDesigns[0],people=[],rows=[],index=0,sequence=0,sheets=[],lastSheet=0;
let photos=new Map(),demoMode=false;
function showDemo(count){
  sheets=[];$('sheetLabel').hidden=true;
  load([dataHeaders,...example.slice(0,count)],'Dữ liệu minh họa • '+count+' người',true);
}
$('demo').onclick=()=>showDemo(100);
$('csv').onclick=()=>{
  const csv=[dataHeaders,...example].map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
  download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),'Danh-sach-100.csv');
};
function load(table,name,demo=false){
  const nonempty=table.filter(r=>r.some(c=>c?.trim()));
  const header=nonempty.shift()||[];
  demoMode=demo;
  photos=new Map(demo?nonempty.map((r,i)=>[r[0],portraits[i%portraits.length]]):[]);
  rows=nonempty;
  people=rows.map(()=>({}));
  for(const key of keys){
    const options=columns[key].map(norm);
    const select=$('col-'+key);
    select.replaceChildren(new Option('— Bỏ qua —','-1'));
    header.forEach((s,i)=>select.add(new Option(s||'Cột '+(i+1),i)));
    select.value=header.findIndex(s=>s&&options.includes(norm(s)));
    readColumn(key);
  }
  $('source').textContent=name;
  $('search').value='';$('issues').checked=$('skip').checked=false;
  $('mapping').open=val('col-ten')==='-1'||sheets.length>1;
  index=0;refresh();
}
function readColumn(k){
  const col=num('col-'+k);
  people.forEach((r,i)=>r[k]=rows[i][col]?.trim()||'');
}
function fromSheet(list,i,file){
  return job('Đọc bảng',async tick=>{
    if(file)list=await spreadsheets.read(file);
    try{
      const table=await list[i].read();
      tick();
      sheets=list;lastSheet=i;
      $('sheet').replaceChildren(...list.map((s,j)=>new Option(s.name,j)));
      $('sheet').value=i;$('sheetLabel').hidden=list.length<2;
      load(table,list[i].name+' • Đã nhập');
      if(!people.length)say('Trang trống. Hãy chọn trang khác hoặc nhập bảng có tiêu đề và dữ liệu.');
    }catch{
      $('sheet').value=lastSheet;
      throw Error('Không đọc được trang tính. Hãy kiểm tra dung lượng và định dạng tệp.');
    }
  });
}
$('sheet').onchange=()=>fromSheet(sheets,num('sheet'));
function importList([file]){
  return fromSheet(null,0,file);
}
inputFiles('sheetFile',importList);
function addPhotos(files){
  if(!people.length)return say('Hãy nhập danh sách trước.');
  if(demoMode){photos.clear();demoMode=false;}
  const seen=new Set();
  let duplicate=0;
  for(const file of files){
    const code=codeKey(file.name.replace(/\.[^.]*$/,''));
    if(!code)continue;
    if(seen.has(code)){photos.delete(code);duplicate++;continue;}
    seen.add(code);photos.set(code,file);
  }
  $('skip').checked=false;refresh();
  if(!duplicate&&!active.photo)say('Chọn mẫu thẻ học sinh hoặc thẻ đại biểu để hiển thị ảnh.');
  if(duplicate)say('Đã bỏ qua mã có nhiều ảnh cùng tên. Hãy chọn một ảnh cho mỗi mã.');
}
inputFiles('faces',addPhotos);
dropFiles($('preview').parentElement,files=>/\.(csv|xlsx)$/i.test(files[0].name)?importList(files):addPhotos(files));
function labeled(container,text,field,id){
  field.id=id;
  const label=document.createElement('label');
  label.append(text,field);$(container).append(label);
}
for(const k of keys){
  const select=document.createElement('select');
  labeled('columns',columns[k][0],select,'col-'+k);
  select.onchange=()=>{readColumn(k);$('skip').checked=false;refresh();};
  const input=document.createElement('input');
  labeled('fields',columns[k][0],input,'field-'+k);
  input.oninput=()=>{
    people[index][k]=input.value.trim();$('skip').checked=false;refresh(false);
  };
}
function render(canvas,design,r,src,width){
  const doc=copy(design.doc);
  for(const layer of doc.layers){
    if(layer.kind==='text')layer.value=layer.value.replace(/\{\{(\w+)\}\}/g,(_,key)=>Object.hasOwn(columns,key)?r[key]:'');
  }
  if(src)assets.set('person',src);
  try{return renderDesign(canvas,doc,width);}
  finally{assets.delete('person');}
}
let focused;
function chooseTemplate(d){
  active=d;$('skip').checked=false;
  $('designName').textContent=d.doc.name;
  $('size').textContent=d.mm.join(' × ')+' mm';
  [...$('samples').children].forEach((b,i)=>b.setAttribute('aria-pressed',mergeDesigns[i]===d));
  $('texts').replaceChildren();
  d.doc.layers.filter(l=>l.kind==='text').forEach((l,i)=>{
    const box=document.createElement('textarea');
    box.rows=2;box.value=l.value;box.maxLength=500;
    if(!i)focused=box;
    labeled('texts','Dòng '+(i+1),box,'text-'+i);
    box.onfocus=()=>focused=box;
    box.oninput=()=>{l.value=box.value;preview();};
  });
  refresh();
}
for(const k of keys){
  $('tokens').append(button(columns[k][0],()=>{
    focused.setRangeText('{{'+k+'}}',focused.selectionStart,focused.selectionEnd,'end');
    focused.oninput();focused.focus();
  }));
}
$('restore').onclick=()=>{active.doc=copy(active.original);chooseTemplate(active);};
for(const d of mergeDesigns){
  const b=button(d.doc.name,()=>chooseTemplate(d)),c=surface(1,1);
  render(c,d,Object.fromEntries(keys.map((k,i)=>[k,example[0][i]])),portraits[0],300);
  b.prepend(c);$('samples').append(b);
}
function refresh(fields=true){
  const counts=new Map();
  for(const r of people){
    const k=codeKey(r.ma);
    if(k)counts.set(k,(counts.get(k)||0)+1);
  }
  const checks=[
    ['Thiếu tên',r=>!r.ten],
    ['Trùng mã',r=>counts.get(codeKey(r.ma))>1]
  ];
  if(active.photo){
    checks.push(['Thiếu mã',r=>!r.ma],['Thiếu ảnh',r=>!photos.has(codeKey(r.ma))]);
    if(people.some(r=>brokenPhotos.has(photos.get(codeKey(r.ma)))))
      checks.push(['Ảnh lỗi',r=>brokenPhotos.has(photos.get(codeKey(r.ma)))]);
  }
  $('stats').replaceChildren();
  people.forEach(r=>r.errors=[]);
  for(const [msg,test] of checks){
    const errors=people.filter(test);
    errors.forEach(r=>r.errors.push(msg));
    const span=document.createElement('span');
    span.textContent=msg+' '+errors.length;
    if(errors.length)span.className='bad';
    $('stats').append(span);
  }
  const good=people.filter(r=>!r.errors.length).length;
  if(photos.size&&!active.photo&&!demoMode){
    const span=document.createElement('span');
    span.textContent='Ảnh khớp mã '+people.filter(r=>photos.has(codeKey(r.ma))).length+' (mẫu này không dùng ảnh)';
    $('stats').append(span);
  }
  $('count').textContent=people.length+' người';
  $('skipLabel').hidden=good===people.length;
  $('pdf').disabled=$('zip').disabled=!good||(good<people.length&&!$('skip').checked);
  $('total').textContent=good+' / '+people.length+' sẵn sàng';
  const {count}=packing();
  $('packLabel').hidden=count<=1;
  $('packText').textContent='Xếp tối đa '+count+' bản trên mỗi tờ PDF A4';
  $('printHint').textContent=(good<people.length?'Sửa lỗi hoặc chọn bỏ qua các dòng lỗi. ':'')+
    (count>1&&$('pack').checked?'PDF '+Math.ceil(good/count)+' trang A4. In ở tỷ lệ 100% để giữ đúng cỡ. ':'PDF mỗi người một trang đúng khổ mẫu. ')+
    'JPG 300 dpi.';
  list();preview(fields);
}
$('skip').onchange=$('pack').onchange=()=>refresh();
function list(){
  const term=norm(val('search'));
  const panel=$('records'),scroll=panel.scrollTop;
  panel.replaceChildren();
  people.forEach((r,i)=>{
    if($('issues').checked&&!r.errors.length||!norm(r.ma+' '+r.ten).includes(term))return;
    const b=button('',()=>navigate(i),index===i),s=document.createElement('span'),em=document.createElement('em');
    b.dataset.row=i;
    s.textContent=(r.ma||i+1)+' · '+(r.ten||'Chưa có tên');
    em.textContent=r.errors.length?r.errors[0]:'';
    b.title=s.textContent;b.append(s,em);panel.append(b);
  });
  if(!panel.children.length)panel.textContent='Không có dòng phù hợp.';
  panel.scrollTop=scroll;
}
$('search').oninput=$('issues').onchange=list;
function navigate(i){
  index=clamp(i,0,people.length-1);
  list();preview();
  const el=$('records').querySelector('[aria-pressed=true]');
  if(el){
    const row=el.getBoundingClientRect(),box=$('records').getBoundingClientRect();
    if(row.bottom>box.bottom||row.top<box.top)$('records').scrollTop+=row.top-box.top;
  }
  if(matchMedia('(max-width:760px)').matches)$('designName').scrollIntoView({block:'start'});
}
$('prev').onclick=()=>navigate(index-1);$('next').onclick=()=>navigate(index+1);
async function withPortrait(r,fn,exporting=false){
  const asset=active.photo&&photos.get(codeKey(r.ma));
  let src=asset;
  if(asset instanceof File){
    if(brokenPhotos.has(asset)){
      if(exporting)throw Error('Hãy thay ảnh lỗi của mã '+r.ma+'.');
      return fn(null);
    }
    try{src=await decode(asset,1600);}
    catch{
      brokenPhotos.add(asset);
      if(photos.get(codeKey(r.ma))===asset){
        $('skip').checked=false;
        refresh(false);
        say('Không đọc được ảnh của mã '+r.ma+'. Hãy chọn lại ảnh.');
      }
      throw Error('Không đọc được ảnh của mã '+r.ma+'. Hãy chọn lại ảnh.');
    }
  }
  try{return fn(src);}
  finally{src?.close?.();}
}
async function preview(fields=true){
  const ticket=++sequence,r=people[index];
  $('position').textContent=(r?index+1:0)+' / '+people.length;
  $('prev').disabled=index===0;$('next').disabled=index>=people.length-1;
  $('correction').hidden=!r;$('warning').textContent='';
  $('preview').width=1;
  if(!r){$('warning').textContent='Chưa có dữ liệu trên trang này.';return;}
  if(fields)for(const k of keys)$('field-'+k).value=r[k];
  $('personTitle').textContent='Sửa dữ liệu · '+(r.ten||r.ma||'Dòng '+(index+1));
  try{
    await withPortrait(r,src=>{
      if(ticket!==sequence)return;
      const small=render($('preview'),active,r,src,1350);
      $('warning').textContent=[...r.errors,...(small?['Đã thu nhỏ chữ nhiều, hãy kiểm tra khi in.']:[])].join(' • ');
    });
  }catch(e){if(ticket===sequence)$('warning').textContent=e.message;}
}
// Leave 5 mm on each edge and about 2 mm between designs. Keep 300 dpi.
function packing(){
  const {width,height}=active.doc,gap=mmToPx(2,300);
  const cols=Math.floor((mmToPx(200,300)+gap)/(width+gap));
  const rows=Math.floor((mmToPx(287,300)+gap)/(height+gap));
  return {cols,rows,gap,count:cols*rows};
}
async function packedPDF(total,page,layout){
  const {cols,rows,gap,count}=layout;
  const {width,height}=active.doc;
  const sheet=surface(2480,3508),g=sheet.getContext('2d');
  const x0=Math.round((sheet.width-cols*width-(cols-1)*gap)/2);
  const y0=Math.round((sheet.height-rows*height-(rows-1)*gap)/2);
  try{
    return await a4Pdf(Math.ceil(total/count),async i=>{
      rect(g,'white',0,0,sheet.width,sheet.height);
      for(let j=0;j<count&&i*count+j<total;j++){
        const x=x0+(j%cols)*(width+gap),y=y0+Math.floor(j/cols)*(height+gap);
        const design=await page(i*count+j);
        g.drawImage(design,x,y);
        g.strokeStyle='#9babbc';g.lineWidth=1;
        g.strokeRect(x-.5,y-.5,width+1,height+1);
      }
      return sheet;
    });
  }finally{sheet.width=0;}
}
function output(pdf){
  const batch=people.filter(r=>!r.errors.length).map(r=>({...r,label:[r.ma,r.ten].filter(Boolean).join(' - ')}));
  job('Ghép '+active.doc.name.toLowerCase(),async tick=>{
    const canvas=surface(1,1);
    let n=0;
    async function page(r){
      tick(++n,batch.length);
      return withPortrait(r,src=>{
        render(canvas,active,r,src,active.doc.width);
        return canvas;
      },true);
    }
    try{
      let blob;
      const layout=packing(),renderIndex=i=>page(batch[i]);
      if(!pdf)blob=await imageZip(batch,'jpg',async r=>jpegWithDpi(await page(r),300));
      else if(layout.count>1&&$('pack').checked)blob=await packedPDF(batch.length,renderIndex,layout);
      else blob=await a4Pdf(batch.length,renderIndex,...active.mm);
      return {name:active.doc.name+'-'+n+(pdf?'.pdf':'.zip'),blob};
    }finally{canvas.width=0;}
  });
}
$('pdf').onclick=()=>output(true);$('zip').onclick=()=>output(false);
showDemo(4);chooseTemplate(active);
