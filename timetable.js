'use strict';
const days=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật'];
function weekday(v){
  const k=plain(v);
  if(['cn','chunhat','sunday','8'].includes(k))return 6;
  const n=k.match(/^(?:thu|t)?([2-7])$/);
  if(n)return +n[1]-2;
  return ['hai','ba','tu','nam','sau','bay'].indexOf(k.replace(/^thu/,''));
}
function sessionOf(v){
  const k=plain(v);
  if(/^(buoi)?(sang|am|morning|s)$/.test(k)||/^s\d+$/.test(k)||k.includes('sang'))return 'Sáng';
  if(/^(buoi)?(chieu|pm|afternoon|c)$/.test(k)||/^c\d+$/.test(k)||k.includes('chieu'))return 'Chiều';
  return '';
}
function lessonPeriod(v){
  const match=plain(v).match(/^(?:buoi)?(?:sang|chieu|s|c)?(?:tiet|t)?0?([1-9]|1[0-2])(?:sang|chieu)?$/);
  return match?Number(match[1]):0;
}
const slotKey=(day,session,period)=>[day,session,period].join('|');
function readSchool(rows){
  let header=-1,fields,kind;
  for(let i=0;i<Math.min(rows.length,40);i++){
    const labels=rows[i].map(plain);
    const find=(...terms)=>labels.findIndex(k=>terms.includes(k));
    fields={
      day:find('thu','ngay','day','thungay'),session:find('buoi','buoihoc','session','ca'),
      period:find('tiet','tiethoc','tietso','period'),subject:find('mon','monhoc','subject','tenmon','tenmonhoc','noidung'),
      name:find('hoten','hovaten','ten','tenhocsinh','hotenhocsinh','hovatenhocsinh','name','hocsinh'),
      points:find('diem','tongdiem','diemthidua','points'),birth:find('ngaysinh','sinhnhat','birthday'),comment:find('nhanxet','ghichu','comment')
    };
    if(fields.name>=0)kind='roster';
    else if(fields.day>=0&&fields.subject>=0&&fields.period>=0)kind='list';
    else if(labels.filter(k=>/^(thu|t|cn|chunhat)/.test(k)&&weekday(k)>=0).length>=2)kind='wide';
    else if(fields.day>=0&&labels.filter(k=>lessonPeriod(k)).length>=2)kind='across';
    else if(fields.period>=0&&labels.filter(k=>weekday(k)>=0).length>=2)kind='wide';
    if(kind){header=i;break;}
  }
  if(header<0)throw Error('Không thấy tiêu đề. Hãy dùng cột Họ tên hoặc tải CSV lịch học mẫu.');
  const body=rows.slice(header+1),f=fields;
  if(kind==='roster'){
    const names=body.filter(r=>r[f.name]).map(r=>[r[f.name],r[f.points]||'',r[f.birth]||'',r[f.comment]||''].map(v=>v.replace(/[\r\n|]+/g,' ')).join(' | ').replace(/( \| )+$/,''));
    if(!names.length)throw Error('Chưa có học sinh trong bảng.');
    return {names};
  }
  const columns=rows[header];
  const lessons=new Map();
  let day=-1,session='Sáng',lastPeriod=0,skipped=0,conflicts=0;
  function add(d,s,p,v){
    if(!v||v==='-')return;
    if(d<0||!p){skipped++;return;}
    const key=slotKey(d,s,p);
    if(lessons.has(key)&&lessons.get(key)!==v){conflicts++;return;}
    lessons.set(key,v);
  }
  for(const row of body){
    const nextDay=weekday(row[f.day]);
    if(nextDay>=0&&nextDay!==day){day=nextDay;session='Sáng';lastPeriod=0;}
    const first=row.find(Boolean);
    const label=row[f.period]||first;
    const explicit=sessionOf(row[f.session])||sessionOf(label)||sessionOf(first);
    if(explicit)session=explicit;
    if(kind==='across'){
      let shift=session;
      columns.forEach((v,i)=>{
        const p=lessonPeriod(v);
        if(!p)return;
        shift=sessionOf(v)||sessionOf(rows[header-1]?.[i])||shift;
        add(day,shift,p,row[i]);
      });
      continue;
    }
    let period=lessonPeriod(label);
    if(kind==='wide'&&!period&&f.period<0){
      period=row.map((v,i)=>weekday(columns[i])<0?lessonPeriod(v):0).find(Boolean)||0;
    }
    if(!explicit&&lastPeriod>period&&period===1)session='Chiều';
    if(period)lastPeriod=period;
    if(kind==='wide')columns.forEach((v,i)=>{
      const d=weekday(v);
      if(d>=0)add(d,session,period,row[i]);
    });
    else add(day,session,period,row[f.subject]);
  }
  if(!lessons.size)throw Error('Chưa đọc được tiết học. Hãy kiểm tra tên thứ, tiết và buổi.');
  return {lessons,skipped,conflicts};
}
