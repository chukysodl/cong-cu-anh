'use strict';
const layouts = {
  poster: {w:1920, h:1080, color:'#2347b6', kicker:'TRƯỜNG TIỂU HỌC BAN MAI', title:'Ngày hội\nđọc sách', subtitle:'08:00 • Thứ Hai, 21 tháng 4\nSân trường Ban Mai'},
  card: {w:1600, h:1600, color:'#a83754', kicker:'GỬI NGƯỜI GIEO HẠT', title:'Tri ân thầy cô', subtitle:'Chúc thầy cô luôn vui khỏe và hạnh phúc!'},
  paper: {w:2480, h:3508, color:'#146756', kicker:'TRƯỜNG TIỂU HỌC BAN MAI', title:'Phụ lục hình ảnh', subtitle:'Hoạt động ngoại khóa • Lớp 4A'}
};

function surface(w,h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function photo(src, name, caption = '') {
  return {src, name, caption, zoom:100, x:50, y:50};
}

// All crop coordinates use the unscaled output canvas, including pointer hit tests.
function cover(ctx, item, x,y,w,h, radius=0) {
  const {src,zoom} = item;
  const scale = Math.max(w/src.width,h/src.height) * zoom/100;
  const dx = src.width*scale-w, dy = src.height*scale-h;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,radius);
  ctx.clip();
  ctx.drawImage(src,x-dx*item.x/100,y-dy*item.y/100,src.width*scale,src.height*scale);
  ctx.restore();
  return {item,x,y,w,h,dx,dy};
}

function rect(ctx,color,x,y,w,h,r=0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fill();
}

function oval(ctx,color,x,y,rx,ry=rx,angle=0) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI);
  ctx.fill();
}

// Generated entirely offline. The sample scenes contain no photographs.
function landscape(index=0) {
  const c=surface(1000,900), g=c.getContext('2d');
  const [sky,hill,grass,tree,roof]=[
    ['#98d5f8','#64ad99','#2c867a','#105963','#ed6945'],
    ['#ffd5b8','#ea866e','#b34861','#742f57','#b63451'],
    ['#c5d4ff','#919fd9','#485aa9','#27376b','#ff8b58'],
    ['#ffdfa0','#e2a043','#629779','#265352','#d44738']
  ][index%4];
  rect(g,sky,0,0,1000,900);
  oval(g,'#ffec9f',715,213,121);
  for(const [x,y] of [[220,216],[798,341],[400,126]]) {
    rect(g,'#fff9ed',x-106,y,212,32,16);
    oval(g,'#fff9ed',x-18,y,52,43);
    oval(g,'#fff9ed',x+34,y+4,33,27);
  }
  oval(g,hill,220,875,720,455);
  oval(g,grass,920,900,700,432);
  const path=(d,col)=>{g.fillStyle=col;g.fill(new Path2D(d));};
  if(index%2===0){
    rect(g,'#ffefc3',223,479,574,208);
    rect(g,roof,192,446,640,50,10);
    for(let i=0;i<8;i++)rect(g,tree,254+i*67,528,32,72,3);
    rect(g,'#fff9ea',398,415,222,260);
    rect(g,tree,467,552,83,130,[42,42,0,0]);
    path('M362 436L509 318L658 436Z',roof);
    oval(g,tree,509,474,36);
    oval(g,'#fffcf1',509,474,29);
    rect(g,tree,506,452,6,23);
    rect(g,tree,507,470,17,6);
  }
  for(const [x,y] of [[102,478],[193,542],[857,453],[937,540],[293,650]]){
    rect(g,tree,x-6,y,12,240);
    oval(g,tree,x,y,53,137);
  }
  oval(g,grass,130,980,730,339);
  oval(g,tree,914,1040,690,396);
  path('M507 652Q775 687 548 787Q474 843 826 900H338Q165 814 435 751Q660 701 507 652Z','#ffdea2');
  for(let i=0;i<44;i++)oval(g,i%2?'#ffe898':'#fff7e7',(i*137)%1000,715+i*83%186,6+i%7,5,-.5);
  return c;
}

function demoPortraits() {
  return ['#dbe6ff','#c5e6e4','#ffe4d3','#e7e2ff'].map((bg,i)=>{
    const c=surface(600,800), g=c.getContext('2d');
    const hair=['#46324a','#2a334b','#713d32','#262c3e'][i];
    const skin=['#f4b383','#ffcfaa','#fed1a9','#d99063'][i];
    rect(g,bg,0,0,600,800);
    rect(g,hair,122,94,356,i%2?296:487,[180,180,80,80]);
    oval(g,['#27499d','#2c7976','#ae4151','#6648a1'][i],300,832,287,246);
    rect(g,skin,231,470,138,194,65);
    for(const x of [141,459])oval(g,skin,x,370,33,45);
    rect(g,skin,149,196,302,360,[88,88,160,160]);
    oval(g,hair,228,215,116,48,-.55);
    oval(g,hair,375,210,106,45,.57);
    for(const x of [235,365])oval(g,hair,x,355,12,17);
    g.beginPath();g.arc(300,427,42,.38,Math.PI-.38);
    g.strokeStyle='#983841';g.lineWidth=7;g.lineCap='round';g.stroke();
    return photo(c,'Ảnh mẫu '+(i+1));
  });
}

function demoPhotos() {
  return ['Sân trường buổi sáng','Đồi hoa lúc hoàng hôn','Thư viện nhỏ','Đường đến lớp'].map(
    (caption,i)=>photo(landscape(i), 'Minh họa '+(i+1), caption));
}

function ink(color) {
  const rgb=color.match(/../g) ?? [];
  const l=[.2126,.7152,.0722].reduce((acc,k,i)=>{
    const v=parseInt(rgb[i],16)/255;
    return acc+k*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  },0);
  return l>.38?'#14203a':'#ffffff';
}

// Wrap at word boundaries, shrink within a limit and report every clipped field.
function lettering(g, value, box, style) {
  const [x,y,w,h] = box;
  const {size, weight=600, color, center=false, family='Arial', lines=1} = style;
  g.save();
  g.beginPath(); g.rect(x,y,w,h); g.clip();
  g.fillStyle=color;
  g.textAlign=center?'center':'left';
  g.textBaseline='middle';
  let rows, fontSize=size, overflow;
  do {
    g.font=weight+' '+fontSize+'px '+family+', Arial, sans-serif';
    rows=[];
    for(const part of value.trim().split('\n')){
      let row='';
      for(const word of part.trim().split(/\s+/)){
        const next=row?row+' '+word:word;
        if(row && g.measureText(next).width>w){rows.push(row);row=word;}
        else row=next;
        if(rows.length>lines)break;
      }
      rows.push(row);
      if(rows.length>lines)break;
    }
    overflow=rows.length>lines || rows.length*fontSize*1.24>h || rows.some(s=>g.measureText(s).width>w);
    if(!overflow || fontSize<=size*.65)break;
    fontSize-=Math.max(1,Math.round(size*.05));
  }while(true);
  rows=rows.slice(0,lines);
  const lineHeight=fontSize*1.24;
  rows.forEach((row,i)=>g.fillText(row,x+(center?w/2:0),y+h/2+(i-(rows.length-1)/2)*lineHeight+fontSize*.045));
  g.restore();
  return overflow;
}

function flower(g,x,y,r,petals,middle) {
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    oval(g,petals,x+Math.cos(a)*r,y+Math.sin(a)*r,r*.82,r*.44,a);
  }
  oval(g,middle,x,y,r*.59);
}

function compose(canvas,type,values,photos) {
  const {w,h}=layouts[type];
  const {color,title,kicker,subtitle}=values;
  canvas.width=w; canvas.height=h;
  const g=canvas.getContext('2d'), regions=[], errors=[];
  g.imageSmoothingQuality='high';
  const text=(field,value,box,size,opts={})=>{
    if(lettering(g,value,box,{size,color,...opts})) errors.push(field);
  };
  const draw=(i,x,y,width,height,r)=>{
    rect(g,'#e6edf6',x,y,width,height,r);
    if(photos[i])regions.push(cover(g,photos[i],x,y,width,height,r));
    else text('Ảnh','Chọn ảnh',[x,y,width,height],58,{center:true,color:'#52617b'});
  };
  const fg=ink(color.slice(1));
  if(type==='poster'){
    rect(g,color,0,0,w,h);
    draw(0,954,56,910,968,[452,452,36,36]);
    flower(g,103,107,31,'#ffdc72',color);
    text('Đơn vị',kicker,[183,55,716,104],40,{color:fg});
    text('Tiêu đề',title,[73,186,850,557],159,{color:fg,weight:800,lines:3});
    rect(g,'#ffda69',79,778,142,14,7);
    text('Nội dung',subtitle,[79,825,830,190],48,{color:fg,weight:400,lines:3});
    flower(g,1004,872,71,'#ffdb72',color);
  }else if(type==='card'){
    rect(g,'#fffaee',0,0,w,h);
    rect(g,color,0,0,w,h);
    rect(g,'#fffcf3',36,36,w-72,h-72,45);
    rect(g,color+'12',36,36,w-72,h-72,45);
    const dark=fg==='#ffffff'?color:'#222d43';
    text('Lời mở đầu',kicker,[150,62,1300,126],42,{color:dark,center:true});
    draw(0,206,211,1188,832,[416,416,40,40]);
    flower(g,238,946,94,'#ffbf51',dark);
    flower(g,1359,315,79,'#f69a8b',dark);
    flower(g,1458,495,36,'#ffbf51',dark);
    text('Tiêu đề',title,[98,1065,1404,270],150,{center:true,color:dark,family:'Georgia',weight:700,lines:2});
    text('Nội dung',subtitle,[120,1340,1360,165],47,{center:true,color:'#413643',weight:400,lines:2});
  }else{
    rect(g,'#fff',0,0,w,h);
    rect(g,color,150,143,2180,111,10);
    text('Đơn vị',kicker,[200,150,2080,97],47,{color:fg});
    text('Tiêu đề',title,[150,288,2180,217],124,{color:'#1b2942',lines:2});
    text('Nội dung',subtitle,[150,513,2180,155],54,{color:'#405168',weight:400,lines:2});
    const count=Math.max(1,photos.length), cols=count>2?2:1, rows=count===1?1:2;
    const bw=cols===1?2180:1050, bh=rows===1?2370:1060;
    for(let i=0;i<count;i++){
      const x=150+(i%cols)*1130, y=730+Math.floor(i/cols)*1310;
      draw(i,x,y,bw,bh,14);
      rect(g,color,x,y+bh+34,107,86,8);
      text('Số',String(i+1).padStart(2,'0'),[x,y+bh+34,107,86],44,{center:true,color:fg});
      text('Chú thích '+(i+1),photos[i]?.caption||'',[x+140,y+bh+25,bw-140,151],48,{color:'#243450',lines:2});
    }
  }
  return {regions,errors};
}

function drawExamples() {
  const examples=demoPhotos();
  for(const key of Object.keys(layouts)){
    const c=document.getElementById(key), full=surface(1,1);
    compose(full,key,layouts[key],key==='card'?[examples[1]]:examples);
    c.width=810; c.height=Math.round(810*full.height/full.width);
    c.getContext('2d').drawImage(full,0,0,c.width,c.height);
    full.width=0;
  }
}
