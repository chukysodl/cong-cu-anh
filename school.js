'use strict';
let design=eduTemplates[0],page=0,chosen=null,hits=[],lessons=new Map();
const colors=new Map(),view=$('sheetView');
const subjects=['Toán','Tiếng Việt','Tiếng Anh','Khoa học','Mỹ thuật','Âm nhạc','Tin học','Thể dục','Đạo đức'];
const demoTime=[['Buổi','Tiết',...days.slice(0,5)],...Array.from({length:7},(_,i)=>[i<4?'Sáng':'Chiều',i%4+1,
  ...Array.from({length:5},(_,j)=>subjects[(i+j*2+(i>3?1:0))%subjects.length])])];
const demoClass=[['Họ tên','Điểm','Ngày sinh'],...Array.from({length:30},(_,i)=>[
  ['Trần Minh','Lê Ngọc','Đỗ Bảo','Hoàng Nhật','Phạm Gia'][Math.floor(i/6)]+' '+['Anh','Bình','Châu','Hà','Linh','Nam'][i%6],70+i*7%31,(1+i%27)+'/10'])];
const wishes={'Phiếu khen':'Đã tích cực giúp đỡ bạn trong học tập','Sinh nhật':'Chúc em luôn vui vẻ và tự tin!'};
$('day').replaceChildren(...days.map((s,i)=>new Option(s,i)));
$('sampleTime').onclick=()=>csvFile('Lich-hoc',demoTime);
$('sampleClass').onclick=()=>csvFile('Lop-hoc',demoClass);
function roster(){
  return val('roster').split('\n').map(s=>s.trim()).filter(Boolean).map(line=>{
    const [name,score,birth,comment]=line.split('|').map(s=>s.trim());
    return {name:name==='-'?'':name,points:Number(score?.replace(',','.'))||0,birth,comment,line};
  });
}
function setupColors(){
  $('colors').replaceChildren();
  for(const subject of new Set(lessons.values())){
    if(!colors.has(subject))colors.set(subject,swatches[colors.size%swatches.length]);
    const l=document.createElement('label'),input=document.createElement('input');
    input.type='color';input.value=colors.get(subject);
    input.oninput=()=>{colors.set(subject,input.value);refresh();};
    l.append(input,subject);$('colors').append(l);
  }
}
function canSelect(d){
  return ['Phiếu khen','Sinh nhật','Nhãn & tên'].includes(d.group);
}
function updateRecipients(){
  const select=$('recipient');
  select.replaceChildren(new Option('Tất cả học sinh','-1'));
  roster().filter(p=>p.name).forEach((p,i)=>select.add(new Option((i+1)+' · '+p.name,i)));
}
function model(d){
  const pupils=roster(),all=pupils.filter(r=>r.name);
  const person=canSelect(d)?all[num('recipient')]:null,valid=person?[person]:all;
  const cols=positive('cols',1,6),rows=positive('rows',1,9),seats=num('seats');
  const periods=[],sets={'Sáng':0,'Chiều':0};
  let weekdays=5;
  for(const key of lessons.keys()){
    const [day,s,p]=key.split('|');
    weekdays=Math.max(weekdays,+day+1);sets[s]=Math.max(sets[s],+p);
  }
  for(const s of ['Sáng','Chiều'])for(let i=1;i<=sets[s];i++)periods.push([s,i]);
  let capacity=d.nx*d.ny,total=valid.length;
  if(d.group==='Sơ đồ lớp'){
    capacity=seats*(d.id==='horseshoe'?2*rows+cols:cols*rows);total=pupils.length;
  }else if(d.group==='Thời khóa biểu'){total=lessons.size?1:0;}
  else if(d.group==='Trực nhật')capacity=60;
  else if(d.group==='Thi đua')capacity=d.id==='points'?25:12;
  return {school:val('schoolName'),grade:val('grade'),year:val('year'),teacher:val('teacher'),week:positive('week',1,53),
    colors,lessons,periods,days:weekdays,cols,rows,seats,pupils,valid,capacity,chosen,
    subject:val('subject'),wish:wishes[d.group],count:Math.ceil(total/capacity)};
}
function refresh(){
  const m=model(design);
  hits=[];page=clamp(page,0,Math.max(0,m.count-1));
  showPage(view,paintSchool(design,m,page,1350,hits));
  view.classList.toggle('selectable',!!hits.length);
  $('title').textContent=design.group+' · '+design.name;
  $('size').textContent='A4 '+(design.wide?'ngang':'dọc')+' · 300 dpi';
  pager(page,m.count);
  $('export').disabled=!m.count;
  $('hint').textContent=!m.count?'Nhập dữ liệu trước khi xuất.':design.group==='Thời khóa biểu'?
    lessons.size+' tiết • Chạm vào ô để sửa lịch.':design.group==='Sơ đồ lớp'?
    (chosen===null?m.valid.length+' học sinh • '+m.capacity+' chỗ / trang. Chạm hai ghế để đổi chỗ.':'Đã chọn ghế '+(chosen+1)+'. Chạm ghế tiếp theo để đổi chỗ.') :
    m.valid.length+' học sinh • PDF gồm tất cả các trang. PNG và JPG tải trang đang xem.';
}
function choose(d){
  design=d;chosen=null;page=0;
  const group=d.group;
  $('time').hidden=group!=='Thời khóa biểu';$('students').hidden=!$('time').hidden;
  $('recipientBox').hidden=!canSelect(d);
  if(canSelect(d))updateRecipients();
  $('seating').hidden=group!=='Sơ đồ lớp';$('weekBox').hidden=group!=='Trực nhật';
  $('messageBox').hidden=!wishes.hasOwnProperty(group);$('wish').value=wishes[group]||'';
  $('subjectBox').hidden=!['notebook','book'].includes(d.id);
  for(const b of $('groups').children)b.setAttribute('aria-pressed',b.textContent===group);
  for(const b of $('samples').children)b.setAttribute('aria-pressed',b.dataset.id===d.id);
  const box=$('samples'),btn=box.querySelector('[aria-pressed=true]');
  if(btn)box.scrollLeft=btn.offsetLeft-box.offsetLeft-8;
  refresh();
}
function loadData(rows){
  const data=readSchool(rows);
  if(data.names){
    $('roster').value=data.names.join('\n');
    $('source').textContent='Đã đọc '+data.names.length+' học sinh. Bạn có thể sửa danh sách bên dưới.';
    choose(design.group==='Thời khóa biểu'?eduTemplates[3]:design);
  }else{
    lessons=data.lessons;
    $('source').textContent='Đã đọc '+lessons.size+' tiết.'+(data.skipped?' Bỏ qua '+data.skipped+' ô chưa rõ thứ hoặc tiết.':'')+
      (data.conflicts?' Có '+data.conflicts+' tiết trùng, giữ môn đầu tiên.':'');
    setupColors();choose(design.group==='Thời khóa biểu'?design:eduTemplates[0]);updateLesson();
  }
}
const importSchool=readTable('file','sheet',loadData);
dropFiles(view.parentElement,files=>importSchool(files[0]));
function demo(){
  $('sheetBox').hidden=true;
  const d=design;
  loadData(demoClass.map(r=>r.map(String)));loadData(demoTime.map(r=>r.map(String)));
  $('source').textContent='Dữ liệu mẫu • Tải CSV để xem cách sắp xếp cột, hoặc nhập XLSX của lớp.';
  choose(d);
}
function key(){return slotKey(num('day'),val('session'),positive('period',1,12));}
function updateLesson(){$('lesson').value=lessons.get(key())||'';}
for(const id of ['day','session','period'])$(id).oninput=updateLesson;
$('editSlot').onclick=()=>{
  if(val('lesson').trim())lessons.set(key(),val('lesson').trim());
  else lessons.delete(key());
  setupColors();refresh();
};
$('prev').onclick=()=>{page--;refresh();};$('next').onclick=()=>{page++;refresh();};
for(const id of ['schoolName','grade','year','teacher','cols','rows','seats','roster','week','subject','wish']){
  $(id).oninput=()=>{
    if(id==='wish')wishes[design.group]=val('wish');
    if(id==='roster')updateRecipients();
    chosen=null;refresh();
  };
}
$('recipient').onchange=()=>{page=0;refresh();};
function setStudents(list){
  $('roster').value=list.map(p=>p.line).join('\n');chosen=null;refresh();
}
$('mix').onclick=()=>{
  const list=roster();
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];
  }
  setStudents(list);
};
$('sort').onclick=()=>setStudents(roster().sort((a,b)=>a.name.split(' ').pop().localeCompare(b.name.split(' ').pop(),'vi')));
view.onclick=e=>{
  const [x,y]=point(e,view).map(v=>v*1000/view.width);
  const hit=hits.find(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h);
  if(!hit)return;
  if(hit.idx!==undefined){
    if(chosen===null){chosen=hit.idx;refresh();return;}
    const list=roster();
    while(list.length<=Math.max(chosen,hit.idx))list.push({line:'-'});
    [list[chosen],list[hit.idx]]=[list[hit.idx],list[chosen]];
    setStudents(list);
  }else{
    $('day').value=hit.day;$('session').value=hit.s;$('period').value=hit.p;
    updateLesson();$('lesson').focus();$('lesson').select();
  }
};
$('export').onclick=()=>{
  const m=model(design);
  outPages(design.name,val('format'),m.count,page,i=>paintSchool(design,m,i,design.wide?3508:2480),design.wide);
};
$('demo').onclick=demo;
for(const group of new Set(eduTemplates.map(d=>d.group))){
  $('groups').append(button(group,()=>choose(eduTemplates.find(d=>d.group===group))));
}
$('templateCount').textContent=eduTemplates.length+' mẫu';
demo();updateRecipients();
for(const d of eduTemplates){
  const b=button(d.name,()=>choose(d));b.dataset.id=d.id;
  b.prepend(paintSchool(d,model(d),0,226));$('samples').append(b);
}
choose(design);
