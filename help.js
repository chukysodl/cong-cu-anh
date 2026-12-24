'use strict';
// IMG-20. Hướng dẫn từng chức năng. Ví dụ chạy đúng bộ xử lý của công cụ, không phải ảnh dựng sẵn.
const pixels=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height);
function fromPixels(d,w,h){const c=surface(w,h);c.getContext('2d',{willReadFrequently:true}).putImageData(new ImageData(new Uint8ClampedArray(d),w,h),0,0);return c;}
const chance=seed=>()=>(seed=seed*48271%2147483647)/2147483647;
function scene(w=520,h=390,text=true){
  const c=surface(w,h),g=c.getContext('2d',{willReadFrequently:true}),faces=demoPortraits();
  g.drawImage(landscape(1),0,0,w,h);rect(g,'#fff',w*.56,h*.16,w*.37,h*.66,6);g.drawImage(faces[0].src,w*.575,h*.18,w*.34,h*.62);
  if(text){g.fillStyle='#fff8ec';g.font='700 '+Math.round(h*.085)+'px "Segoe UI",Arial,sans-serif';g.fillText('Hè 1998',w*.06,h*.9);}
  const im=pixels(c),r=chance(7);for(let i=0;i<im.data.length;i+=4){const n=(r()+r()-1)*7;for(let q=0;q<3;q++)im.data[i+q]+=n;}g.putImageData(im,0,0);return c;
}
const clone=c=>{const o=surface(c.width,c.height);o.getContext('2d',{willReadFrequently:true}).drawImage(c,0,0);return o;};
const whole={x:0,y:0,w:1,h:1};
const demos={
  noise(){const s=scene(),r=chance(3),im=pixels(s);for(let i=0;i<im.data.length;i+=4)for(let q=0;q<3;q++)im.data[i+q]+=Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r())*20;const a=fromPixels(im.data,s.width,s.height);return [a,fromPixels(denoisePixels(pixels(a).data,s.width,s.height,{amount:55,grain:6}),s.width,s.height)];},
  blur(){const s=scene(),w=s.width,h=s.height,d=pixels(s).data,o=new Uint8ClampedArray(d);for(let q=0;q<3;q++){const f=gaussian(Float32Array.from({length:w*h},(_,i)=>d[i*4+q]),w,h,1.8);for(let i=0;i<w*h;i++)o[i*4+q]=f[i];}return [fromPixels(o,w,h),fromPixels(deblurPixels(o,w,h,{type:'focus',radius:1.8,amount:80,sigma:1}),w,h)];},
  white(){const s=scene(),w=s.width,h=s.height,a=fromPixels(balancePixels(pixels(s).data,w,h,{gains:[1.35,1,.6]}),w,h);return [a,fromPixels(balancePixels(pixels(a).data,w,h,{gains:pointGains(a,.572,.7)}),w,h)];},
  glare(){
    const s=scene(),w=s.width,h=s.height,im=pixels(s);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=.34*Math.exp(-(((x/w-.26)/.13)**2+((y/h-.34)/.17)**2));for(let q=0;q<3;q++){const i=(y*w+x)*4+q;im.data[i]=fromLinear(toLinear[im.data[i]]+t);}}
    const a=fromPixels(im.data,w,h),o=clone(a),p=deglarePatch(a,{shape:'ellipse',box:[0,.02,.52,.66]},100);o.getContext('2d').drawImage(p.c,p.x,p.y);return [a,o];
  },
  async fill(){
    const a=scene(),g=a.getContext('2d'),list=[[[.02,.3],[.2,.34],[.36,.29],[.54,.33]],[[.3,.02],[.33,.45],[.31,.98]]].map(line=>({shape:'lasso',pts:[...line.map(([x,y])=>[x-.009,y-.012]),...line.toReversed().map(([x,y])=>[x+.009,y+.012])]}));
    g.fillStyle='#f6efe0';for(const r of list){outline(g,r,whole,a.width,a.height);g.fill();}
    const o=clone(a);for(const q of groupRegions(list,a)){const p=await fillHole(o,q,[]);if(p)o.getContext('2d').drawImage(p.c,p.x,p.y);}return [a,o];
  },
  restore(){
    const s=scene(520,390,false),w=s.width,h=s.height,g=s.getContext('2d'),r=chance(11),im=pixels(s);
    for(let i=0;i<im.data.length;i+=4){const d=im.data,l=lum(d[i],d[i+1],d[i+2]);d[i]=95+(d[i]*.6+l*.4)*.6;d[i+1]=78+(d[i+1]*.6+l*.4)*.56;d[i+2]=58+(d[i+2]*.6+l*.4)*.46;}
    g.putImageData(im,0,0);for(let i=0;i<70;i++)oval(g,i%2?'#f5ecd6':'#3a2a1e',r()*w,r()*h,.8+r()*1.3);
    g.strokeStyle='#f3e8cf';g.lineWidth=1.4;g.beginPath();g.moveTo(w*.18,0);g.lineTo(w*.22,h);g.stroke();
    const engine=new RestoreEngine();
    return engine.full(s,{base:'x',params:{...neutral,repair:75,fade:80,sharp:15},regions:[]},s,()=>{}).then(o=>[s,o]);
  },
  paper(){
    const s=scene(480,360),c=surface(520,400),g=c.getContext('2d',{willReadFrequently:true}),im=pixels(s).data,corner=[[70,46],[456,82],[430,356],[44,318]];
    rect(g,'#6b4a35',0,0,520,400);for(let i=0;i<40;i++)rect(g,i%2?'#75523b':'#644430',0,i*10,520,5);
    const o=g.getImageData(0,0,520,400);
    for(let v=0;v<1;v+=1/700)for(let u=0;u<1;u+=1/900){const x=(1-v)*((1-u)*corner[0][0]+u*corner[1][0])+v*((1-u)*corner[3][0]+u*corner[2][0]),y=(1-v)*((1-u)*corner[0][1]+u*corner[1][1])+v*((1-u)*corner[3][1]+u*corner[2][1]),i=((v*359|0)*480+(u*479|0))*4,j=((y|0)*520+(x|0))*4,k=1-.45*x/520;for(let q=0;q<3;q++)o.data[j+q]=im[i+q]*k;}
    g.putImageData(o,0,0);
    const flat=flattenPage({src:c,corners:corner.map(([x,y])=>[x/520,y/400]),strength:0,mode:'color'},480,360),f=lightField(flat,'side');
    return [c,fromPixels(relightPixels(pixels(flat).data,480,360,{field:f,amount:90,x0:0,y0:0,W:480,H:360}),480,360)];
  },
  scan(){
    const c=surface(420,520),g=c.getContext('2d',{willReadFrequently:true}),p=[[60,40],[372,70],[350,486],[34,450]];rect(g,'#4b5563',0,0,420,520);
    g.fillStyle='#e9e2cf';g.beginPath();p.forEach(q=>g.lineTo(...q));g.fill();g.save();g.setTransform(.95,.09,-.06,1,72,58);g.fillStyle='#2b2b35';g.font='700 24px Arial';g.fillText('GIẤY MỜI HỌP',44,40);g.font='15px Arial';for(let i=0;i<9;i++)g.fillText(['Kính gửi phụ huynh học sinh','Thời gian: 8 giờ ngày 12','Địa điểm: phòng học số 5','Nội dung: sơ kết học kỳ'][i%4],22,86+i*32);g.restore();
    const q=g.createLinearGradient(0,0,420,0);q.addColorStop(0,'#0000');q.addColorStop(1,'#0006');rect(g,q,0,0,420,520);
    return [c,flattenPage({src:c,corners:p.map(([x,y])=>[x/420,y/520]),strength:80,mode:'color'},420,560)];
  },
  portrait(shade=0,turn=0){const f=demoPortraits()[0].src,c=surface(450,600),g=c.getContext('2d',{willReadFrequently:true});rect(g,'#dbe6ff',0,0,450,600);g.translate(225,600);g.rotate(turn);g.drawImage(f,-225*.9,-600*.9,450*.9,600*.9);g.setTransform(1,0,0,1,0,0);if(shade){const q=g.createLinearGradient(0,0,450,0);q.addColorStop(0,'rgba(18,16,34,.46)');q.addColorStop(1,'rgba(18,16,34,.1)');rect(g,q,0,0,450,600);}return c;},
  light(){const src=demos.portrait(1),p={src,place:{points:null,zoom:100,turn:0,x:0,y:0},light:{shadows:25,exposure:14,side:-44,skinEven:20}};p.tone=skinTone(p);return [src,renderPortrait(p,450,600,{head:68,top:10},{type:'keep'})];},
  matte(){const src=demos.portrait(),p={src,place:{points:null,zoom:100,turn:0,x:0,y:0},light:{}};p.matte=matteOf(src,{});return [src,renderPortrait(p,450,600,{head:68,top:10},{type:'gradient',color:'#2f7fd0',color2:'#9fc4ee'})];},
  align(){
    const a=-.13,src=demos.portrait(0,a),q=(x,y)=>{const X=(x-300)*.675,Y=(y-800)*.675;return [(225+X*Math.cos(a)-Y*Math.sin(a))/450,(600+X*Math.sin(a)+Y*Math.cos(a))/600];};
    const p={src,place:{points:[q(235,355),q(365,355),q(300,94),q(300,556)],zoom:100,turn:0,x:0,y:0},light:{}};p.matte=matteOf(src,{});return [src,renderPortrait(p,450,600,{head:66,top:11},{type:'color',color:'#ffffff'})];
  },
  font(){
    const draw=fix=>{const c=surface(480,250),g=c.getContext('2d');rect(g,'#fdf6ea',0,0,480,250);g.fillStyle='#7a2f3d';g.textAlign='center';['Mừng thầy cô','Tổ ấm ngày Tết'].forEach((s,i)=>{const f='700 54px Georgia,serif';if(fix)g.font=f;else vietFont.raw(g,f);g.fillText(s,240,105+i*78);});return c;};
    return vietFont.replacement('Georgia')?[draw(false),draw(true)]:null;
  }
};
const box=document.getElementById('guides'),groups=[...new Set(toolCatalog.map(t=>t.group))];
async function example(card,t){
  if(card.dataset.done)return;card.dataset.done='1';
  const row=card.querySelector('.sample');
  try{
    const pair=await demos[t.demo]();
    if(!pair){row.textContent='Máy này đã có phông đủ dấu nên không có khác biệt để minh họa.';return;}
    row.replaceChildren(...pair.map((c,i)=>{const f=document.createElement('figure'),n=document.createElement('figcaption');n.textContent=i?'Sau':'Trước';c.setAttribute('role','img');c.setAttribute('aria-label',(i?'Sau: ':'Trước: ')+t.name);f.append(c,n);return f;}));
  }catch{row.textContent='Không dựng được ví dụ trên trình duyệt này.';}
  row.dataset.ready='1';
}
const waiting=[];let busy=false;
async function work(){if(busy)return;busy=true;while(waiting.length){await new Promise(r=>setTimeout(r,20));await example(...waiting.shift());}busy=false;}
const watch=new IntersectionObserver(list=>{for(const e of list)if(e.isIntersecting){watch.unobserve(e.target);waiting.push([e.target,toolCatalog.find(t=>t.id===e.target.id)]);work();}},{rootMargin:'200px'});
for(const g of groups){
  const s=document.createElement('section'),h=document.createElement('h2');s.id='nhom-'+plainText(g).replace(/\s+/g,'-');h.textContent=g;s.append(h);
  for(const t of toolCatalog.filter(t=>t.group===g)){
    const a=document.createElement('article'),title=document.createElement('h3'),p=document.createElement('p'),ol=document.createElement('ol'),link=document.createElement('a');
    a.id=t.id;a.className='panel';title.textContent=t.name;p.textContent=t.short;
    if(t.net){const m=document.createElement('small');m.textContent='Cần mạng lần đầu';title.append(' ',m);}
    ol.append(...t.steps.map(v=>Object.assign(document.createElement('li'),{textContent:v})));link.href=t.href;link.textContent='Mở công cụ';link.className='primary';
    const text=document.createElement('div');text.append(title,p,ol);if(t.note)text.append(Object.assign(document.createElement('p'),{className:'small',textContent:t.note}));text.append(link);a.append(text);
    if(t.demo){const d=document.createElement('div');d.className='sample';d.textContent='Đang dựng ví dụ…';a.append(d);watch.observe(a);}
    s.append(a);
  }
  box.append(s);
  document.getElementById('jump').append(Object.assign(document.createElement('a'),{href:'#'+s.id,textContent:g}));
}
document.getElementById('find').oninput=e=>{
  const q=e.target.value.trim(),hit=new Set(searchTools(q).map(t=>t.id));
  for(const a of box.querySelectorAll('article'))a.hidden=!!q&&!hit.has(a.id);
  for(const s of box.children)s.hidden=!s.querySelector('article:not([hidden])');
};
if(location.hash)document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
