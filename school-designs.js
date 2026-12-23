'use strict';
// Print coordinates in thousandths of the sheet width. All frames are drawn
// directly at the target resolution, including gallery and print previews.
const eduTemplates=[
  ['Thời khóa biểu','Tuần sắc màu','week',1],
  ['Thời khóa biểu','Nhật ký tuần','agenda',1],
  ['Thời khóa biểu','Từng ngày','daily',0],
  ['Sơ đồ lớp','Bàn thẳng','desks',1],
  ['Sơ đồ lớp','Cụm học tập','groups',1],
  ['Sơ đồ lớp','Chữ U','horseshoe',1],
  ['Nhãn & tên','Nhãn vở','notebook',0,2,5],
  ['Nhãn & tên','Nhãn sách','book',0,3,4],
  ['Nhãn & tên','Bảng tên bàn','name',0,1,4],
  ['Nhãn & tên','Thẻ đeo','tag',0,2,3],
  ['Trực nhật','Lịch trực','duty',1],
  ['Trực nhật','Phân công nhóm','team',0],
  ['Thi đua','Sổ điểm','points',0],
  ['Thi đua','Đường đua','bars',1],
  ['Phiếu khen','Vinh danh','prize',0,1,2],
  ['Phiếu khen','Ngôi sao','star',0,2,3],
  ['Sinh nhật','Bánh kem','cake',0,2,2],
  ['Sinh nhật','Bóng bay','balloons',1,2,1]
].map(([group,name,id,wide,nx=1,ny=1])=>({group,name,id,wide:!!wide,nx,ny}));
const schoolInk='#172d53',sea='#076964',purple='#5343a5',red='#b83643',gold='#f5ba48';
const swatches=['#ffe1a8','#bddffa','#ccecdf','#ecdafd','#ffd3da','#cce9f6','#e3eda7','#ffdbbf','#d4dfff'];
function paintSchool(d,m,page,width,hits=[]){
  const c=pageSurface(d.wide,width),g=c.getContext('2d'),h=d.wide?707:1414;
  g.scale(width/1000,width/1000);
  const box=(x,y,w,H,color,r=0)=>rect(g,color,x,y,w,H,Math.min(r,H/2,w/2));
  const text=(v,x,y,w,sz,color=schoolInk,b=true,align='center',font)=>fitted(g,v,x,y,w,sz,color,b,align,font);
  const dot=(x,y,r,color)=>oval(g,color,x,y,r);
  const line=(x,y,w,H,color)=>{g.strokeStyle=color;g.lineWidth=1.6;g.strokeRect(x,y,w,H);};
  const title=(label,color)=>{
    box(0,0,1000,112,color);dot(916,2,91,'#ffffff13');dot(885,40,29,'#ffffff13');
    text(m.school,41,30,590,17,'white',false,'left');
    text(label,40,75,670,38,'white',true,'left');
    text('LỚP '+m.grade,951,42,224,31,'white',true,'right');
    text(m.year,951,80,224,17,'white',false,'right');
    text(m.teacher,40,h-22,445,15,schoolInk,false,'left');
    text('Trang '+(page+1),960,h-22,210,14,schoolInk,false,'right');
  };
  const {id,group}=d;
  if(group==='Thời khóa biểu'){
    title('THỜI KHÓA BIỂU',id==='week'?sea:id==='daily'?purple:schoolInk);
    const n=m.days,periods=m.periods;
    const cell=(day,s,p,x,y,w,H,showNumber=false)=>{
      const v=m.lessons.get(slotKey(day,s,p))||'';
      box(x,y,w,H,v?m.colors.get(v):'#f1f5f9',6);
      const offset=showNumber?Math.min(24,w*.22):0;
      if(showNumber)text(p,x+offset/2,y+H/2,offset-2,Math.min(H*.56,14));
      text(v,x+(w+offset)/2,y+H/2,w-offset-6,Math.min(H*.48,18),v?ink(m.colors.get(v).slice(1)):schoolInk);
      hits.push({x,y,w,h:H,day,s,p});
    };
    if(id==='week'){
      const w=815/n,R=478/periods.length;
      box(30,135,115,43,sea,6);text('Buổi  /  Tiết',87,157,103,15,'white');
      for(let k=0;k<n;k++){box(150+k*w,135,w-4,43,sea,6);text(days[k],148+(k+.5)*w,157,w-8,18,'white');}
      periods.forEach(([s,p],j)=>{
        const y=183+j*R;
        if(!j||periods[j-1][0]!==s){
          const H=R*periods.filter(a=>a[0]===s).length-3;
          box(30,y,73,H,s==='Sáng'?'#fff0ce':'#e3dff7',5);
          text(s,66,y+H/2,64,17);
        }
        box(107,y,38,R-3,'#e6eff7',5);text(p,126,y+(R-3)/2,30,Math.min(17,R*.64));
        for(let k=0;k<n;k++)cell(k,s,p,150+k*w,y,w-4,R-3);
      });
    }else if(id==='agenda'){
      const H=525/n,w=828/periods.length;
      periods.forEach(([s,p],i)=>{
        box(138+i*w,131,w-4,51,s==='Sáng'?'#ffe9bc':'#e5e0fb',5);
        text(s+' '+p,136+(i+.5)*w,156,w-7,16);
      });
      for(let k=0;k<n;k++){
        const y=188+H*k*.89;
        box(32,y,100,H*.89-4,schoolInk,5);text(days[k],82,y+(H*.89-4)/2,90,16,'white');
        periods.forEach(([s,p],i)=>cell(k,s,p,138+i*w,y,w-4,H*.89-4));
      }
    }else{
      const ny=Math.ceil(n/2),r=1210/ny;
      for(let k=0;k<n;k++){
        const x=36+(k%2)*470,y=145+Math.floor(k/2)*r;
        box(x,y,452,r-15,'#f1effa',17);
        text(days[k].toUpperCase(),x+226,y+36,410,26,purple);
        for(const [i,s] of ['Sáng','Chiều'].entries()){
          const X=x+12+i*217;
          text(s,X+105,y+77,180,18);
          const ps=periods.filter(a=>a[0]===s),H=(r-127)/Math.max(1,ps.length);
          ps.forEach(([,p],j)=>cell(k,s,p,X,y+100+j*H,210,H-3,true));
        }
      }
    }
  }else if(group==='Sơ đồ lớp'){
    title('SƠ ĐỒ LỚP HỌC',id==='groups'?purple:sea);
    box(254,124,492,42,'#185a50',7);text('BẢNG LỚP',500,145,400,19,'white');
    box(38,126,175,39,'#ffe7c7',6);text('Bàn giáo viên',125,145,163,15);
    const {cols,rows,seats}=m;
    const spots=[];
    if(id==='horseshoe'){
      for(let r=0;r<rows;r++)spots.push([0,r]);
      for(let j=1;j<=cols;j++)spots.push([j,rows]);
      for(let r=rows-1;r>=0;r--)spots.push([cols+1,r]);
      text('KHU VỰC HOẠT ĐỘNG',500,379,Math.min(360,880*cols/(cols+2)),19,'#667399');
    }else{
      for(let r=0;r<rows;r++)for(let j=0;j<cols;j++)spots.push([j,r]);
    }
    const W=946/(id==='horseshoe'?cols+2:cols),H=476/(id==='horseshoe'?rows+1:rows);
    spots.forEach(([j,r],i)=>{
      const X=27+j*W,Y=181+r*H,cluster=id==='groups';
      const back=cluster&&r%2===0;
      const w=W*.94,bh=H*(cluster ? .65 : .72);
      const x=X+W*.03,y=Y+(cluster?(back ? .33 : .02):.05)*H;
      const base=cluster?swatches[(j+Math.floor(r/2)*cols)%swatches.length]:'#dceced';
      box(x,y,w,bh,base,7);
      for(let a=0;a<seats;a++){
        const idx=page*m.capacity+i*seats+a,sw=w/seats,sx=x+a*sw;
        const name=m.pupils[idx]?.name;
        box(sx+sw*.24,back?y-H*.2:y+bh+H*.03,sw*.52,H*.15,'#809aae',5);
        box(sx+2,y+2,sw-4,bh-4,m.chosen===idx?'#ffcf73':'#ffffffaa',5);
        text(name||'·',sx+sw/2,y+bh/2,sw-8,Math.min(17,bh*.55),schoolInk,!!name);
        hits.push({x:sx,y,w:sw,h:bh,idx});
      }
    });
  }else if(group==='Trực nhật'){
    title('TRỰC NHẬT   /   TUẦN '+m.week,id==='team'?purple:sea);
    const names=m.valid,offset=(m.week-1)%5;
    for(let j=0;j<5;j++){
      const members=names.filter((_,i)=>(i+offset)%5===j).slice(page*12,page*12+12);
      if(id==='duty'){
        const x=30+j*189;box(x,145,179,500,'#f3f6fa',12);
        box(x,145,179,57,swatches[j],12);text(days[j],x+90,173,162,22);
        members.forEach((r,i)=>text(r.name,x+90,234+i*35,163,17));
      }else{
        const y=148+244*j;box(40,y,920,226,'#f6f6fa',18);
        box(40,y,185,226,swatches[j],18);text(days[j],132,y+90,166,27);
        text('Tổ '+((j+5-offset)%5+1),132,y+138,150,18);
        ['Quét lớp','Lau bảng','Chăm cây'].forEach((s,k)=>text(s,350+k*237,y+38,220,20,purple));
        members.forEach((r,i)=>text(r.name,350+i%3*237,y+82+Math.floor(i/3)*37,216,18));
      }
    }
  }else if(group==='Thi đua'){
    const bar=id==='bars',n=bar?12:25;
    title('BẢNG THI ĐUA',bar?'#2850a0':sea);
    const ranked=m.valid.slice().sort((a,b)=>b.points-a.points);
    const max=Math.max(1,...ranked.map(r=>r.points));
    ['Hạng','Họ và tên',bar?'Thành tích':'Nhận xét','Điểm'].forEach((s,j)=>text(s,[80,315,683,896][j],151,94,19));
    ranked.slice(page*n,page*n+n).forEach((r,i)=>{
      const y=177+i*(bar?40:47),rank=page*n+i+1;
      box(37,y,925,bar?37:44,i%2?'#f5f8fc':'#e9eff9',5);
      if(rank<=3)dot(80,y+19,16,[gold,'#c6d5e9','#f8bd90'][rank-1]);
      text(rank,80,y+19,56,18);text(r.name,139,y+19,353,20,schoolInk,true,'left');
      if(bar&&r.points>0)box(528,y+10,292*r.points/max,18,rank<=3?gold:'#629ebc',6);
      if(!bar)text(r.comment,683,y+19,302,17,schoolInk,false);
      text(r.points,896,y+19,95,20,sea);
    });
  }else{
    const w=940/d.nx-12,H=(h-60)/d.ny-12;
    m.valid.slice(page*m.capacity,(page+1)*m.capacity).forEach((p,i)=>{
      g.save();g.translate(36+i%d.nx*(w+12),36+Math.floor(i/d.nx)*(H+12));
      box(0,0,w,H,'#fff');line(0,0,w,H,'#b6c2d0');
      const mid=w/2,fill=swatches[(page*m.capacity+i)%swatches.length];
      const T=(v,f,sz,col=schoolInk,b=true,font)=>text(v,mid,f*H,w*.88,sz,col,b,'center',font);
      if(id==='notebook'){
        box(7,7,w-14,56,sea,8);T(m.school,.135,20,'white');
        text(m.subject,mid,97,w*.88,28,sea);
        ['Họ tên     '+p.name,'Lớp          '+m.grade,'Năm học   '+m.year].forEach((v,j)=>{
          text(v,24,145+j*41,w-48,19,schoolInk,j===0,'left');box(22,161+j*41,w-44,1,'#bcd1d9');
        });
      }else if(id==='book'){
        box(9,9,w-18,H-18,fill,12);box(mid-42,37,40,53,sea,4);box(mid+2,37,40,53,sea,4);
        T('TỦ SÁCH CỦA',.4,17,sea);T(p.name,.54,23);T(m.subject,.71,20,sea);T('Lớp '+m.grade,.86,18);
      }else if(id==='name'){
        box(9,9,w-18,70,schoolInk,6);T(m.school,.13,30,'white');T(p.name,.53,76,schoolInk,true,'Georgia');T('LỚP '+m.grade,.85,30,sea);
      }else if(id==='tag'){
        box(6,6,w-12,98,purple);T(m.school,.12,22,'white');dot(mid,186,61,fill);
        text(p.name.split(' ').pop()[0],mid,186,100,51,purple);
        T(p.name,.68,38);T('Lớp '+m.grade+'   •   '+m.year,.85,21,purple);
      }else if(id==='prize'){
        box(10,10,w-20,H-20,'#fff9e9');line(23,23,w-46,H-46,'#ab7d28');line(31,31,w-62,H-62,'#ab7d28');
        T(m.school,.13,23);T('PHIẾU KHEN',.29,65,red,true,'Georgia');
        T('Tặng học sinh lớp '+m.grade,.43,25);T(p.name,.56,49,sea,true,'Georgia');
        T(m.wish,.71,25);T(m.teacher,.85,23,schoolInk,false);
      }else if(id==='star'){
        box(9,9,w-18,H-18,schoolInk,16);T('★',.21,104,gold);T('NGÔI SAO LỚP '+m.grade,.42,23,fill);
        T(p.name,.56,34,'white');T(m.wish,.72,18,'white');T(m.teacher,.87,18,gold);
      }else{
        box(8,8,w-16,H-16,id==='cake'?'#fff1da':'#f4ecff',16);
        if(id==='cake'){
          [mid-46,mid,mid+46].forEach(x=>{box(x-5,120,10,68,purple);oval(g,gold,x,99,10,16);});
          box(mid-96,175,192,102,'#ee8b74',12);box(mid-99,169,198,33,'white',10);
          box(mid-118,276,236,12,sea,6);
        }else for(let j=0;j<3;j++){
          const x=mid+(j-1)*100,y=112+(j%2?0:44);
          g.strokeStyle=purple;g.beginPath();g.moveTo(x,y);g.lineTo(mid,292);g.stroke();
          oval(g,[gold,'#da689e','#68b7ab'][j],x,y,54,74);
        }
        T('Mừng sinh nhật',.53,38,purple,true,'Georgia');T(p.name,.65,39,red);T(p.birth||m.grade,.75,25);
        T(m.wish,.86,20);T(m.teacher,.935,17,purple,false);
      }
      g.restore();
    });
  }
  return c;
}
