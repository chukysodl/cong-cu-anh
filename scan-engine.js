'use strict';
// Points are normalized in source image coordinates, clockwise in reading order.
const fullPage=()=>[[0,0],[1,0],[1,1],[0,1]];
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const validQuad=p=>p.length===4&&p.every((a,i)=>cross(a,p[(i+1)%4],p[(i+2)%4])>.002);
function quadrilateral(edge){
  edge.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  function half(list){
    const out=[];
    for(const p of list){
      while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();
      out.push(p);
    }
    out.pop();return out;
  }
  const hull=half(edge).concat(half(edge.reverse()));
  while(hull.length>4){
    const loss=hull.map((p,i)=>cross(hull.at(i-1),p,hull[(i+1)%hull.length]));
    hull.splice(loss.indexOf(Math.min(...loss)),1);
  }
  if(hull.length!==4)return null;
  const sums=hull.map(([x,y])=>x+y);
  const at=sums.indexOf(Math.min(...sums));
  const vertices=hull.slice(at).concat(hull.slice(0,at));
  // Intersect fitted side lines to recover corners lost during downsampling.
  const sides=vertices.map(([x,y],i)=>{
    const [u,v]=vertices[(i+1)%4],len=Math.hypot(u-x,v-y);
    const dx=(u-x)/len,dy=(v-y)/len;
    let count=0,X=0,Y=0,XX=0,XY=0;
    for(const [px,py] of edge){
      const a=(px-x)*dx+(py-y)*dy,b=(py-y)*dx-(px-x)*dy;
      if(a<.07*len||a>.93*len||Math.abs(b)>Math.max(4,len*.044))continue;
      X+=a;Y+=b;XX+=a*a;XY+=a*b;count++;
    }
    if(count<10||count*XX-X*X<1)return [x,y,dx,dy];
    const slope=(count*XY-X*Y)/(count*XX-X*X),off=(Y-slope*X)/count;
    return [x-off*dy,y+off*dx,dx-slope*dy,dy+slope*dx];
  });
  return sides.map(([x,y,dx,dy],i)=>{
    const [u,v,du,dv]=sides.at(i-1);
    const t=((u-x)*dv-(v-y)*du)/(dx*dv-dy*du);
    if(!Number.isFinite(t)||Math.abs(t)>24)return vertices[i];
    return [x+t*dx,y+t*dy];
  });
}
function findPaper(src){
  const k=Math.min(1,540/Math.max(src.width,src.height));
  const w=Math.max(2,Math.round(src.width*k)),h=Math.max(2,Math.round(src.height*k)),n=w*h;
  const c=surface(w,h),g=c.getContext('2d');
  g.drawImage(src,0,0,w,h);
  const rgba=g.getImageData(0,0,w,h).data;
  const grey=new Uint8Array(n),rim=[];
  for(let i=0;i<n;i++){
    grey[i]=(rgba[i*4]*77+rgba[i*4+1]*150+rgba[i*4+2]*29)>>8;
    if(i%w<3||i%w>=w-3||i<3*w||i>=n-3*w)rim.push(grey[i]);
  }
  const base=rim.sort((a,b)=>a-b)[rim.length>>1],queue=new Int32Array(n);
  let best=null,score=.04;
  for(const cut of [14,34,64,100,-22,-55]){
    if(base+cut<0||base+cut>255)continue;
    const mask=grey.map(v=>cut>0?v>base+cut:v<base+cut);
    for(let start=0;start<n;start++){
      if(!mask[start])continue;
      let top=1,touch=0;queue[0]=start;mask[start]=0;
      for(let j=0;j<top;j++){
        const i=queue[j],x=i%w;
        if(x===0||x===w-1||i<w||i>=n-w)touch++;
        if(x>0&&mask[i-1]){mask[i-1]=0;queue[top++]=i-1;}
        if(x<w-1&&mask[i+1]){mask[i+1]=0;queue[top++]=i+1;}
        if(mask[i-w]){mask[i-w]=0;queue[top++]=i-w;}
        if(mask[i+w]){mask[i+w]=0;queue[top++]=i+w;}
      }
      if(top<.05*n||touch>(w+h)*.7)continue;
      const lo=new Int32Array(h).fill(w),hi=new Int32Array(h).fill(-1);
      const first=new Int32Array(w).fill(h),last=new Int32Array(w).fill(-1);
      for(let j=0;j<top;j++){
        const x=queue[j]%w,y=Math.floor(queue[j]/w);
        lo[y]=Math.min(lo[y],x);hi[y]=Math.max(hi[y],x);
        first[x]=Math.min(first[x],y);last[x]=Math.max(last[x],y);
      }
      const edge=[];
      for(let y=0;y<h;y++)if(hi[y]>=0)edge.push([lo[y],y],[hi[y],y]);
      for(let x=0;x<w;x++)if(last[x]>=0)edge.push([x,first[x]],[x,last[x]]);
      const quad=quadrilateral(edge);
      if(!quad)continue;
      const q=quad.map(([x,y])=>[clamp(x/(w-1),0,1),clamp(y/(h-1),0,1)]);
      if(!validQuad(q))continue;
      const area=(cross(q[0],q[1],q[2])+cross(q[0],q[2],q[3]))/2;
      const density=top/n/area;
      if(density<.53||density>1.3)continue;
      const quality=area*Math.min(density,1/density)**2*(1-touch/(w+h));
      if(quality>score){score=quality;best=q;}
    }
  }
  return best;
}
function pageRatio(item){
  const {src,corners:p}=item;
  const length=(a,b)=>Math.hypot((a[0]-b[0])*src.width,(a[1]-b[1])*src.height);
  return (length(p[0],p[1])+length(p[2],p[3]))/(length(p[0],p[3])+length(p[1],p[2]));
}
// Inverse projective mapping from output unit square, bilinear source samples.
function flattenPage(item,w,h){
  const {src,corners:p}=item;
  if(!validQuad(p))throw Error('Bốn góc không hợp lệ. Hãy đặt lại vùng giấy.');
  const [a,b,c,d]=p;
  const u=b[0]-c[0],v=d[0]-c[0],t=b[1]-c[1],s=d[1]-c[1],det=u*s-v*t;
  const dx=a[0]-b[0]+c[0]-d[0],dy=a[1]-b[1]+c[1]-d[1];
  const g=(dx*s-v*dy)/det,k=(u*dy-dx*t)/det;
  const A=b[0]*(1+g)-a[0],B=d[0]*(1+k)-a[0],D=b[1]*(1+g)-a[1],E=d[1]*(1+k)-a[1];
  const output=surface(w,h),ctx=output.getContext('2d'),image=ctx.createImageData(w,h),data=image.data;
  const W=src.width,H=src.height;
  const original=src.getContext('2d').getImageData(0,0,W,H).data;
  for(let y=0,i=0;y<h;y++){
    const fy=(y+.5)/h,X=B*fy+a[0],Y=E*fy+a[1],Z=1+k*fy;
    for(let x=0;x<w;x++,i+=4){
      const fx=(x+.5)/w,z=1/(g*fx+Z);
      const sx=clamp((A*fx+X)*z*(W-1),0,W-1.00001),sy=clamp((D*fx+Y)*z*(H-1),0,H-1.00001);
      const l=Math.floor(sx),r=Math.floor(sy),j=(r*W+l)*4,below=j+W*4,rx=sx-l,ry=sy-r;
      for(let ch=0;ch<3;ch++)data[i+ch]=(original[j+ch]*(1-rx)+original[j+4+ch]*rx)*(1-ry)+
        (original[below+ch]*(1-rx)+original[below+4+ch]*rx)*ry;
      data[i+3]=255;
    }
  }
  cleanPaper(data,w,h,item);
  ctx.putImageData(image,0,0);return output;
}
// Estimate background from a bright percentile in overlapping local windows.
// Interpolate estimates across the sheet instead of thresholding the whole scan.
function cleanPaper(data,w,h,{strength,mode,threshold}){
  if(!strength&&mode==='color')return;
  const step=Math.max(12,Math.round(Math.min(w,h)/15));
  const cols=Math.ceil(w/step)+1,rows=Math.ceil(h/step)+1;
  const field=new Float32Array(cols*rows),hist=new Uint32Array(256);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    hist.fill(0);let n=0;
    for(let y=Math.max(0,(j-1)*step);y<Math.min(h,(j+1)*step);y+=2){
      for(let x=Math.max(0,(i-1)*step);x<Math.min(w,(i+1)*step);x+=2){
        const a=(y*w+x)*4;
        hist[(data[a]*77+data[a+1]*150+data[a+2]*29)>>8]++;n++;
      }
    }
    let sum=0,level=255;
    while(level>80&&(sum+=hist[level])<n*.16)level--;
    field[j*cols+i]=level;
  }
  for(let y=0,a=0;y<h;y++){
    const row=Math.floor(y/step),v=y/step-row;
    for(let x=0;x<w;x++,a+=4){
      const col=Math.floor(x/step),u=x/step-col,k=row*cols+col;
      const white=(field[k]*(1-u)+field[k+1]*u)*(1-v)+(field[k+cols]*(1-u)+field[k+cols+1]*u)*v;
      const gain=1+(260/white-1)*strength/100;
      if(mode==='color'){
        for(let j=a;j<a+3;j++)data[j]*=gain;
      }else{
        const grey=(data[a]*.299+data[a+1]*.587+data[a+2]*.114)*gain;
        data[a]=data[a+1]=data[a+2]=mode==='gray'?grey:grey>=threshold?255:0;
      }
    }
  }
}
