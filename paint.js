'use strict';
const assets=new Map([['school',landscape()],['sunset',landscape(1)],['library',landscape(2)]]);
const forms={box:'Chữ nhật',circle:'Hình tròn',pill:'Bo góc',frame:'Khung viền',arch:'Vòm',burst:'Tia sáng',seal:'Huy hiệu',flower:'Hoa',bouquet:'Bó hoa',medal:'Huy chương',orbit:'Quỹ đạo',fade:'Chuyển sắc'};
function motif(g,o){
  const {w,h,color:c,form}=o;
  if(form==='box'||form==='pill'||form==='arch'){
    const r=Math.min(w,h)/2;
    rect(g,c,0,0,w,h,form==='arch'?[r,r,0,0]:form==='pill'?o.radius??r:0);
    return;
  }
  if(form==='frame'){
    g.strokeStyle=c;g.lineWidth=4;g.strokeRect(0,0,w,h);return;
  }
  if(form==='fade'){
    const f=g.createLinearGradient(0,0,0,h);
    f.addColorStop(0,c+'00');f.addColorStop(1,c+'ff');
    rect(g,f,0,0,w,h);return;
  }
  g.scale(w/100,h/100);
  g.translate(50,50);
  if(form==='circle')oval(g,c,0,0,50);
  if(form==='flower')flower(g,0,0,27,c,'#ffdf70');
  if(form==='burst'||form==='seal'){
    g.beginPath();
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24,r=i%2?50:form==='burst'?23:43;
      g.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    g.closePath();g.fillStyle=c;g.fill();
  }
  if(form==='orbit'){
    g.strokeStyle=c;g.lineWidth=1.1;
    for(let i=0;i<6;i++){
      g.rotate(Math.PI/6);g.beginPath();g.ellipse(0,0,48,20,0,0,2*Math.PI);g.stroke();
    }
    oval(g,c,0,0,10);oval(g,c,28,-29,3);
  }
  if(form==='medal'){
    g.fillStyle='#ab2e3d';g.fill(new Path2D('M-24 0L-32 49L-16 38L-4 48L0 8L5 48L16 38L32 49L24 0Z'));
    oval(g,c,0,-10,37);oval(g,'#ffe5a0',0,-10,30);
    g.fillStyle=c;g.fill(new Path2D('M0 -33L6 -17L23 -17L10 -6L15 11L0 1L-15 11L-10 -6L-23 -17L-6 -17Z'));
  }
  if(form==='bouquet'){
    for(const [x,y] of [[-32,-18],[25,-23],[0,-37],[-30,5],[34,8]]){
      g.strokeStyle='#4a896a';g.lineWidth=1.1;g.beginPath();g.moveTo(0,48);g.lineTo(x,y);g.stroke();
      oval(g,'#74a683',x*.64,y*.5+19,5,14,x*.022);
    }
    for(const [x,y,r,col] of [[0,-30,10,c],[25,-22,12,'#f0ac58'],[-27,-16,12,'#de777a'],[24,5,10,c],[-22,8,9,'#ffc95b'],[0,-3,13,'#b73852']]){
      flower(g,x,y,r,col,'#ffd989');
    }
    oval(g,'#d55647',-8,33,10,4,.4);oval(g,'#d55647',8,33,10,4,-.4);
  }
}

function paintText(g,o){
  const {value,size,w,h,curve,align,shadow,outline}=o;
  const rows=value.split('\n');
  const setSize=v=>g.font=(o.italic?'italic ':'')+(o.bold?'bold ':'')+v+'px "'+o.font+'",Arial,sans-serif';
  setSize(size);
  const widest=Math.max(1,...rows.map(row=>g.measureText(row).width));
  const fit=Math.min(1,w/widest,h/(rows.length*size*1.22));
  const actual=size*fit;
  setSize(actual);
  g.textBaseline='middle';g.textAlign='center';g.lineJoin='round';
  g.fillStyle=o.color;g.strokeStyle=o.edge;g.lineWidth=outline;
  if(shadow){
    const m=g.getTransform(),scale=Math.hypot(m.a,m.b);
    g.shadowColor='#10153199';g.shadowBlur=shadow*scale;
    g.shadowOffsetY=shadow*.68*scale;g.shadowOffsetX=shadow*.35*scale;
  }
  const put=(str,x,y)=>{
    if(outline)g.strokeText(str,x,y);
    g.fillText(str,x,y);
  };
  rows.forEach((row,i)=>{
    const y=h/2+(i-(rows.length-1)/2)*actual*1.22+actual*.035;
    const width=g.measureText(row).width;
    const x=align==='left'?0:align==='right'?w-width:(w-width)/2;
    if(!curve||!width)return put(row,x+width/2,y);
    // Place each Vietnamese grapheme along a parabola, rotated to its tangent.
    const letters=typeof Intl.Segmenter==='function'?
      Array.from(new Intl.Segmenter('vi',{granularity:'grapheme'}).segment(row),v=>v.segment):Array.from(row.normalize('NFC'));
    const advances=letters.map(ch=>g.measureText(ch).width);
    const sum=advances.reduce((a,b)=>a+b,0)||1;
    let pos=0;
    letters.forEach((ch,j)=>{
      const t=(pos+advances[j]/2)/sum;
      const offset=curve*(4*(t-.5)**2-.5);
      g.save();g.translate(x+t*width,y+offset);g.rotate(Math.atan(8*curve*(t-.5)/width));
      put(ch,0,0);g.restore();
      pos+=advances[j];
    });
  });
  return fit<.62;
}
function moveOrigin(g,o){
  g.translate(o.x+o.w/2,o.y+o.h/2);
  g.rotate(o.angle*Math.PI/180);g.translate(-o.w/2,-o.h/2);
}
function renderDesign(canvas,doc,outputWidth,selected=-1){
  const scale=outputWidth/1000;
  canvas.width=outputWidth;canvas.height=Math.round(doc.height*outputWidth/doc.width);
  const g=canvas.getContext('2d');
  g.imageSmoothingQuality='high';
  rect(g,doc.bg,0,0,canvas.width,canvas.height);
  g.scale(scale,scale);
  let tiny=false;
  for(const o of doc.layers){
    if(o.hidden)continue;
    g.save();moveOrigin(g,o);g.globalAlpha=o.alpha/100;
    if(o.kind==='shape')motif(g,o);
    else if(o.kind==='image'){
      const src=assets.get(o.asset);
      g.save();
      g.filter=({bw:'grayscale(1)',warm:'sepia(.6) contrast(1.08)',pop:'saturate(1.65) contrast(1.08)',dim:'brightness(.55)'})[o.effect]||'none';
      if(src)cover(g,{src,x:o.panX,y:o.panY,zoom:o.zoom},0,0,o.w,o.h,Math.min(o.w,o.h)*o.radius/100);
      g.restore();
    }else if(paintText(g,o))tiny=true;
    g.restore();
  }
  const o=doc.layers[selected];
  if(o&&!o.hidden){
    g.save();moveOrigin(g,o);
    const unit=1000/Math.max(265,canvas.clientWidth);
    g.lineWidth=3*unit;g.strokeStyle='white';g.strokeRect(0,0,o.w,o.h);
    g.lineWidth=1.5*unit;g.strokeStyle='#2547e1';g.strokeRect(0,0,o.w,o.h);
    if(!o.locked){oval(g,white,o.w,o.h,8*unit);oval(g,'#2547e1',o.w,o.h,6*unit);}
    g.restore();
  }
  return tiny;
}
