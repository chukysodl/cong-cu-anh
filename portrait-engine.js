'use strict';
// IMG-19. Dựng ảnh chân dung. Vị trí chỉ dùng xoay, dời và phóng đều hai chiều nên không thể
// bóp mặt hoặc kéo dài người. Màu chỉ đổi sáng và tông, không có bước sửa nét mặt.
const portraitDefaults=Object.freeze({exposure:0,shadows:0,highlights:0,contrast:0,side:0,warm:0,skinLight:0,skinWarm:0,skinEven:0});
const idSizes=[
  {id:'2x3',name:'2 × 3 cm',w:20,h:30},{id:'3x4',name:'3 × 4 cm',w:30,h:40},{id:'35x45',name:'3,5 × 4,5 cm',w:35,h:45},
  {id:'4x6',name:'4 × 6 cm',w:40,h:60},{id:'5x5',name:'5 × 5 cm',w:50,h:50},{id:'10x15',name:'10 × 15 cm',w:100,h:150}];

// ---- Tách nền ngoại tuyến: so màu với viền ảnh, lan từ hai phía, rồi làm mịn mép theo ảnh.
function kColors(list,k){
  const centers=[];if(!list.length)return centers;
  centers.push(list[0].slice());
  const d=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
  while(centers.length<k){let best=0,at=null;for(const p of list){const m=Math.min(...centers.map(c=>d(c,p)));if(m>best){best=m;at=p;}}if(!at||best<60)break;centers.push(at.slice());}
  for(let q=0;q<6;q++){
    const sum=centers.map(()=>[0,0,0,0]);
    for(const p of list){let b=0,m=1e9;centers.forEach((c,i)=>{const v=d(c,p);if(v<m){m=v;b=i;}});const s=sum[b];s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];s[3]++;}
    sum.forEach((s,i)=>{if(s[3])centers[i]=[s[0]/s[3],s[1]/s[3],s[2]/s[3],s[3]/list.length];});
  }
  return centers.filter(c=>(c[3]??1)>.02);
}
function boxFilterGuided(guide,p,w,h,r,eps){
  const mul=(a,b)=>a.map((v,i)=>v*b[i]),B=a=>boxBlur(a,w,h,r),mi=B(guide),mp=B(p),cip=B(mul(guide,p)),cii=B(mul(guide,guide)),n=p.length,a=new Float32Array(n),b=new Float32Array(n);
  for(let i=0;i<n;i++){a[i]=(cip[i]-mi[i]*mp[i])/(cii[i]-mi[i]*mi[i]+eps);b[i]=mp[i]-a[i]*mi[i];}
  const ma=B(a),mb=B(b),out=new Float32Array(n);
  for(let i=0;i<n;i++)out[i]=ma[i]*guide[i]+mb[i];
  return out;
}
function strokeMask(strokes,w,h){
  // 1 giữ, -1 bỏ. Nét sau đè nét trước.
  const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true}),R=Math.max(w,h);
  g.lineCap=g.lineJoin='round';
  for(const s of strokes){
    g.strokeStyle=g.fillStyle=s.keep?'#0f0':'#f00';g.lineWidth=s.r*R*2;g.beginPath();
    s.pts.forEach(([x,y],i)=>i?g.lineTo(x*w,y*h):g.moveTo(x*w,y*h));
    if(s.pts.length===1){g.arc(s.pts[0][0]*w,s.pts[0][1]*h,s.r*R,0,7);g.fill();}else g.stroke();
  }
  const d=g.getImageData(0,0,w,h).data;
  return Int8Array.from({length:w*h},(_,i)=>d[i*4+3]<128?0:d[i*4+1]>128?1:-1);
}
function hasAlpha(src){
  const c=surface(64,64),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(src,0,0,64,64);
  const d=g.getImageData(0,0,64,64).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]<200)n++;return n>60;
}
function matteOf(src,{tolerance=50,soft=30,strokes=[]}={}){
  const k=Math.min(1,900/Math.max(src.width,src.height)),w=Math.max(8,Math.round(src.width*k)),h=Math.max(8,Math.round(src.height*k)),n=w*h;
  const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  const im=g.getImageData(0,0,w,h),d=im.data,marks=strokeMask(strokes,w,h);let alpha=new Float32Array(n);
  if(hasAlpha(src))for(let i=0;i<n;i++)alpha[i]=d[i*4+3]/255;
  else{
    const at=i=>[d[i*4],d[i*4+1],d[i*4+2]],edge=[],body=[],B=Math.max(2,Math.round(w*.03));
    const isEdge=(x,y)=>y<B||(x<B||x>=w-B)&&y<h*.55;
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=y*w+x;if(marks[i]<0||isEdge(x,y)&&!marks[i])edge.push(at(i));}
    const back=kColors(edge,5);
    for(let y=0;y<h;y+=3)for(let x=0;x<w;x+=3){const i=y*w+x;if(marks[i]>0||!marks[i]&&(((x/w-.5)/.13)**2+((y/h-.42)/.17)**2<1||y>h*.93&&Math.abs(x/w-.5)<.2))body.push(at(i));}
    const front=kColors(body,6),near=(p,list)=>{let m=1e9;for(const q of list){const l=(p[0]-q[0])*.299+(p[1]-q[1])*.587+(p[2]-q[2])*.114,r=p[0]-q[0]-l,b=p[2]-q[2]-l;m=Math.min(m,Math.sqrt(l*l*.8+(r*r+b*b)*1.6));}return m;};
    // Lan bằng hàng đợi theo mức chi phí. Đi qua mép màu gắt thì tốn, đi trong vùng giống nền thì rẻ.
    const spread=(seed,own,other)=>{
      const dist=new Int32Array(n).fill(1e9),done=new Uint8Array(n),L=1024,q=Array.from({length:L},()=>[]);let live=0;
      for(let i=0;i<n;i++)if(seed(i)){dist[i]=0;q[0].push(i);live++;}
      for(let t=0;live>0;t++){const b=q[t%L];q[t%L]=[];
        for(const i of b){live--;if(done[i])continue;done[i]=1;const x=i%w;
          for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=n||done[j])continue;const u=i*4,v=j*4,step=Math.abs(d[u]-d[v])+Math.abs(d[u+1]-d[v+1])+Math.abs(d[u+2]-d[v+2]),o=own[j],e=other[j],cost=1+step*.7+clamp((o-e*(tolerance/50))*.9,0,120),z=t+Math.min(cost,900|0)|0;
            if(z<dist[j]){dist[j]=z;q[z%L].push(j);live++;}}}
      }
      return dist;
    };
    const db=new Float32Array(n),df=new Float32Array(n);
    for(let i=0;i<n;i++){const p=at(i);db[i]=near(p,back);df[i]=near(p,front);}
    const same=Math.max(6,tolerance*.36),bd=spread(i=>{const x=i%w,y=(i/w)|0;return marks[i]<0||!marks[i]&&(y<2||(x<2||x>=w-2)&&y<h*.55)&&db[i]<=Math.max(same,df[i]*1.2);},db,df),
      fd=spread(i=>{const x=i%w/w,y=((i/w)|0)/h;return marks[i]>0||!marks[i]&&((x-.5)/.1)**2+((y-.44)/.12)**2<1&&df[i]<db[i]||!marks[i]&&y>.97&&Math.abs(x-.5)<.18&&df[i]<db[i];},df,db);
    for(let i=0;i<n;i++)alpha[i]=bd[i]<fd[i]?0:1;
    // Bỏ mảnh rời và lỗ nhỏ.
    const seen=new Uint8Array(n);
    for(let s=0;s<n;s++)if(!seen[s]){const v=alpha[s],list=[s];seen[s]=1;for(let q=0;q<list.length;q++){const i=list[q],x=i%w;for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&!seen[j]&&alpha[j]===v){seen[j]=1;list.push(j);}}
      if(list.length<n*(v?.004:.0012)&&!list.some(i=>marks[i]))for(const i of list)alpha[i]=1-v;}
    const guide=new Float32Array(n);for(let i=0;i<n;i++)guide[i]=lum(d[i*4],d[i*4+1],d[i*4+2])/255;
    const r=Math.max(1,Math.round(soft/100*w*.018)),fine=boxFilterGuided(guide,boxBlur(alpha,w,h,1),w,h,r,1e-4);
    // Chỉ làm mịn sát mép để không thủng bên trong.
    const band=boxBlur(alpha,w,h,r+1);
    for(let i=0;i<n;i++)alpha[i]=band[i]>.001&&band[i]<.999?clamp((fine[i]-.12)/.76,0,1):alpha[i];
  }
  for(let i=0;i<n;i++)if(marks[i])alpha[i]=marks[i]>0?1:0;
  const known=Float32Array.from(alpha,v=>v<.03?1:0),bg=known.some(Boolean)?[0,1,2].map(q=>pushPull(Float32Array.from({length:n},(_,i)=>d[i*4+q]),known,w,h)):null;
  const mask=surface(w,h),back=surface(w,h),a=new ImageData(w,h),b=new ImageData(w,h);let kept=0;
  for(let i=0;i<n;i++){a.data[i*4+3]=Math.round(alpha[i]*255);kept+=alpha[i];for(let q=0;q<3;q++)b.data[i*4+q]=bg?bg[q][i]:d[i*4+q];b.data[i*4+3]=255;}
  mask.getContext('2d').putImageData(a,0,0);back.getContext('2d').putImageData(b,0,0);
  return {mask,back,kept:kept/n};
}

// ---- Vị trí. Trả tâm ảnh, góc và một hệ số phóng dùng cho cả hai chiều.
function placement(p,W,H,frame){
  const w=p.src.width,h=p.src.height,s=p.place,pt=([x,y])=>[x*w,y*h];
  let scale=Math.max(W/w,H/h),angle=0,from=[w/2,h/2],to=[W/2,H/2];
  if(s.points){
    const [l,r,top,chin]=s.points.map(pt);
    angle=-Math.atan2(r[1]-l[1],r[0]-l[0]);
    const turn=([x,y])=>[x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle)],a=turn(top),b=turn(chin),tall=Math.max(8,b[1]-a[1]);
    scale=frame.head/100*H/tall;
    const eyes=turn([(l[0]+r[0])/2,(l[1]+r[1])/2]);
    // Mắt vào giữa chiều ngang, đỉnh đầu cách mép trên theo mức đặt.
    const X=eyes[0],Y=a[1];from=[X*Math.cos(-angle)-Y*Math.sin(-angle),X*Math.sin(-angle)+Y*Math.cos(-angle)];to=[W/2,frame.top/100*H];
  }
  return {scale:scale*s.zoom/100,angle:angle+s.turn*Math.PI/180,from,to:[to[0]+s.x*W,to[1]+s.y*H]};
}
function drawPlaced(g,img,p,t){
  // img có thể nhỏ hơn ảnh gốc (mặt nạ), nên vẽ theo khung điểm ảnh gốc.
  g.save();g.translate(...t.to);g.rotate(t.angle);g.scale(t.scale,t.scale);g.translate(-t.from[0],-t.from[1]);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(img,0,0,p.src.width,p.src.height);g.restore();
}
function gaps(p,W,H,frame){
  const t=placement(p,W,H,frame),c=Math.cos(-t.angle),s=Math.sin(-t.angle);
  return [[0,0],[W,0],[W,H],[0,H]].map(([x,y])=>{const X=(x-t.to[0])/t.scale,Y=(y-t.to[1])/t.scale;return [X*c-Y*s+t.from[0],X*s+Y*c+t.from[1]];})
    .some(([x,y])=>x<-1||y<-1||x>p.src.width+1||y>p.src.height+1);
}

// ---- Ánh sáng và màu
function skinWeight(r,g,b){
  const y=lum(r,g,b),cb=(b-y)*.564,cr=(r-y)*.713;
  if(y<28)return 0;
  const d=((cr-24)/20)**2+((cb+21)/17)**2;
  return clamp(1.6-d*.8,0,1)*clamp((y-28)/30,0,1);
}
function skinTone(p){
  const k=Math.min(1,200/Math.max(p.src.width,p.src.height)),w=Math.max(2,Math.round(p.src.width*k)),h=Math.max(2,Math.round(p.src.height*k)),c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(p.src,0,0,w,h);const d=g.getImageData(0,0,w,h).data;let n=0,cb=0,cr=0;
  for(let i=0;i<d.length;i+=4){const t=skinWeight(d[i],d[i+1],d[i+2])*(d[i+3]>200?1:0),y=lum(d[i],d[i+1],d[i+2]);n+=t;cb+=t*(d[i+2]-y);cr+=t*(d[i]-y);}
  return n>12?[cr/n,cb/n]:null;
}
function lightPixels(d,w,h,s,tone){
  const any=Object.keys(portraitDefaults).some(k=>s[k]);if(!any)return d;
  const curve=new Float32Array(256);
  for(let i=0;i<256;i++){
    let v=i/255;v=v*2**(s.exposure/60);
    v+=s.shadows/100*.55*v*Math.max(0,1-v)**3*1.8;v-=s.highlights/100*.4*Math.max(0,1-v)*v**3*2.2;
    v+=s.contrast/100*.9*(v-.5)*4*v*(1-v)*.5;curve[i]=clamp(v,0,1.4)*255;
  }
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    if(!d[i+3])continue;
    const r=d[i],g=d[i+1],b=d[i+2],l=lum(r,g,b),li=l|0,f=l-li,L=curve[li]+((curve[Math.min(255,li+1)])-curve[li])*f;
    let k=l>1?L/l:1;
    if(s.side){const t=(x/w-.5)*2;k*=2**(s.side/100*t*.9);}
    let R=r*k,G=g*k,B=b*k;
    if(s.warm){R+=s.warm*.26;B-=s.warm*.26;}
    if(s.skinLight||s.skinWarm||s.skinEven){
      const t=skinWeight(r,g,b);
      if(t){
        let Y=lum(R,G,B),cr=R-Y,cb=B-Y;
        if(s.skinEven&&tone){const q=s.skinEven/100*.7*t,m=clamp(Y/170,.3,1.2);cr+=(tone[0]*m-cr)*q;cb+=(tone[1]*m-cb)*q;}
        cr+=s.skinWarm*.14*t;cb-=s.skinWarm*.2*t;
        Y+=s.skinLight*.42*t*Math.sin(Math.PI*clamp(Y/255,0,1))**.6;
        R=Y+cr;B=Y+cb;G=(Y-.299*R-.114*B)/.587;
      }
    }
    d[i]=R;d[i+1]=G;d[i+2]=B;
  }
  return d;
}
function paintBack(g,b,W,H,images){
  if(b.type==='none')return;
  if(b.type==='image'&&images){cover(g,photo(images,''),0,0,W,H);return;}
  if(b.type==='gradient'){const f=g.createRadialGradient(W/2,H*.38,0,W/2,H*.38,Math.hypot(W,H)*.62);f.addColorStop(0,b.color2);f.addColorStop(1,b.color);g.fillStyle=f;}
  else g.fillStyle=b.color;
  g.fillRect(0,0,W,H);
}
// p: {src,place,light,matte,tone}. back.type 'keep' giữ nền gốc.
function renderPortrait(p,W,H,frame,back,backImage){
  W=Math.round(W);H=Math.round(H);
  const t=placement(p,W,H,frame),top=surface(W,H),q=top.getContext('2d',{willReadFrequently:true});
  drawPlaced(q,p.src,p,t);
  const cut=back.type!=='keep'&&p.matte;
  const im=q.getImageData(0,0,W,H),d=im.data;
  if(cut){
    const m=surface(W,H),mg=m.getContext('2d',{willReadFrequently:true}),z=surface(W,H),zg=z.getContext('2d',{willReadFrequently:true});
    drawPlaced(mg,p.matte.mask,p,t);drawPlaced(zg,p.matte.back,p,t);
    const a=mg.getImageData(0,0,W,H).data,b=zg.getImageData(0,0,W,H).data;
    for(let i=0;i<d.length;i+=4){
      const v=a[i+3]/255;
      // Gỡ màu nền cũ khỏi điểm ảnh nửa trong suốt ở mép tóc và vai.
      if(v>.04&&v<.98)for(let u=0;u<3;u++){const e=clamp((d[i+u]-(1-v)*b[i+u])/v,0,255);d[i+u]+=(e-d[i+u])*.85;}
      d[i+3]=Math.min(d[i+3],a[i+3]);
    }
  }
  lightPixels(d,W,H,{...portraitDefaults,...p.light},p.tone);
  q.putImageData(im,0,0);
  const out=surface(W,H),g=out.getContext('2d');
  paintBack(g,back.type==='keep'?{type:'color',color:'#ffffff'}:back,W,H,backImage);
  g.drawImage(top,0,0);
  return out;
}
