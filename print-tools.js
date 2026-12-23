'use strict';
const plain=s=>String(s??'').trim().toLowerCase().replaceAll('đ','d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const positive=(id,lo,hi)=>clamp(Math.round(num(id)),lo,hi);
const pausePaint=()=>new Promise(resolve=>setTimeout(resolve,0));
function csvFile(name,table){
  const csv=table.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  download(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),name+'.csv');
}
function readTable(id,select,apply,trim=true){
  let book,chosen=0;
  async function load(list,i){
    const rows=(await list[i].read()).filter(row=>row.some(s=>s?.trim())).map(row=>Array.from(row,x=>(trim?x?.trim():x)||''));
    if(!rows.length)throw Error('Trang tính trống.');
    apply(rows);
    book=list;chosen=i;
  }
  const el=$(select);
  function open(file){
    job('Đọc bảng dữ liệu',async tick=>{
      const list=await spreadsheets.read(file);
      el.replaceChildren(...list.map((s,i)=>new Option(s.name,i)));
      el.parentElement.hidden=list.length===1;
      book=list;chosen=0;
      tick();
      await load(list,0);
    });
  }
  inputFiles(id,files=>open(files[0]));
  el.onchange=()=>job('Đọc trang tính',async()=>{
    try{await load(book,+el.value);}catch(e){el.value=chosen;throw e;}
  });
  return open;
}
function fitted(g,value,x,y,width,size,color='#192d52',bold=true,align='center',font='Arial'){
  const words=String(value??'').replace(/\s+/g,' ').trim();
  if(!words||width<=0)return;
  const style=(bold?'bold ':'');
  g.font=style+size+'px '+font;
  const scale=Math.min(1,width/Math.max(1,g.measureText(words).width));
  g.font=style+size*scale+'px '+font;
  g.textBaseline='middle';g.textAlign=align;g.fillStyle=color;
  g.fillText(words,x,y+size*scale*.035,width);
}
function pageSurface(horizontal=false,width=horizontal?3508:2480){
  const c=surface(width,Math.round(width*(horizontal?2480/3508:3508/2480)));
  rect(c.getContext('2d'),'white',0,0,c.width,c.height);
  return c;
}
function showPage(target,source){
  target.width=source.width;target.height=source.height;
  target.getContext('2d').drawImage(source,0,0);
}
function outPages(name,type,count,index,render,landscape=false){
  return job('Xuất '+name,async tick=>{
    if(!count)throw Error('Chưa có dữ liệu để xuất.');
    const pdf=type==='pdf';
    async function make(i){
      tick(pdf?i+1:1,pdf?count:1);await pausePaint();return render(i);
    }
    if(pdf)return {name:name+'.pdf',blob:await a4Pdf(count,make,...(landscape?[297,210]:[210,297]))};
    const c=await make(index);
    return {name:name+'-'+(index+1)+'.'+type,blob:type==='png'?await png300(c):await jpegWithDpi(c,300)};
  });
}
function pager(i,total,label='Trang'){
  $('prev').disabled=i<=0;$('next').disabled=i>=total-1;
  $('position').textContent=label+' '+(total?i+1:0)+' / '+total;
}
