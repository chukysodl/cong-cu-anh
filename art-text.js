'use strict';
// IMG-15. Mọi thứ vẽ bằng vector theo hệ đơn vị rộng 1000 nên chữ, viền và hiệu ứng
// được dựng lại sắc nét ở mọi cỡ xuất. Chỉ ảnh chụp bị giới hạn bởi số điểm ảnh nguồn.
const textDefaults={kind:'text',value:'Chữ mới',x:500,y:500,w:860,size:90,font:'Arial',bold:true,italic:false,align:'center',spacing:0,leading:125,angle:0,alpha:100,
  path:'line',bend:45,radius:400,side:'top',pts:null,fill:'solid',c1:'#ffffff',c2:'#ffd45c',c3:'#ff7a59',tilt:90,outline:0,edge:'#1b2b5e',outer:0,outerColor:'#ffffff',
  shadow:0,shadowColor:'#101a3a',shadowX:4,shadowY:6,shadowAlpha:60,glow:0,glowColor:'#6fe9ff',depth:0,depthColor:'#8a2b2b',hidden:false};
const shapeDefaults={kind:'shape',form:'flower',x:500,y:500,w:120,h:120,color:'#ffcf5c',angle:0,alpha:100,hidden:false};
const noEffects={fill:'solid',outline:0,outer:0,shadow:0,glow:0,depth:0};
const looks=[
  ['Trơn',{c1:'#ffffff'}],
  ['Bóng mềm',{c1:'#ffffff',shadow:16,shadowX:3,shadowY:8,shadowAlpha:75,shadowColor:'#0d1733'}],
  ['Viền dày',{c1:'#ffffff',outline:9,edge:'#24387f',shadow:6,shadowY:9,shadowAlpha:50}],
  ['Vàng kim',{fill:'gradient',c1:'#fff3b8',c2:'#e0a225',c3:'#8c5307',tilt:90,outline:3,edge:'#5c3505',shadow:10,shadowY:6,shadowAlpha:60,shadowColor:'#2b1600'}],
  ['Hoàng hôn',{fill:'gradient',c1:'#ffe27a',c2:'#ff6f61',c3:'#a1338f',tilt:60,shadow:12,shadowAlpha:45}],
  ['Biển xanh',{fill:'gradient',c1:'#d6fff6',c2:'#35c3dd',c3:'#1f50b8',tilt:90,outline:3,edge:'#0e2a63'}],
  ['Neon',{c1:'#fdfcff',glow:30,glowColor:'#ff3ec8',outline:2,edge:'#ff8ae0'}],
  ['Nổi khối',{c1:'#ffdf6b',depth:16,depthColor:'#a83c2a',outline:3,edge:'#7a2418'}],
  ['Nhãn dán',{fill:'gradient',c1:'#ff8f6b',c2:'#ef476f',c3:'#b5179e',tilt:45,outer:16,outerColor:'#ffffff',shadow:14,shadowY:8,shadowAlpha:45}]
];
function fontOf(o,size){return (o.italic?'italic ':'')+(o.bold?'bold ':'')+size+'px "'+o.font.replace(/["\\]/g,'')+'",Arial,sans-serif';}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('vi',{granularity:'grapheme'}):null;
const graphemes=s=>segmenter?Array.from(segmenter.segment(s),v=>v.segment):Array.from(s);

function wrapRows(g,o){
  const rows=[];
  for(const line of o.value.normalize('NFC').split('\n')){
    if(o.path!=='line'){rows.push(line.trim());continue;}
    let row='';
    for(const word of line.trim().split(/\s+/)){
      const next=row?row+' '+word:word;
      if(row&&g.measureText(next).width+o.spacing*next.length>o.w){rows.push(row);row=word;}else row=next;
    }
    rows.push(row);
  }
  return rows;
}
function polyline(pts){
  const at=[0];
  for(let i=1;i<pts.length;i++)at.push(at[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
  return {length:at.at(-1),find(s){
    let i=1;while(i<pts.length-1&&at[i]<s)i++;
    const [a,b]=[pts[i-1],pts[i]],t=(s-at[i-1])/Math.max(1e-6,at[i]-at[i-1]);
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])];
  }};
}
// Tọa độ cục bộ quanh tâm lớp. Mỗi mục là một ký tự có dấu hoàn chỉnh hoặc cả dòng thẳng.
function layoutText(g,o){
  let size=o.size,shrink=1,rows,widths,total;
  const measure=()=>{
    g.font=fontOf(o,size);rows=wrapRows(g,o);
    widths=rows.map(r=>g.measureText(r).width+Math.max(0,graphemes(r).length-1)*o.spacing);total=Math.max(1,...widths);
  };
  measure();
  const free=o.path==='free'&&o.pts?.length>1?polyline(o.pts):null;
  const room=o.path==='circle'?2*Math.PI*o.radius*.97:free?free.length:o.path==='line'?o.w:Infinity;
  if(total>room){shrink=Math.max(.2,room/total);size*=shrink;measure();}
  const lh=size*o.leading/100,items=[],mid=(rows.length-1)/2;
  const theta=Math.max(.02,Math.abs(o.bend)/100*Math.PI*1.6),R=total/theta;
  rows.forEach((row,i)=>{
    const off=(i-mid)*lh,width=widths[i];
    const lead=o.align==='left'?0:o.align==='right'?1:.5;
    if(o.path==='line'){
      const x=o.align==='left'?-o.w/2:o.align==='right'?o.w/2-width:-width/2;
      if(!o.spacing){if(row)items.push({s:row,x:x+width/2,y:off,a:0,w:width});return;}
      let pos=0;
      for(const ch of graphemes(row)){const w=g.measureText(ch).width;items.push({s:ch,x:x+pos+w/2,y:off,a:0,w});pos+=w+o.spacing;}
      return;
    }
    const letters=graphemes(row);
    let prefix='',before=0;
    letters.forEach((ch,j)=>{
      prefix+=ch;
      const end=g.measureText(prefix).width,w=end-before,s=before+w/2+j*o.spacing-width/2;before=end;
      if(!ch.trim())return;
      if(o.path==='circle'){
        const bottom=o.side==='bottom',r=Math.max(size*.4,o.radius+(bottom?off:-off)),f=s/r;
        items.push({s:ch,x:Math.sin(f)*r,y:bottom?Math.cos(f)*r:-Math.cos(f)*r,a:bottom?-f:f,w});
      }else if(o.path==='arc'){
        const up=o.bend>=0,r=Math.max(size*.4,R+(up?-off:off)),f=s/r;
        items.push({s:ch,x:Math.sin(f)*r,y:up?R-Math.cos(f)*r:-R+Math.cos(f)*r,a:up?f:-f,w});
      }else if(o.path==='wave'){
        const amp=o.bend/100*size*1.5,q=2*Math.PI/Math.max(total,1),t=Math.atan(amp*q*Math.cos(q*s));
        items.push({s:ch,x:s,y:off+amp*Math.sin(q*s),a:t,w});
      }else if(free){
        const [x,y,a]=free.find(clamp(free.length*lead+(lead===.5?s:lead?s-width/2:s+width/2),0,free.length));
        items.push({s:ch,x:x-Math.sin(a)*off,y:y+Math.cos(a)*off,a,w});
      }
    });
  });
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(const i of items){
    const c=Math.abs(Math.cos(i.a)),n=Math.abs(Math.sin(i.a)),hw=i.w/2*c+size*.6*n,hh=i.w/2*n+size*.6*c;
    x0=Math.min(x0,i.x-hw);x1=Math.max(x1,i.x+hw);y0=Math.min(y0,i.y-hh);y1=Math.max(y1,i.y+hh);
  }
  if(!items.length){x0=-40;x1=40;y0=-30;y1=30;}
  return {items,size,shrink,box:[x0,y0,x1-x0,y1-y0]};
}
function gradientAcross(g,box,o,item){
  const [x,y,w,h]=box,a=o.tilt*Math.PI/180,cx=x+w/2,cy=y+h/2,r=Math.abs(Math.cos(a))*w/2+Math.abs(Math.sin(a))*h/2;
  const local=(px,py)=>{const dx=px-item.x,dy=py-item.y,c=Math.cos(-item.a),s=Math.sin(-item.a);return [dx*c-dy*s,dx*s+dy*c];};
  const f=g.createLinearGradient(...local(cx-Math.cos(a)*r,cy-Math.sin(a)*r),...local(cx+Math.cos(a)*r,cy+Math.sin(a)*r));
  f.addColorStop(0,o.c1);f.addColorStop(.5,o.c2);f.addColorStop(1,o.c3);return f;
}
// scale: số điểm ảnh trên một đơn vị. Bóng của canvas không theo phép biến đổi nên nhân tay.
function drawArtText(g,o,scale){
  const lay=layoutText(g,o),{items,size}=lay;
  g.font=fontOf(o,size);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.miterLimit=2;
  const each=fn=>{for(const i of items){g.save();g.translate(i.x,i.y);g.rotate(i.a);fn(i,size*.035);g.restore();}};
  const width=Math.max(o.outline,o.outline+o.outer);
  const solid=color=>each((i,b)=>{
    g.fillStyle=g.strokeStyle=color;
    if(width){g.lineWidth=width*2;g.strokeText(i.s,0,b);}
    g.fillText(i.s,0,b);
  });
  const cast=(color,blur,dx,dy)=>{
    const far=20000,m=g.getTransform();
    g.save();
    g.setTransform(m.a,m.b,m.c,m.d,m.e-far,m.f);
    g.shadowColor=color;g.shadowBlur=blur*scale;g.shadowOffsetX=far+dx*scale;g.shadowOffsetY=dy*scale;
    solid('#000');g.restore();
  };
  if(o.glow){cast(o.glowColor,o.glow*1.6,0,0);cast(o.glowColor,o.glow*.7,0,0);}
  if(o.shadow)cast(o.shadowColor+Math.round(o.shadowAlpha*2.55).toString(16).padStart(2,'0'),o.shadow,o.shadowX+(o.depth?o.depth*.5:0),o.shadowY+o.depth);
  if(o.depth){
    const steps=Math.min(160,Math.max(2,Math.ceil(o.depth*scale/1.2)));
    for(let s=steps;s>0;s--){g.save();g.translate(o.depth*.5*s/steps,o.depth*s/steps);solid(o.depthColor);g.restore();}
  }
  if(o.outer)each((i,b)=>{g.strokeStyle=o.outerColor;g.lineWidth=2*(o.outline+o.outer);g.strokeText(i.s,0,b);});
  if(o.outline)each((i,b)=>{g.strokeStyle=o.edge;g.lineWidth=2*o.outline;g.strokeText(i.s,0,b);});
  if(o.fill!=='none')each((i,b)=>{g.fillStyle=o.fill==='gradient'?gradientAcross(g,lay.box,o,i):o.c1;g.fillText(i.s,0,b);});
  return lay;
}

const ringStyles={none:'Không viền',solid:'Một màu',gradient:'Chuyển sắc',double:'Viền kép',dots:'Chấm tròn',petal:'Cánh hoa',dash:'Nét đứt'};
function framePath(g,doc,inset,h){
  g.beginPath();
  if(doc.shape==='circle'){const r=Math.min(1000,h)/2-inset;g.arc(500,h/2,Math.max(1,r),0,2*Math.PI);}
  else g.roundRect(inset,inset,1000-2*inset,h-2*inset,Math.max(0,doc.corner-inset));
}
function drawRing(g,doc,h){
  const {ring:style,ringWidth:w,ringA:a,ringB:b}=doc;
  if(style==='none'||!w)return;
  g.save();
  const fade=()=>{
    if(doc.shape!=='circle'||!g.createConicGradient){const f=g.createLinearGradient(0,0,1000,h);f.addColorStop(0,a);f.addColorStop(1,b);return f;}
    const f=g.createConicGradient(-Math.PI/2,500,h/2);f.addColorStop(0,a);f.addColorStop(.5,b);f.addColorStop(1,a);return f;
  };
  g.lineWidth=w;g.strokeStyle=style==='gradient'?fade():a;
  if(style==='double'){
    framePath(g,doc,w*.3,h);g.lineWidth=w*.6;g.stroke();framePath(g,doc,w*.9,h);g.lineWidth=w*.2;g.strokeStyle=b;g.stroke();
  }else if(style==='dash'){
    const n=48,len=doc.shape==='circle'?2*Math.PI*(Math.min(1000,h)/2-w/2):2*(1000+h);g.setLineDash([len/n*.62,len/n*.38]);framePath(g,doc,w/2,h);g.stroke();
  }else if((style==='dots'||style==='petal')&&doc.shape==='circle'){
    framePath(g,doc,w/2,h);g.strokeStyle=b;g.stroke();
    const R=Math.min(1000,h)/2-w/2,n=Math.max(12,Math.round(2*Math.PI*R/(w*1.25)));
    for(let i=0;i<n;i++){const t=i/n*2*Math.PI;style==='dots'?oval(g,a,500+Math.cos(t)*R,h/2+Math.sin(t)*R,w*.3):oval(g,a,500+Math.cos(t)*R,h/2+Math.sin(t)*R,w*.48,w*.27,t+.7);}
  }else{framePath(g,doc,w/2,h);g.stroke();}
  g.restore();
}
const unitHeight=doc=>1000*doc.height/doc.width;
// background: 'keep' giữ nền, 'clear' bỏ màu nền, 'art' chỉ chữ và trang trí.
function renderArt(canvas,doc,outW,{background='keep',base=null,selected=-1,guides=false}={}){
  const outH=Math.max(1,Math.round(outW*doc.height/doc.width)),scale=outW/1000,h=unitHeight(doc),boxes=[];
  if(canvas.width!==outW)canvas.width=outW;
  if(canvas.height!==outH)canvas.height=outH;
  const g=canvas.getContext('2d');
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,outW,outH);
  if(base){g.fillStyle=base;g.fillRect(0,0,outW,outH);}
  g.imageSmoothingQuality='high';g.setTransform(scale,0,0,scale,0,0);
  let shrunk=false,outside=false,upscale=0;
  if(background!=='art'){
    g.save();framePath(g,doc,0,h);g.clip();
    if(background==='keep'&&doc.bg!=='none'){
      if(doc.bg==='solid')g.fillStyle=doc.bgA;
      else{
        const a=doc.bgTilt*Math.PI/180,r=Math.abs(Math.cos(a))*500+Math.abs(Math.sin(a))*h/2,f=doc.bg==='radial'?g.createRadialGradient(500,h*.42,0,500,h*.42,Math.hypot(500,h/2)*1.05):
          g.createLinearGradient(500-Math.cos(a)*r,h/2-Math.sin(a)*r,500+Math.cos(a)*r,h/2+Math.sin(a)*r);
        f.addColorStop(0,doc.bgA);f.addColorStop(1,doc.bgB);g.fillStyle=f;
      }
      g.fillRect(0,0,1000,h);
    }
    const src=assets.get(doc.photo);
    if(src){
      const k=(doc.photoFit==='contain'?Math.min(1000/src.width,h/src.height):Math.max(1000/src.width,h/src.height))*doc.photoZoom/100,w=src.width*k,ph=src.height*k;
      g.filter=({bw:'grayscale(1)',warm:'sepia(.55) contrast(1.06)',pop:'saturate(1.5) contrast(1.06)',cool:'saturate(.85) hue-rotate(-12deg) brightness(1.04)'})[doc.photoLook]||'none';
      g.drawImage(src,(1000-w)*doc.photoX/100,(h-ph)*doc.photoY/100,w,ph);g.filter='none';upscale=k*scale;
      if(doc.shade){
        const f=g.createLinearGradient(0,0,0,h),c=doc.shadeColor;f.addColorStop(0,c+'00');f.addColorStop(doc.shadeEven?0:.35,c+(doc.shadeEven?hex(doc.shade):'00'));f.addColorStop(1,c+hex(doc.shade));
        g.fillStyle=f;g.fillRect(0,0,1000,h);
      }
    }
    g.restore();
  }
  if(background!=='art'||doc.ring!=='none')drawRing(g,doc,h);
  for(const [i,o] of doc.layers.entries()){
    if(o.hidden){boxes[i]=null;continue;}
    g.save();g.globalAlpha=o.alpha/100;g.translate(o.x,o.y);g.rotate(o.angle*Math.PI/180);
    if(o.kind==='shape'){g.save();g.translate(-o.w/2,-o.h/2);motif(g,o);g.restore();boxes[i]=[-o.w/2,-o.h/2,o.w,o.h];}
    else{const lay=drawArtText(g,o,scale);boxes[i]=lay.box;if(lay.shrink<.98)shrunk=true;}
    g.restore();
    if(o.kind==='text'){
      const a=o.angle*Math.PI/180,[x,y,w,bh]=boxes[i],R=Math.min(1000,h)/2;
      for(const [px,py] of o.path==='circle'?[]:[[x,y],[x+w,y],[x,y+bh],[x+w,y+bh]]){
        const X=o.x+px*Math.cos(a)-py*Math.sin(a),Y=o.y+px*Math.sin(a)+py*Math.cos(a);
        if(doc.shape==='circle'?Math.hypot(X-500,Y-h/2)>R*1.03:X<-6||Y<-6||X>1006||Y>h+6)outside=true;
      }
      if(o.path==='circle'&&doc.shape==='circle'&&o.radius+o.size*.6+Math.hypot(o.x-500,o.y-h/2)>R*1.02)outside=true;
    }
  }
  if(guides&&doc.safe){
    const [x,y,w,sh]=doc.safe;g.save();g.setLineDash([12,9]);g.lineWidth=3;g.strokeStyle='#ffffff';g.strokeRect(x*1000,y*h,w*1000,sh*h);g.strokeStyle='#d33154';g.lineDashOffset=10;g.strokeRect(x*1000,y*h,w*1000,sh*h);g.restore();
  }
  const o=doc.layers[selected];
  if(o&&boxes[selected]){
    const [x,y,w,bh]=boxes[selected],u=1000/Math.max(260,canvas.clientWidth||outW);
    g.save();g.translate(o.x,o.y);g.rotate(o.angle*Math.PI/180);
    g.lineWidth=3.4*u;g.strokeStyle='#fff';g.strokeRect(x,y,w,bh);g.lineWidth=1.6*u;g.strokeStyle='#2547e1';g.strokeRect(x,y,w,bh);
    oval(g,'#fff',x+w,y+bh,8.5*u);oval(g,'#2547e1',x+w,y+bh,6.5*u);const ty=turnHandle(o,boxes[selected],u);oval(g,'#fff',x+w/2,ty,8.5*u);oval(g,'#d8662a',x+w/2,ty,6.5*u);
    g.restore();
  }
  return {boxes,shrunk,outside,upscale};
}
// Chấm xoay nằm phía trên lớp, chuyển xuống dưới khi sát mép ảnh.
const turnHandle=(o,b,u)=>o.y+b[1]<34*u?b[1]+b[3]+20*u:b[1]-20*u;
const hex=v=>Math.round(v*2.55).toString(16).padStart(2,'0');

// Thử cấp phát thật trước khi dựng ảnh lớn. Trình duyệt không báo trước giới hạn bộ nhớ.
function bigSurface(w,h){
  let c,g;
  try{c=surface(w,h);g=c.getContext('2d');if(!g)throw 0;g.fillStyle='#010203';g.fillRect(w-1,h-1,1,1);if(g.getImageData(w-1,h-1,1,1).data[2]!==3)throw 0;g.clearRect(0,0,w,h);}
  catch{if(c)c.width=c.height=0;throw Error('Máy không đủ bộ nhớ cho '+w+' × '+h+' px. Hãy chọn cỡ nhỏ hơn.');}
  return c;
}
