'use strict';
// IMG-13. Phục chế không phá hủy: mọi kết quả được dựng lại từ ảnh nền cộng với
// tham số. Không hàm nào ghi vào ảnh nguồn. Tọa độ vùng chuẩn hóa 0–1 theo ảnh.
const neutral=Object.freeze({repair:0,smooth:0,fade:0,sharp:0,bright:0,contrast:0,warm:0,sat:100,tone:'color'});
const strengths={
  light:{repair:25,smooth:15,fade:35,sharp:20},
  medium:{repair:50,smooth:32,fade:65,sharp:38},
  strong:{repair:80,smooth:55,fade:95,sharp:55}
};
const lum=(r,g,b)=>.299*r+.587*g+.114*b;

function boxBlur(src,w,h,r){
  r=Math.max(1,Math.round(r));
  const n=2*r+1,mid=new Float32Array(src.length),out=new Float32Array(src.length);
  for(let y=0;y<h;y++){
    const o=y*w;
    let sum=src[o]*(r+1);
    for(let i=1;i<=r;i++)sum+=src[o+Math.min(i,w-1)];
    for(let x=0;x<w;x++){
      mid[o+x]=sum/n;
      sum+=src[o+Math.min(x+r+1,w-1)]-src[o+Math.max(x-r,0)];
    }
  }
  const sums=new Float64Array(w);
  for(let i=-r;i<=r;i++){
    const o=clamp(i,0,h-1)*w;
    for(let x=0;x<w;x++)sums[x]+=mid[o+x];
  }
  for(let y=0;y<h;y++){
    const o=y*w,add=Math.min(y+r+1,h-1)*w,sub=Math.max(y-r,0)*w;
    for(let x=0;x<w;x++){
      out[o+x]=sums[x]/n;
      sums[x]+=mid[add+x]-mid[sub+x];
    }
  }
  return out;
}

// Bụi và xước hẹp lệch khỏi trung vị lân cận. Ước lượng ở cỡ làm việc tối đa 1400 px.
function analyzeBase(src){
  const k=Math.max(1,Math.max(src.width,src.height)/1400);
  const w=Math.max(1,Math.round(src.width/k)),h=Math.max(1,Math.round(src.height/k));
  const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  const img=g.getImageData(0,0,w,h),d=img.data,count=w*h;
  const y=new Uint8Array(count),hist=[0,1,2].map(()=>new Uint32Array(256));
  let seen=0;
  for(let i=0,j=0;i<count;i++,j+=4){
    y[i]=lum(d[j],d[j+1],d[j+2]);
    if(d[j+3]>200){seen++;for(let q=0;q<3;q++)hist[q][d[j+q]]++;}
  }
  const levels=hist.map(a=>{
    const cut=Math.max(1,seen*.004);
    let lo=0,hi=255,s=0;
    while(lo<255&&(s+=a[lo])<cut)lo++;
    s=0;while(hi>0&&(s+=a[hi])<cut)hi--;
    return hi-lo<40?[Math.max(0,lo-20),Math.min(255,hi+20)]:[lo,hi];
  });
  const median=g.createImageData(w,h),score=g.createImageData(w,h),m=median.data;
  const key=new Uint32Array(25),raw=new Float32Array(count),steps=[-4,-2,0,2,4];
  for(let py=0,i=0;py<h;py++)for(let px=0;px<w;px++,i++){
    let n=0;
    for(const dy of steps){
      const o=clamp(py+dy,0,h-1)*w;
      for(const dx of steps){
        const at=o+clamp(px+dx,0,w-1),v=y[at]*0x1000000+at;
        let q=n++;
        while(q&&key[q-1]>v){key[q]=key[q-1];q--;}
        key[q]=v;
      }
    }
    const at=(key[12]&0xffffff)*4,o=i*4;
    m[o]=d[at];m[o+1]=d[at+1];m[o+2]=d[at+2];m[o+3]=255;
    // So với độ tản ở phía đối diện của trung vị để cạnh vật thể không bị coi là xước.
    const mid=key[12]>>>24,low=mid-(key[5]>>>24),high=(key[19]>>>24)-mid;
    raw[i]=Math.max(0,y[i]-mid-low*1.5,(mid-y[i]-high*1.5)*.8);
  }
  // Nới một điểm quanh vết để không để lại quầng viền.
  const s=score.data;
  for(let py=0,i=0;py<h;py++)for(let px=0;px<w;px++,i++){
    let v=raw[i];
    for(let y0=Math.max(0,py-1);y0<=Math.min(h-1,py+1);y0++)for(let x0=Math.max(0,px-1);x0<=Math.min(w-1,px+1);x0++)v=Math.max(v,raw[y0*w+x0]*.92);
    s[i*4]=Math.min(255,v*2);s[i*4+3]=255;
  }
  const medianView=surface(w,h),scoreView=surface(w,h);
  medianView.getContext('2d').putImageData(median,0,0);
  scoreView.getContext('2d').putImageData(score,0,0);
  return {src,k,w,h,levels,median:medianView,score:scoreView,width:src.width,height:src.height};
}

function outline(g,region,rect,w,h){
  const X=x=>(x-rect.x)*w/rect.w,Y=y=>(y-rect.y)*h/rect.h;
  g.beginPath();
  if(region.shape==='lasso')region.pts.forEach(([x,y])=>g.lineTo(X(x),Y(y)));
  else{
    const [x,y,bw,bh]=region.box,x0=X(x),y0=Y(y),rw=bw*w/rect.w,rh=bh*h/rect.h;
    if(region.shape==='ellipse')g.ellipse(x0+rw/2,y0+rh/2,rw/2,rh/2,0,0,2*Math.PI);
    else g.rect(x0,y0,rw,rh);
  }
  g.closePath();
}
function regionBox(r){
  if(r.shape!=='lasso')return r.box;
  const xs=r.pts.map(p=>p[0]),ys=r.pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys);
  return [x,y,Math.max(...xs)-x,Math.max(...ys)-y];
}
function regionMask(region,rect,w,h,featherPx){
  const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
  outline(g,region,rect,w,h);g.fillStyle='#000';g.fill();
  const d=g.getImageData(0,0,w,h).data;
  let a=new Float32Array(w*h),any=false;
  for(let i=0;i<a.length;i++)if((a[i]=d[i*4+3]/255))any=true;
  if(!any)return null;
  if(featherPx>=1){a=boxBlur(a,w,h,featherPx/2);a=boxBlur(a,w,h,featherPx/2);}
  return a;
}

// Lấp phần thiếu bằng kim tự tháp trung bình rồi nội suy lên.
function pushPull(v,known,w,h){
  if(w<=2||h<=2){
    let s=0,n=0;
    for(let i=0;i<v.length;i++)if(known[i]){s+=v[i]*known[i];n+=known[i];}
    return v.map((x,i)=>known[i]?x:n?s/n:0);
  }
  const W=(w+1)>>1,H=(h+1)>>1,a=new Float32Array(W*H),b=new Float32Array(W*H);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,j=(y>>1)*W+(x>>1);
    a[j]+=v[i]*known[i];b[j]+=known[i];
  }
  for(let i=0;i<a.length;i++)if(b[i]){a[i]/=b[i];b[i]=1;}
  const low=pushPull(a,b,W,H),out=new Float32Array(v.length);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    if(known[i]){out[i]=v[i];continue;}
    const fx=clamp((x-.5)/2,0,W-1),fy=clamp((y-.5)/2,0,H-1),x0=fx|0,y0=fy|0,x1=Math.min(x0+1,W-1),y1=Math.min(y0+1,H-1),u=fx-x0,t=fy-y0;
    out[i]=(low[y0*W+x0]*(1-u)+low[y0*W+x1]*u)*(1-t)+(low[y1*W+x0]*(1-u)+low[y1*W+x1]*u)*t;
  }
  return out;
}
// Trong vùng khoanh, chỉ chọn điểm lệch hẳn trung vị rộng để giữ phần lành. Nếu không
// tách được vết rõ ràng thì thay cả vùng.
function defectInside(d,hard,w,h,side){
  const n=w*h,y=new Float32Array(n),found=new Float32Array(n),reach=Math.max(3,side*.42),list=new Float32Array(49);
  for(let i=0;i<n;i++)y[i]=lum(d[i*4],d[i*4+1],d[i*4+2]);
  const calm=boxBlur(y,w,h,1);
  let area=0,hits=0;
  for(let py=0,i=0;py<h;py++)for(let px=0;px<w;px++,i++){
    if(hard[i]<.5)continue;
    area++;let q=0;
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)list[q++]=calm[clamp(Math.round(py+a*reach/3),0,h-1)*w+clamp(Math.round(px+b*reach/3),0,w-1)];
    list.sort();
    const mid=list[24],v=calm[i];
    if(Math.max(v-mid-(mid-list[10])*1.2,mid-v-(list[38]-mid)*1.2)>13){found[i]=1;hits++;}
  }
  if(hits<area*.01||hits>area*.62)return hard;
  // Lan theo màu của vết để bắt nốt đoạn nằm vắt qua đường viền vật thể.
  const mean=[0,0,0],queue=[];
  for(let i=0;i<n;i++)if(found[i]){queue.push(i);for(let q=0;q<3;q++)mean[q]+=d[i*4+q]/hits;}
  const near=i=>Math.abs(d[i*4]-mean[0])+Math.abs(d[i*4+1]-mean[1])+Math.abs(d[i*4+2]-mean[2])<75;
  while(queue.length){
    const i=queue.pop(),x=i%w;
    for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&!found[j]&&hard[j]&&near(j)){found[j]=1;queue.push(j);}
  }
  const grown=boxBlur(found,w,h,Math.max(1,Math.round(Math.min(3,side*.05))));
  return grown.map((v,i)=>v>.02&&hard[i]?1:0);
}
// Vá vùng nhỏ: mượn kết cấu bên cạnh khớp viền nhất rồi san chênh lệch theo viền.
function healPatch(src,region){
  const [bx,by,bw,bh]=regionBox(region),W=src.width,H=src.height;
  const gap=Math.max(6,Math.round(Math.max(bw*W,bh*H)*.12));
  const x=Math.max(0,Math.floor(bx*W)-gap),y=Math.max(0,Math.floor(by*H)-gap);
  const rw=Math.min(W,Math.ceil((bx+bw)*W)+gap)-x,rh=Math.min(H,Math.ceil((by+bh)*H)+gap)-y;
  if(rw<4||rh<4)return null;
  const k=Math.min(1,900/Math.max(rw,rh)),w=Math.max(3,Math.round(rw*k)),h=Math.max(3,Math.round(rh*k));
  const grab=(ox,oy)=>{
    const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(src,ox,oy,rw,rh,0,0,w,h);return g.getImageData(0,0,w,h);
  };
  const rect={x:x/W,y:y/H,w:rw/W,h:rh/H},n=w*h;
  const hard=regionMask(region,rect,w,h,0);
  if(!hard)return null;
  const here=grab(x,y),d=here.data,wide=boxBlur(defectInside(d,hard,w,h,Math.min(bw*W,bh*H)*k),w,h,Math.max(1,2*k));
  const known=Float32Array.from(wide,v=>v>.001?0:1);
  if(!known.some(Boolean))return null;
  let best=null,bestCost=Infinity;
  for(const far of [1.02,1.4,2])for(let a=0;a<16;a++){
    const t=a*Math.PI/8,ox=Math.round(x+Math.cos(t)*bw*W*far+Math.sign(Math.cos(t).toFixed(3))*gap*.4);
    const oy=Math.round(y+Math.sin(t)*bh*H*far+Math.sign(Math.sin(t).toFixed(3))*gap*.4);
    if(ox<0||oy<0||ox+rw>W||oy+rh>H)continue;
    const s=grab(ox,oy).data;
    let e=0,e2=0,m=0;
    for(let i=0;i<n;i+=3)if(known[i]){
      const v=lum(d[i*4]-s[i*4],d[i*4+1]-s[i*4+1],d[i*4+2]-s[i*4+2]);e+=v;e2+=v*v;m++;
    }
    const cost=m?e2/m-.6*(e/m)**2:Infinity;
    if(cost<bestCost){bestCost=cost;best=s;}
  }
  // Vết hẹp nối thẳng hai mép và chỉ mượn hạt ảnh, tránh chép lệch đường nét bên cạnh.
  const thin=Math.min(bw*W,bh*H)<.4*Math.max(bw*W,bh*H);
  if(thin&&best){
    const grain=new Float32Array(n);
    for(let i=0;i<n;i++)grain[i]=lum(best[i*4],best[i*4+1],best[i*4+2]);
    const soft=boxBlur(grain,w,h,2),flat=new Float32Array(n*4);
    for(let i=0;i<n;i++)flat[i*4]=flat[i*4+1]=flat[i*4+2]=clamp(grain[i]-soft[i],-14,14);
    best=flat;
  }
  for(let q=0;q<3;q++){
    const diff=new Float32Array(n);
    for(let i=0;i<n;i++)diff[i]=known[i]?d[i*4+q]-(best?best[i*4+q]:0):0;
    const fill=pushPull(diff,known,w,h);
    for(let i=0;i<n;i++)if(!known[i])d[i*4+q]=(best?best[i*4+q]:0)+fill[i];
  }
  for(let i=0;i<n;i++)d[i*4+3]=Math.round(255*Math.min(1,wide[i]*1.6));
  const c=surface(w,h);c.getContext('2d').putImageData(here,0,0);
  return {c,x,y,w:rw,h:rh};
}

function lookup(p,levels){
  const gamma=2**(-p.bright/100),slope=p.contrast>=0?1+p.contrast/70:1+p.contrast/125,f=p.fade/100;
  return levels.map(([lo,hi],q)=>Uint8ClampedArray.from({length:256},(_,v)=>{
    let x=v+(((v-lo)*243/(hi-lo)+6)-v)*f;
    x*=1+(q===0?1:q===2?-1:.12)*p.warm/420;
    x=255*clamp(x/255,0,1)**gamma;
    return (x-128)*slope+128;
  }));
}
// Trả về điểm ảnh mới, mảng đầu vào được giữ nguyên.
function restorePixels(input,w,h,p,fields,levels,unit){
  const n=w*h,out=new Uint8ClampedArray(input.length),r=new Float32Array(n),g=new Float32Array(n),b=new Float32Array(n);
  const lim=50-44*p.repair/100;
  for(let i=0,j=0;i<n;i++,j+=4){
    let m=0;
    if(p.repair)m=clamp((fields.score[j]/2-lim)/(lim*.45+4),0,1)*Math.min(1,.45+p.repair/90);
    r[i]=input[j]+(m?(fields.median[j]-input[j])*m:0);
    g[i]=input[j+1]+(m?(fields.median[j+1]-input[j+1])*m:0);
    b[i]=input[j+2]+(m?(fields.median[j+2]-input[j+2])*m:0);
  }
  let y=new Float32Array(n);
  for(let i=0;i<n;i++)y[i]=lum(r[i],g[i],b[i]);
  if(p.smooth){
    const rad=1.7*unit,eps=(p.smooth*.24)**2,mean=boxBlur(y,w,h,rad);
    let a=boxBlur(y.map(v=>v*v),w,h,rad);
    const c=new Float32Array(n);
    for(let i=0;i<n;i++){
      const v=Math.max(0,a[i]-mean[i]**2);a[i]=v/(v+eps);c[i]=mean[i]*(1-a[i]);
    }
    a=boxBlur(a,w,h,rad);const base=boxBlur(c,w,h,rad),mix=p.smooth/125;
    const cr=new Float32Array(n),cb=new Float32Array(n);
    for(let i=0;i<n;i++){cr[i]=r[i]-y[i];cb[i]=b[i]-y[i];}
    const sr=boxBlur(cr,w,h,rad*1.6),sb=boxBlur(cb,w,h,rad*1.6);
    for(let i=0;i<n;i++){
      const v=a[i]*y[i]+base[i],R=cr[i]+(sr[i]-cr[i])*mix,B=cb[i]+(sb[i]-cb[i])*mix;
      y[i]=v;r[i]=v+R;b[i]=v+B;g[i]=v-(.299*R+.114*B)/.587;
    }
  }
  if(p.sharp){
    const soft=boxBlur(boxBlur(y,w,h,1.1*unit),w,h,1.1*unit),gain=p.sharp/62;
    for(let i=0;i<n;i++){
      const v=y[i]-soft[i],e=clamp(Math.sign(v)*Math.max(0,Math.abs(v)-1.5)*gain,-46,46);
      r[i]+=e;g[i]+=e;b[i]+=e;
    }
  }
  const [lr,lg,lb]=lookup(p,levels),at=v=>v<=0?0:v>=255?255:(v+.5)|0,s=p.sat/100;
  for(let i=0,j=0;i<n;i++,j+=4){
    let R=lr[at(r[i])],G=lg[at(g[i])],B=lb[at(b[i])];
    if(p.tone!=='color'||s!==1){
      const v=lum(R,G,B),t=p.tone==='color'?s:0;
      R=v+(R-v)*t;G=v+(G-v)*t;B=v+(B-v)*t;
      if(p.tone==='sepia'){R=v*1.07+8;G=v*.97+4;B=v*.79;}
    }
    out[j]=R;out[j+1]=G;out[j+2]=B;out[j+3]=input[j+3];
  }
  return out;
}

class RestoreEngine{
  constructor(){this.patches=new Map();this.bases=new WeakMap();}
  base(src){
    if(!this.bases.has(src))this.bases.set(src,analyzeBase(src));
    return this.bases.get(src);
  }
  patch(src,region){
    const base=this.base(src);base.id??=Math.random();
    const key=base.id+JSON.stringify([region.shape,region.box,region.pts]);
    if(!this.patches.has(key)){
      if(this.patches.size>50)this.patches.delete(this.patches.keys().next().value);
      this.patches.set(key,healPatch(src,region));
    }
    return this.patches.get(key);
  }
  // rect theo tỷ lệ 0–1 của ảnh nền.
  draw(src,regions,rect,w,h){
    const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true}),W=src.width,H=src.height;
    g.imageSmoothingQuality='high';
    const sx=w/(rect.w*W),sy=h/(rect.h*H);
    g.setTransform(sx,0,0,sy,-rect.x*W*sx,-rect.y*H*sy);
    g.drawImage(src,0,0);
    for(const r of regions)if(r.type==='heal'&&!r.off){
      const p=this.patch(src,r);if(p)g.drawImage(p.c,p.x,p.y,p.w,p.h);
    }
    return c;
  }
  crop(source,rect,w,h){
    const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
    g.imageSmoothingQuality='high';
    const sx=w/(rect.w*source.width),sy=h/(rect.h*source.height);
    g.setTransform(sx,0,0,sy,-rect.x*source.width*sx,-rect.y*source.height*sy);
    g.drawImage(source,0,0);return g.getImageData(0,0,w,h).data;
  }
  pixels(src,state,rect,w,h,original,matches){
    const base=this.base(src),out=w/(rect.w*src.width),unit=Math.max(.3,out*base.k),long=Math.max(src.width,src.height)*out;
    const input=this.draw(src,state.regions,rect,w,h).getContext('2d').getImageData(0,0,w,h).data;
    const active=state.regions.filter(r=>!r.off);
    const needs=[state.params,...active.filter(r=>r.type==='adjust').map(r=>r.params)].some(p=>p.repair);
    const fields=needs?{median:this.crop(base.median,rect,w,h),score:this.crop(base.score,rect,w,h)}:null;
    const result=restorePixels(input,w,h,state.params,fields,base.levels,unit);
    for(const type of ['adjust','protect'])for(const r of active){
      if(r.type!==type)continue;
      const mask=regionMask(r,rect,w,h,r.feather/100*.03*long);
      if(!mask)continue;
      const top=type==='adjust'?restorePixels(input,w,h,r.params,fields,base.levels,unit):this.crop(original,rect,w,h);
      const fit=type==='protect'&&matches?.get(r);
      for(let i=0,j=0;i<mask.length;i++,j+=4){
        const a=mask[i]*(type==='protect'?r.amount/100:1);
        if(a)for(let q=0;q<3;q++){
          const v=fit?(top[j+q]-fit[q][0])*fit[q][1]+fit[q][2]:top[j+q];
          result[j+q]+=(clamp(v,0,255)-result[j+q])*a;
        }
      }
    }
    return result;
  }
  // Khớp màu vùng ảnh gốc với phần xung quanh của bản đang chỉnh.
  matches(src,state,original){
    const list=new Map();
    for(const r of state.regions)if(r.type==='protect'&&r.match&&!r.off){
      const [x,y,bw,bh]=regionBox(r),rect={x,y,w:Math.max(bw,.002),h:Math.max(bh,.002)};
      const a=this.crop(original,rect,96,96),b=this.pixels(src,{...state,regions:state.regions.filter(v=>v.type!=='protect')},rect,96,96,original);
      const mask=regionMask(r,rect,96,96,0);
      if(!mask)continue;
      const stat=(d,q)=>{
        let s=0,s2=0,n=0;
        for(let i=0;i<mask.length;i++)if(mask[i]>.5){const v=d[i*4+q];s+=v;s2+=v*v;n++;}
        return [s/n,Math.sqrt(Math.max(1,s2/n-(s/n)**2))];
      };
      list.set(r,[0,1,2].map(q=>{const [ma,sa]=stat(a,q),[mb,sb]=stat(b,q);return [ma,clamp(sb/sa,.6,1.6),mb];}));
    }
    return list;
  }
  view(src,state,rect,w,h,original){
    const c=surface(w,h),data=this.pixels(src,state,rect,w,h,original,this.matches(src,state,original));
    c.getContext('2d').putImageData(new ImageData(data,w,h),0,0);
    return c;
  }
  async full(src,state,original,tick=()=>{}){
    const W=src.width,H=src.height,out=surface(W,H),g=out.getContext('2d'),matches=this.matches(src,state,original);
    const base=this.base(src),feather=Math.max(0,...state.regions.map(r=>r.feather||0));
    const pad=Math.ceil(12*base.k+feather/100*.03*Math.max(W,H)*1.1)+4,size=1024;
    const total=Math.ceil(W/size)*Math.ceil(H/size);
    let done=0;
    for(let y=0;y<H;y+=size)for(let x=0;x<W;x+=size){
      tick(++done,total);await new Promise(r=>setTimeout(r,0));
      const x0=Math.max(0,x-pad),y0=Math.max(0,y-pad),x1=Math.min(W,x+size+pad),y1=Math.min(H,y+size+pad),w=x1-x0,h=y1-y0;
      const data=this.pixels(src,state,{x:x0/W,y:y0/H,w:w/W,h:h/H},w,h,original,matches);
      g.putImageData(new ImageData(data,w,h),x0,y0,x-x0,y-y0,Math.min(size,W-x),Math.min(size,H-y));
    }
    return out;
  }
}

// Đo khác biệt điểm ảnh sau khi cân độ sáng. Không phải phép nhận dạng khuôn mặt.
function compareCrops(a,b,w,h){
  const n=w*h;
  const gray=c=>{
    const d=c.getContext('2d').getImageData(0,0,w,h).data,y=new Float32Array(n);
    for(let i=0;i<n;i++)y[i]=lum(d[i*4],d[i*4+1],d[i*4+2]);
    return boxBlur(y,w,h,1);
  };
  const stat=y=>{const m=y.reduce((s,v)=>s+v,0)/n;return [m,Math.sqrt(y.reduce((s,v)=>s+(v-m)**2,0)/n)||1];};
  const A=gray(a),B=gray(b),[ma,sa]=stat(A),[mb,sb]=stat(B),fit=clamp(sa/sb,.4,2.5);
  const map=surface(w,h),g=map.getContext('2d'),img=g.createImageData(w,h);
  let sum=0,changed=0;
  for(let i=0;i<n;i++){
    const d=Math.abs(A[i]-((B[i]-mb)*fit+ma)),t=clamp((d-6)/44,0,1),v=A[i]*.45+90;
    sum+=d;if(d>20)changed++;
    img.data.set([v+(225-v)*t,v+(40-v)*t,v+(60-v)*t,255],i*4);
  }
  g.putImageData(img,0,0);
  return {map,mean:sum/n,changed:changed/n*100,light:mb-ma};
}
