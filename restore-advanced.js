'use strict';
// IMG-17. Phép xử lý nặng, mỗi phép nhận điểm ảnh và trả về điểm ảnh mới. Kết quả luôn thành
// một phiên bản riêng, ảnh gốc không bị ghi. Không phép nào sinh khuôn mặt hoặc nhận dạng.

const toLinear=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const fromLinear=v=>255*(v<=.0031308?Math.max(0,v)*12.92:1.055*Math.min(1,v)**(1/2.4)-.055);

// Ước lượng nhiễu bằng trung vị của toán tử Laplace kép.
function noiseLevel(rgba,w,h){
  const hist=new Uint32Array(2041),Y=i=>lum(rgba[i*4],rgba[i*4+1],rgba[i*4+2]);
  const step=Math.max(1,Math.floor(Math.sqrt(w*h/400000)));
  let n=0;
  for(let y=1;y<h-1;y+=step)for(let x=1;x<w-1;x+=step){
    const i=y*w+x,c=Y(i);
    if(c<6||c>249)continue;
    const v=Math.abs(Y(i-w-1)+Y(i-w+1)+Y(i+w-1)+Y(i+w+1)-2*(Y(i-1)+Y(i+1)+Y(i-w)+Y(i+w))+4*c);
    hist[Math.min(2040,Math.round(v))]++;n++;
  }
  let sum=0,m=0;
  while(m<2040&&(sum+=hist[m])<n/2)m++;
  return m/.6745/6;
}

// Trung bình phi cục bộ, chỉ gộp các mảnh giống nhau nên giữ cạnh tốt hơn làm mờ.
function denoisePixels(input,w,h,{amount=50,grain=12,sigma=0}){
  const n=w*h,y=new Float32Array(n),r=new Float32Array(n),b=new Float32Array(n);
  for(let i=0;i<n;i++){const j=i*4;y[i]=lum(input[j],input[j+1],input[j+2]);r[i]=input[j]-y[i];b[i]=input[j+2]-y[i];}
  const s=Math.max(1.2,sigma||noiseLevel(input,w,h)),h2=(s*(.25+amount/62))**2,base=2*s*s,reach=4;
  const acc=y.slice(),ar=r.slice(),ab=b.slice(),total=new Float32Array(n).fill(1),d=new Float32Array(n);
  for(let dy=0;dy<=reach;dy++)for(let dx=dy?-reach:1;dx<=reach;dx++){
    const x0=Math.max(0,-dx),x1=Math.min(w,w-dx),off=dy*w+dx;
    d.fill(1e5);
    for(let py=0;py<h-dy;py++)for(let i=py*w+x0,e=py*w+x1;i<e;i++)d[i]=(y[i]-y[i+off])**2;
    const near=boxBlur(d,w,h,2);
    for(let py=0;py<h-dy;py++)for(let i=py*w+x0,e=py*w+x1;i<e;i++){
      const v=(near[i]-base)/h2;
      if(v>6)continue;
      const t=v<=0?1:Math.exp(-v),k=i+off;
      acc[i]+=t*y[k];ar[i]+=t*r[k];ab[i]+=t*b[k];total[i]+=t;
      acc[k]+=t*y[i];ar[k]+=t*r[i];ab[k]+=t*b[i];total[k]+=t;
    }
  }
  const out=new Uint8ClampedArray(input.length),keep=grain/100;
  for(let i=0;i<n;i++){
    const j=i*4,v=acc[i]/total[i],Y=v+(y[i]-v)*keep,R=ar[i]/total[i],B=ab[i]/total[i];
    out[j]=Y+R;out[j+2]=Y+B;out[j+1]=Y-(.299*R+.114*B)/.587;out[j+3]=input[j+3];
  }
  return out;
}

function gaussian(src,w,h,sigma){
  // Ba lần trung bình hộp gần đúng Gauss. Bán kính lẻ được trộn từ hai bán kính nguyên.
  const r=(Math.sqrt(4*sigma*sigma+1)-1)/2,lo=Math.floor(r),t=r-lo;
  let a=src;
  for(let q=0;q<3;q++){
    const A=lo?boxBlur(a,w,h,lo):a;
    if(t<.02){a=A;continue;}
    const B=boxBlur(a,w,h,lo+1);a=B.map((v,i)=>A[i]*(1-t)+v*t);
  }
  return a;
}
function smear(src,w,h,length,angle){
  const taps=Math.max(3,Math.round(length)|1),half=(taps-1)/2,cx=Math.cos(angle*Math.PI/180)*length/taps,cy=Math.sin(angle*Math.PI/180)*length/taps,out=new Float32Array(src.length);
  for(let q=-half;q<=half;q++){
    const dx=Math.round(cx*q),dy=Math.round(cy*q);
    for(let y=0,i=0;y<h;y++){const o=clamp(y+dy,0,h-1)*w;for(let x=0;x<w;x++,i++)out[i]+=src[o+clamp(x+dx,0,w-1)];}
  }
  for(let i=0;i<out.length;i++)out[i]/=taps;
  return out;
}
// Giải chập Richardson–Lucy trên độ sáng. Có chặn viền kép và chặn khuếch đại hạt.
function deblurPixels(input,w,h,{type='focus',radius=1.6,length=8,angle=0,amount=70,sigma=0}){
  const n=w*h,y=new Float32Array(n);
  for(let i=0;i<n;i++)y[i]=Math.max(1,lum(input[i*4],input[i*4+1],input[i*4+2]));
  const psf=a=>type==='motion'?smear(a,w,h,length,angle):gaussian(a,w,h,radius);
  let x=y.slice();
  const rounds=Math.round(5+amount/100*17);
  for(let q=0;q<rounds;q++){
    const e=psf(x);
    for(let i=0;i<n;i++)e[i]=y[i]/Math.max(1,e[i]);
    const c=psf(e);
    for(let i=0;i<n;i++)x[i]*=c[i];
  }
  const s=Math.max(1,sigma||noiseLevel(input,w,h)),span=Math.max(2,Math.round(type==='motion'?length*.6:radius*2)),mean=boxBlur(y,w,h,span),sq=boxBlur(y.map(v=>v*v),w,h,span),out=new Uint8ClampedArray(input.length);
  for(let i=0;i<n;i++){
    const v=Math.max(0,sq[i]-mean[i]**2),lim=Math.sqrt(v)*3.2+4,gate=v/(v+(1.6*s)**2);
    const d=clamp((clamp(x[i],mean[i]-lim,mean[i]+lim)-y[i])*gate,-110,110);
    for(let q=0;q<3;q++)out[i*4+q]=input[i*4+q]+d;
    out[i*4+3]=input[i*4+3];
  }
  return out;
}

// Cân trắng: hệ số trên ánh sáng tuyến tính, giữ nguyên độ sáng chung.
function neutralGains(rgb){
  const [r,g,b]=rgb.map(v=>Math.max(1e-4,v)),y=.2126*r+.7152*g+.0722*b;
  return [y/r,y/g,y/b].map(v=>clamp(v,.35,2.8));
}
function autoGains(src){
  const k=Math.min(1,420/Math.max(src.width,src.height)),w=Math.max(1,Math.round(src.width*k)),h=Math.max(1,Math.round(src.height*k)),c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(src,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data;
  // Trung bình chuẩn Minkowski, sau đó dồn dần trọng số về các điểm gần xám sau khi cân.
  let gains=[1,1,1];
  for(let pass=0;pass<6;pass++){
    const sum=[0,0,0];let n=0;
    for(let i=0;i<d.length;i+=4){
      const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);
      if(hi>252||hi<14)continue;
      const c=[0,1,2].map(q=>toLinear[d[i+q]]),m=c.map((v,q)=>v*gains[q]),top=Math.max(...m),low=Math.min(...m),t=pass?1/(1+((top-low)/(top+.02)/.3)**2):1;
      for(let q=0;q<3;q++)sum[q]+=t*c[q]**3;
      n+=t;
    }
    if(!n)break;
    gains=neutralGains(sum.map(v=>Math.cbrt(v/n)));
  }
  return gains;
}
function pointGains(src,x,y,r=4){
  const c=surface(2*r+1,2*r+1),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(src,-Math.round(x*src.width-r),-Math.round(y*src.height-r));
  const d=g.getImageData(0,0,c.width,c.height).data,sum=[0,0,0];
  let n=0;
  for(let i=0;i<d.length;i+=4)if(d[i+3]>200){for(let q=0;q<3;q++)sum[q]+=toLinear[d[i+q]];n++;}
  if(!n)throw Error('Hãy chấm vào bên trong ảnh.');
  const rgb=sum.map(v=>v/n);
  if(Math.max(...rgb)<.01)throw Error('Điểm này quá tối để làm mốc. Chọn chỗ xám hoặc trắng.');
  if(Math.min(...rgb)>.97)throw Error('Điểm này đã cháy trắng nên không còn thông tin màu. Chọn chỗ xám hơn.');
  return neutralGains(rgb);
}
function balancePixels(input,w,h,{gains,amount=100}){
  const out=new Uint8ClampedArray(input.length),t=amount/100;
  const maps=gains.map(v=>Uint8ClampedArray.from({length:256},(_,i)=>i+(fromLinear(toLinear[i]*v)-i)*t));
  for(let i=0;i<input.length;i+=4){for(let q=0;q<3;q++)out[i+q]=maps[q][input[i+q]];out[i+3]=input[i+3];}
  return out;
}

// Ánh sáng lệch khi chụp lại: khớp mặt bậc hai vào log độ sáng, bỏ dần điểm lệch nhiều.
const lightTerms={side:[1,3],vertical:[2,4],corner:[3,4],all:[1,2,3,4,5]};
function lightField(src,direction='all'){
  const k=Math.min(1,160/Math.max(src.width,src.height)),w=Math.max(4,Math.round(src.width*k)),h=Math.max(4,Math.round(src.height*k)),c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,rows=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,v=lum(d[i],d[i+1],d[i+2]);
    if(v<10)continue;
    const X=x/(w-1)*2-1,Y=y/(h-1)*2-1;
    rows.push([[1,X,Y,X*X,Y*Y,X*Y],Math.log(v),1]);
  }
  let a=[0,0,0,0,0,0];
  for(let pass=0;pass<7&&rows.length>30;pass++){
    const m=Array.from({length:6},()=>new Float64Array(7));
    for(const [f,v,t] of rows)for(let p=0;p<6;p++){for(let q=0;q<6;q++)m[p][q]+=t*f[p]*f[q];m[p][6]+=t*f[p]*v;}
    for(let p=0;p<6;p++){
      m[p][p]+=1e-6;
      for(let q=p+1;q<6;q++){const z=m[q][p]/m[p][p];for(let r=p;r<7;r++)m[q][r]-=z*m[p][r];}
    }
    for(let p=5;p>=0;p--){let s=m[p][6];for(let q=p+1;q<6;q++)s-=m[p][q]*a[q];a[p]=s/m[p][p];}
    for(const row of rows){const e=row[1]-row[0].reduce((s,v,i)=>s+v*a[i],0);row[2]=1/(1+(e/.16)**2);}
  }
  for(let i=1;i<6;i++)if(!lightTerms[direction].includes(i))a[i]=0;
  const at=(x,y)=>{const X=x*2-1,Y=y*2-1;return a[1]*X+a[2]*Y+a[3]*X*X+a[4]*Y*Y+a[5]*X*Y;};
  let mean=0;for(let i=0;i<81;i++)mean+=at((i%9)/8,((i/9)|0)/8)/81;
  return (x,y)=>clamp(Math.exp(mean-at(x,y)),.5,2);
}
function relightPixels(input,w,h,{field,amount=60,x0,y0,W,H}){
  const out=new Uint8ClampedArray(input.length),t=amount/100;
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const k=field((x+x0)/W,(y+y0)/H)**t;
    for(let q=0;q<3;q++){const v=input[i+q]*k;out[i+q]=v>235?235+20*(1-Math.exp(-(v-235)/20)):v;}
    out[i+3]=input[i+3];
  }
  return out;
}

// Phản sáng cộng thêm ánh sáng lên ảnh. Ước lượng lớp sáng rộng trong vùng khoanh rồi trừ
// đi trên thang tuyến tính. Chỗ cháy trắng không còn dữ liệu, chỉ báo lại cho người dùng.
function slideMin(v,w,h,r){
  const pass=(src,n,step,lines,jump)=>{const out=new Float32Array(src.length),q=new Int32Array(n);for(let l=0;l<lines;l++){let a=0,b=0;const o=l*jump;for(let i=0;i<n+r;i++){if(i<n){const x=src[o+i*step];while(b>a&&src[o+q[b-1]*step]>=x)b--;q[b++]=i;}if(i>=r){while(q[a]<i-2*r)a++;out[o+(i-r)*step]=src[o+q[a]*step];}}}return out;};
  return pass(pass(v,w,1,h,w),h,w,w,1);
}
function darkVeil(d,known,w,h,r){
  const n=w*h,low=new Float32Array(n);for(let i=0;i<n;i++)low[i]=toLinear[Math.min(d[i*4],d[i*4+1],d[i*4+2])];
  const dark=boxBlur(slideMin(low,w,h,r),w,h,r),wide=boxBlur(known,w,h,r),far=known.map((v,i)=>v&&wide[i]>.6?1:0),base=pushPull(dark,far.some(Boolean)?far:known,w,h);
  return dark.map((v,i)=>known[i]?0:Math.max(0,v-base[i]));
}
function deglarePatch(src,region,amount){
  const [bx,by,bw,bh]=regionBox(region),W=src.width,H=src.height,gap=Math.max(12,Math.round(Math.max(bw*W,bh*H)*.35));
  const x=Math.max(0,Math.floor(bx*W)-gap),y=Math.max(0,Math.floor(by*H)-gap),rw=Math.min(W,Math.ceil((bx+bw)*W)+gap)-x,rh=Math.min(H,Math.ceil((by+bh)*H)+gap)-y;
  if(rw<6||rh<6)return null;
  const k=Math.min(1,420/Math.max(rw,rh)),w=Math.max(4,Math.round(rw*k)),h=Math.max(4,Math.round(rh*k)),rect={x:x/W,y:y/H,w:rw/W,h:rh/H},n=w*h;
  const small=surface(w,h),g=small.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,x,y,rw,rh,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,hard=regionMask(region,rect,w,h,0);
  if(!hard)return null;
  const known=Float32Array.from(hard,v=>v>.02?0:1);
  if(!known.some(Boolean))return null;
  // Lóa biến thiên êm, mép vật thể thì gắt. Bỏ độ dốc êm trong vùng, giữ độ dốc ở mép rồi
  // giải phương trình Poisson với viền ngoài làm mốc để có độ sáng khi không lóa.
  const reach=Math.max(2,Math.round(Math.min(bw*W,bh*H)*k*.06)),lin=new Float32Array(n);
  for(let i=0;i<n;i++)lin[i]=(toLinear[d[i*4]]+toLinear[d[i*4+1]]+toLinear[d[i*4+2]])/3;
  const calm=boxBlur(boxBlur(lin,w,h,1),w,h,1),sharp=new Float32Array(n),limit=.016;
  for(let i=0;i<n;i++){const px=i%w<w-1?Math.abs(calm[i+1]-calm[i]):0,py=i<n-w?Math.abs(calm[i+w]-calm[i]):0;if(Math.max(px,py)>limit)sharp[i]=1;}
  const near=boxBlur(sharp,w,h,3),gx=new Float32Array(n),gy=new Float32Array(n);
  for(let i=0;i<n;i++){
    const free=near[i]<1e-4;
    gx[i]=i%w<w-1&&!(free&&(!known[i]||!known[i+1]))?calm[i+1]-calm[i]:0;
    gy[i]=i<n-w&&!(free&&(!known[i]||!known[i+w]))?calm[i+w]-calm[i]:0;
  }
  const base=pushPull(calm,known,w,h),inner=[];
  for(let i=0;i<n;i++)if(!known[i])inner.push(i);
  for(let q=0;q<420;q++){
    let move=0;
    for(let z=0;z<inner.length;z++){
      const i=inner[q&1?inner.length-1-z:z],x=i%w;let sum=0,c=0;
      if(x){sum+=base[i-1]+gx[i-1];c++;}if(x<w-1){sum+=base[i+1]-gx[i];c++;}
      if(i>=w){sum+=base[i-w]+gy[i-w];c++;}if(i<n-w){sum+=base[i+w]-gy[i];c++;}
      const v=(sum/c-base[i])*1.86;base[i]+=v;move=Math.max(move,Math.abs(v));
    }
    if(move<2e-5)break;
  }
  // Màu mốc cho điểm có kênh đã chạm trần: nội suy từ phần không lóa quanh vùng.
  const tint=[0,1,2].map(q=>boxBlur(pushPull(Float32Array.from({length:n},(_,i)=>toLinear[d[i*4+q]]),known,w,h),w,h,reach));
  // Ánh phản chiếu gần như trắng nên ba kênh dùng chung một lớp sáng êm.
  const poisson=calm.map((v,i)=>known[i]?0:Math.max(0,v-base[i]));
  // Chỗ nhiều chi tiết thì khó tách độ dốc. Lớp sáng phủ cũng nâng điểm tối nhất quanh mỗi vị trí,
  // nên so điểm tối nhất đó với phần ngoài vùng.
  const veil=darkVeil(d,known,w,h,Math.max(3,Math.round(Math.min(w,h)*.045)));
  const both=poisson.map((v,i)=>known[i]?0:Math.max(v,veil[i]));
  const shared=boxBlur(boxBlur(both,w,h,reach),w,h,Math.max(1,reach>>1));
  const up=surface(w,h),ug=up.getContext('2d'),img=ug.createImageData(w,h);
  for(let i=0;i<n;i++){const v=clamp(shared[i]*amount/100,0,1)*65535;img.data[i*4]=v>>8;img.data[i*4+1]=v&255;img.data[i*4+3]=255;}
  const c=surface(rw,rh),cg=c.getContext('2d',{willReadFrequently:true});cg.drawImage(src,x,y,rw,rh,0,0,rw,rh);
  const full=cg.getImageData(0,0,rw,rh),p=full.data,inside=regionMask(region,rect,rw,rh,0);
  let area=0,blown=0;
  for(let py=0,i=0;py<rh;py++){
    const fy=clamp((py+.5)*h/rh-.5,0,h-1),y0=fy|0,y1=Math.min(h-1,y0+1),v=fy-y0;
    for(let px=0;px<rw;px++,i++){
      const fx=clamp((px+.5)*w/rw-.5,0,w-1),a=fx|0,b=Math.min(w-1,a+1),u=fx-a;
      const at=q=>(img.data[q*4]*256+img.data[q*4+1])/65535,s=(at(y0*w+a)*(1-u)+at(y0*w+b)*u)*(1-v)+(at(y1*w+a)*(1-u)+at(y1*w+b)*u)*v;
      if(inside[i]>.5){area++;if(Math.min(p[i*4],p[i*4+1],p[i*4+2])>=250)blown++;}
      if(s>.0004){
        const top=Math.max(p[i*4],p[i*4+1],p[i*4+2]),clip=clamp((top-243)/11,0,1)*clamp(s/.07,0,1),z=y0*w+a,mean=(tint[0][z]+tint[1][z]+tint[2][z])/3+1e-4;
        for(let q=0;q<3;q++){const o=toLinear[p[i*4+q]],v=Math.max(o-s,o*.06);p[i*4+q]=fromLinear(v+(base[z]*tint[q][z]/mean-v)*clip);}
      }
    }
  }
  cg.putImageData(full,0,0);
  return {c,x,y,blown,area};
}
// Gợi ý vùng lóa: mảng sáng, nhạt màu, sáng hơn hẳn xung quanh. Người dùng duyệt lại.
function findGlare(src){
  const k=Math.min(1,360/Math.max(src.width,src.height)),w=Math.max(4,Math.round(src.width*k)),h=Math.max(4,Math.round(src.height*k)),c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true}),n=w*h;
  g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,y=new Float32Array(n);
  for(let i=0;i<n;i++)y[i]=lum(d[i*4],d[i*4+1],d[i*4+2]);
  const calm=boxBlur(y,w,h,2),wide=boxBlur(boxBlur(y,w,h,Math.round(w*.12)),w,h,Math.round(w*.12)),mask=new Uint8Array(n),list=[];
  for(let i=0;i<n;i++){const hi=Math.max(d[i*4],d[i*4+1],d[i*4+2]),lo=Math.min(d[i*4],d[i*4+1],d[i*4+2]);mask[i]=calm[i]>205&&calm[i]>wide[i]+28&&hi-lo<46?1:0;}
  for(let s=0;s<n;s++)if(mask[s]){
    const q=[s];mask[s]=0;let x0=w,x1=0,y0=h,y1=0,m=0;
    while(q.length){
      const i=q.pop(),x=i%w,Y=(i/w)|0;m++;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,Y);y1=Math.max(y1,Y);
      for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&mask[j]){mask[j]=0;q.push(j);}
    }
    if(m>n*.0015&&m<n*.35){
      const W=(x1-x0+1)*1.9/w,H=(y1-y0+1)*1.9/h,cx=(x0+x1+1)/2/w,cy=(y0+y1+1)/2/h,bx=clamp(cx-W/2,0,1),by=clamp(cy-H/2,0,1);
      list.push({m,shape:'ellipse',box:[bx,by,Math.min(1,cx+W/2)-bx,Math.min(1,cy+H/2)-by].map(v=>+v.toFixed(5))});
    }
  }
  return list.sort((a,b)=>b.m-a.m).slice(0,6).map(({m,...r})=>r);
}

// Lấp vùng hỏng theo mặt nạ bằng PatchMatch nhiều tầng. Chỉ chép kết cấu có sẵn trong ảnh.
async function fillHole(src,regions,avoid,tick=()=>{}){
  const W=src.width,H=src.height,boxes=regions.map(regionBox);
  const bx=Math.min(...boxes.map(b=>b[0])),by=Math.min(...boxes.map(b=>b[1])),ex=Math.max(...boxes.map(b=>b[0]+b[2])),ey=Math.max(...boxes.map(b=>b[1]+b[3]));
  const gap=Math.round(Math.max(48,Math.max((ex-bx)*W,(ey-by)*H)*.9));
  const x=Math.max(0,Math.floor(bx*W)-gap),y=Math.max(0,Math.floor(by*H)-gap),rw=Math.min(W,Math.ceil(ex*W)+gap)-x,rh=Math.min(H,Math.ceil(ey*H)+gap)-y;
  const k=Math.min(1,560/Math.max(rw,rh)),w=Math.max(16,Math.round(rw*k)),h=Math.max(16,Math.round(rh*k)),rect={x:x/W,y:y/H,w:rw/W,h:rh/H};
  const union=(list,w,h)=>{const m=new Float32Array(w*h);for(const r of list){const a=regionMask(r,rect,w,h,0);if(a)for(let i=0;i<m.length;i++)m[i]=Math.max(m[i],a[i]);}return m;};
  const sharp=surface(rw,rh),sg=sharp.getContext('2d',{willReadFrequently:true});sg.drawImage(src,x,y,rw,rh,0,0,rw,rh);
  const small=surface(w,h),g=small.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(sharp,0,0,w,h);
  const d=g.getImageData(0,0,w,h).data,hole0=boxBlur(union(regions,w,h),w,h,1).map(v=>v>.02?1:0),ban0=avoid.length?union(avoid,w,h):new Float32Array(w*h);
  if(!hole0.some(Boolean))return null;
  if(hole0.reduce((s,v)=>s+v,0)>w*h*.72)throw Error('Vùng đánh dấu quá lớn so với phần ảnh còn lại nên không đủ chất liệu để vá.');
  // Kim tự tháp chỉ gộp điểm lành.
  const levels=[{w,h,hole:hole0,ban:ban0,rgb:[0,1,2].map(q=>Float32Array.from({length:w*h},(_,i)=>d[i*4+q]))}];
  while(Math.min(levels[0].w,levels[0].h)>42&&levels.length<6){
    const a=levels[0],lw=a.w>>1,lh=a.h>>1,m=lw*lh,b={w:lw,h:lh,hole:new Float32Array(m),ban:new Float32Array(m),rgb:[0,1,2].map(()=>new Float32Array(m))};
    for(let Y=0,j=0;Y<lh;Y++)for(let X=0;X<lw;X++,j++){
      let c=0;
      for(const i of [2*Y*a.w+2*X,2*Y*a.w+2*X+1,(2*Y+1)*a.w+2*X,(2*Y+1)*a.w+2*X+1]){
        if(a.ban[i]>.5)b.ban[j]=1;
        if(!a.hole[i]){c++;for(let q=0;q<3;q++)b.rgb[q][j]+=a.rgb[q][i];}
      }
      if(c)for(let q=0;q<3;q++)b.rgb[q][j]/=c;
      b.hole[j]=c<2?1:0;
    }
    levels.unshift(b);
  }
  let seed=20261224;const rnd=()=>(seed=(seed*48271)%2147483647)/2147483647;
  let field=null;
  for(const [index,a] of levels.entries()){
    tick(index+1,levels.length);await new Promise(r=>setTimeout(r,0));
    const {w,h,hole,ban,rgb}=a,n=w*h,R=3,ok=new Uint8Array(n),need=[];
    const bad=boxBlur(hole.map((v,i)=>v||ban[i]>.5?1:0),w,h,R),touch=boxBlur(hole,w,h,R);
    let sources=0;
    for(let i=0;i<n;i++){
      const X=i%w,Y=(i/w)|0;
      if(bad[i]<1e-6&&X>=R&&Y>=R&&X<w-R&&Y<h-R){ok[i]=1;sources++;}
      if(touch[i]>1e-6)need.push(i);
    }
    if(!sources){if(index===levels.length-1)throw Error('Không đủ phần ảnh lành quanh vùng này để vá.');field=null;continue;}
    const pool=new Int32Array(sources);for(let i=0,j=0;i<n;i++)if(ok[i])pool[j++]=i;
    const nn=new Int32Array(n).fill(-1),cost=new Float32Array(n),known=hole.map(v=>v?0:1);
    if(field){
      for(const i of need){
        const X=i%w,Y=(i/w)|0,o=Math.min(field.h-1,Y>>1)*field.w+Math.min(field.w-1,X>>1),s=field.nn[o];
        if(s>=0){const sx=(s%field.w)*2+(X&1),sy=((s/field.w)|0)*2+(Y&1),t=sy*w+sx;if(sx<w&&sy<h&&ok[t])nn[i]=t;}
      }
    }
    for(const i of need)if(nn[i]<0)nn[i]=pool[(rnd()*sources)|0];
    // Khởi tạo màu: tầng thô nhất nội suy, tầng sau chép theo ánh xạ tầng trước.
    if(field)for(const i of need)if(hole[i])for(let q=0;q<3;q++)rgb[q][i]=rgb[q][nn[i]];
    if(!field)for(let q=0;q<3;q++)rgb[q]=pushPull(rgb[q],known,w,h);
    const [r,gr,b]=rgb;
    const dist=(i,s,limit)=>{
      const X=i%w,Y=(i/w)|0;let sum=0,c=0;
      for(let dy=-R;dy<=R;dy++){
        const yy=Y+dy;if(yy<0||yy>=h)continue;
        for(let dx=-R;dx<=R;dx++){
          const xx=X+dx;if(xx<0||xx>=w)continue;
          const p=yy*w+xx,t=s+dy*w+dx,m=known[p]?1:.45;
          sum+=m*((r[p]-r[t])**2+(gr[p]-gr[t])**2+(b[p]-b[t])**2);c+=m;
        }
        if(sum>limit*49)return Infinity;
      }
      return sum/c;
    };
    const rounds=index===levels.length-1?3:5;
    for(let em=0;em<rounds;em++){
      for(const i of need)cost[i]=dist(i,nn[i],Infinity);
      for(let pass=0;pass<4;pass++){
        const back=pass&1,sx=back?1:-1,len=need.length;
        for(let z=0;z<len;z++){
          const i=need[back?len-1-z:z],X=i%w;
          const attempt=s=>{if(s>=0&&s<n&&ok[s]&&s!==nn[i]){const c=dist(i,s,cost[i]);if(c<cost[i]){cost[i]=c;nn[i]=s;}}};
          if(X+sx>=0&&X+sx<w&&nn[i+sx]>=0)attempt(nn[i+sx]-sx);
          const v=i+sx*w;if(v>=0&&v<n&&nn[v]>=0)attempt(nn[v]-sx*w);
          for(let rad=Math.max(w,h);rad>1;rad*=.45){
            const cx=nn[i]%w+Math.round((rnd()*2-1)*rad),cy=((nn[i]/w)|0)+Math.round((rnd()*2-1)*rad);
            if(cx>=0&&cy>=0&&cx<w&&cy<h)attempt(cy*w+cx);
          }
        }
        if(need.length*levels.length>60000)await new Promise(r=>setTimeout(r,0)),tick(index+1,levels.length);
      }
      const acc=[0,1,2].map(()=>new Float32Array(n)),weight=new Float32Array(n);
      const mid=need.map(i=>cost[i]).sort((p,q)=>p-q)[Math.floor(need.length*.75)]+4;
      for(const i of need){
        const X=i%w,Y=(i/w)|0,s=nn[i],t=Math.exp(-cost[i]/(2*mid));
        for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){
          const xx=X+dx,yy=Y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;
          const p=yy*w+xx;if(!hole[p])continue;
          const u=t*(dx||dy?1:3),o=s+dy*w+dx;
          for(let q=0;q<3;q++)acc[q][p]+=rgb[q][o]*u;weight[p]+=u;
        }
      }
      for(let i=0;i<n;i++)if(hole[i]&&weight[i])for(let q=0;q<3;q++)rgb[q][i]=acc[q][i]/weight[i];
    }
    field={w,h,nn};
  }
  // Dựng lại ở độ phân giải gốc. Khi có thu nhỏ, cộng thêm chi tiết mịn từ vị trí nguồn.
  const top=levels.at(-1),full=sg.getImageData(0,0,rw,rh),p=full.data,orig=p.slice(),fine=boxBlur(union(regions,rw,rh),rw,rh,Math.max(1,1/k)),n=w*h;
  const at=(a,fx,fy)=>{const X=clamp(fx,0,w-1),Y=clamp(fy,0,h-1),x0=X|0,y0=Y|0,x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=X-x0,v=Y-y0;return (a[y0*w+x0]*(1-u)+a[y0*w+x1]*u)*(1-v)+(a[y1*w+x0]*(1-u)+a[y1*w+x1]*u)*v;};
  for(let py=0,i=0;py<rh;py++)for(let px=0;px<rw;px++,i++){
    const m=Math.min(1,fine[i]*1.6);
    if(m<.004)continue;
    const fx=(px+.5)*k-.5,fy=(py+.5)*k-.5,near=clamp(Math.round(fy),0,h-1)*w+clamp(Math.round(fx),0,w-1),s=field.nn[near];
    let ox=-1,oy=-1;
    if(k<1&&s>=0){ox=clamp(Math.round(px+((s%w)-(near%w))/k),0,rw-1);oy=clamp(Math.round(py+(((s/w)|0)-((near/w)|0))/k),0,rh-1);if(fine[oy*rw+ox]>.004)ox=-1;}
    for(let q=0;q<3;q++){
      let v=at(top.rgb[q],fx,fy);
      if(ox>=0){const o=(oy*rw+ox)*4+q;v+=clamp(orig[o]-at(top.rgb[q],(ox+.5)*k-.5,(oy+.5)*k-.5),-36,36);}
      p[i*4+q]=orig[i*4+q]*(1-m)+v*m;
    }
  }
  sg.putImageData(full,0,0);
  return {c:sharp,x,y};
}
// Các vùng gần nhau vá chung, xa nhau vá riêng để không mượn chất liệu lạc chỗ.
function groupRegions(regions,src){
  const groups=[];
  for(const r of regions){
    const [x,y,w,h]=regionBox(r),m=24/Math.max(src.width,src.height)+Math.max(w,h)*.15,box=[x-m,y-m,x+w+m,y+h+m];
    const hits=groups.filter(g=>box[0]<g.box[2]&&box[2]>g.box[0]&&box[1]<g.box[3]&&box[3]>g.box[1]);
    const merged={list:[r],box};
    for(const g of hits){groups.splice(groups.indexOf(g),1);merged.list.push(...g.list);merged.box=[Math.min(merged.box[0],g.box[0]),Math.min(merged.box[1],g.box[1]),Math.max(merged.box[2],g.box[2]),Math.max(merged.box[3],g.box[3])];}
    groups.push(merged);
  }
  return groups.map(g=>g.list);
}

// Chạy một phép theo mảnh có lề chồng để không lộ đường nối và dừng được giữa chừng.
async function byTiles(src,pad,fn,tick=()=>{}){
  const W=src.width,H=src.height,out=surface(W,H),g=out.getContext('2d'),read=surface(1,1),size=768,total=Math.ceil(W/size)*Math.ceil(H/size);
  let done=0;
  for(let y=0;y<H;y+=size)for(let x=0;x<W;x+=size){
    tick(++done,total);await new Promise(r=>setTimeout(r,0));
    const x0=Math.max(0,x-pad),y0=Math.max(0,y-pad),w=Math.min(W,x+size+pad)-x0,h=Math.min(H,y+size+pad)-y0;
    read.width=w;read.height=h;
    const q=read.getContext('2d',{willReadFrequently:true});q.drawImage(src,x0,y0,w,h,0,0,w,h);
    const data=fn(q.getImageData(0,0,w,h).data,w,h,x0,y0);
    g.putImageData(new ImageData(data,w,h),x0,y0,x-x0,y-y0,Math.min(size,W-x),Math.min(size,H-y));
  }
  return out;
}
function noiseOf(src){
  const w=Math.min(src.width,1600),h=Math.min(src.height,1600),c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(src,-Math.round((src.width-w)/2),-Math.round((src.height-h)/2));
  return noiseLevel(g.getImageData(0,0,w,h).data,w,h);
}
// Đặt lại điểm ảnh của bản trước trong các vùng cần giữ, ví dụ khuôn mặt.
function keepRegions(before,after,regions){
  if(!regions.length)return after;
  const W=before.width,H=before.height,g=after.getContext('2d');
  for(const r of regions){
    const [x,y,w,h]=regionBox(r),f=Math.max(3,Math.round(Math.min(w*W,h*H)*.05)),x0=Math.max(0,Math.floor(x*W)-2*f),y0=Math.max(0,Math.floor(y*H)-2*f),rw=Math.min(W,Math.ceil((x+w)*W)+2*f)-x0,rh=Math.min(H,Math.ceil((y+h)*H)+2*f)-y0;
    if(rw<1||rh<1)continue;
    // Viền mềm nằm ngoài khung để bên trong trùng tuyệt đối với bản trước.
    const grown={shape:'ellipse',box:[x-f/W,y-f/H,w+2*f/W,h+2*f/H]},m=regionMask(r.shape==='ellipse'?grown:r,{x:x0/W,y:y0/H,w:rw/W,h:rh/H},rw,rh,f);
    if(!m)continue;
    const c=surface(rw,rh),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(before,x0,y0,rw,rh,0,0,rw,rh);
    const a=q.getImageData(0,0,rw,rh).data,to=g.getImageData(x0,y0,rw,rh),b=to.data;
    for(let i=0;i<m.length;i++){const t=m[i]>.985?1:m[i];if(t)for(let u=0;u<3;u++)b[i*4+u]=b[i*4+u]*(1-t)+a[i*4+u]*t;}
    g.putImageData(to,x0,y0);
  }
  return after;
}
