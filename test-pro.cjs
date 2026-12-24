// IMG-17, IMG-19, IMG-20. Ảnh thử đều là ảnh tổng hợp có đáp án. IMG-18 có bộ thử riêng với
// ComfyUI thật ở test-comfy-real.cjs, bộ này không kết luận gì về AI.
//   node test-pro.cjs chrome|msedge ../work [restore|portrait|hub|pages] [thư mục đã giải nén]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW||'playwright');
const channel=process.argv[2]||'chrome',out=path.join(path.resolve(process.argv[3]||'.'),'pro-'+channel),only=process.argv[4],root=path.resolve(process.argv[5]||__dirname);
fs.mkdirSync(out,{recursive:true});
const url=f=>pathToFileURL(path.join(root,f.split(/[#?]/)[0])).href+(/[#?].*/.exec(f)?.[0]||'');
const ok=s=>console.log('PASS '+s);
const tools=p=>({
  ready:()=>p.locator('#wait').waitFor({state:'hidden',timeout:90000}),click:s=>p.locator(s).click(),ev:(f,a)=>p.evaluate(f,a),
  async save(s,name){const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),p.locator(s).click()]);const f=path.join(out,name||d.suggestedFilename());await d.saveAs(f);return f;}
});
const parts={
  async restore(p){
    const {ready,click,ev,save}=tools(p);
    await p.goto(url('restore.html#nang-cao'));
    // Thuật toán so với đáp án.
    const m=await ev(async()=>{
      const w=420,h=320,W=w*h,s=surface(w,h),g=s.getContext('2d',{willReadFrequently:true});g.drawImage(landscape(1),0,0,w,h);g.drawImage(demoPortraits()[0].src,250,60,150,200);
      const px=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data,A=px(s),mk=d=>{const c=surface(w,h);c.getContext('2d',{willReadFrequently:true}).putImageData(new ImageData(new Uint8ClampedArray(d),w,h),0,0);return c;};
      const err=(d,mask,A0=A)=>{let e=0,n=0;for(let i=0;i<W;i++)if(!mask||mask[i]>.5)for(let q=0;q<3;q++){e+=(d[i*4+q]-A0[i*4+q])**2;n++;}return Math.sqrt(e/n);};
      let z=5;const r=()=>(z=z*48271%2147483647)/2147483647,o={};
      const noisy=new Uint8ClampedArray(A);for(let i=0;i<W*4;i++)if(i%4<3)noisy[i]=A[i]+Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.283*r())*15;
      o.noise=[err(noisy),err(denoisePixels(noisy,w,h,{amount:50,grain:0}))];
      const bl=new Uint8ClampedArray(A);for(let q=0;q<3;q++){const f=gaussian(Float32Array.from({length:W},(_,i)=>A[i*4+q]),w,h,1.6);for(let i=0;i<W;i++)bl[i*4+q]=f[i];}
      o.blur=[err(bl),err(deblurPixels(bl,w,h,{type:'focus',radius:1.6,amount:60,sigma:1}))];
      const cast=balancePixels(A,w,h,{gains:[1.3,1,.65]}),pt=pointGains(mk(cast),255/w,65/h);o.white=[err(cast),0];
      const gray=surface(w,h),gg=gray.getContext('2d',{willReadFrequently:true});rect(gg,'#c8c8c8',0,0,w,h);const c2=balancePixels(px(gray),w,h,{gains:[1.3,1,.65]}),f2=balancePixels(c2,w,h,{gains:pointGains(mk(c2),.5,.5)});o.gray=[...f2.slice(0,3)];
      const B=A.map((v,i)=>i%4<3?v*.62:v),gl=new Uint8ClampedArray(B);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=.3*Math.exp(-(((x-110)/50)**2+((y-90)/45)**2));for(let q=0;q<3;q++){const i=(y*w+x)*4+q;gl[i]=fromLinear(toLinear[gl[i]]+t);}}
      const reg={shape:'ellipse',box:[0,0,.55,.62]},all={x:0,y:0,w:1,h:1},mask=regionMask(reg,all,w,h,0),gc=mk(gl),fixed=mk(gl),q=deglarePatch(gc,reg,100);fixed.getContext('2d').drawImage(q.c,q.x,q.y);o.glare=[err(gl,mask,B),err(px(fixed),mask,B)];
      const hole=mk(A),hg=hole.getContext('2d'),line=strokeShape([[.05,.3],[.3,.35],[.55,.31]],.014,hole);hg.fillStyle='#f6efe0';outline(hg,line,all,w,h);hg.fill();const hm=regionMask(line,all,w,h,0),bad=px(hole),fc=mk(bad),u=await fillHole(hole,[line],[]);fc.getContext('2d').drawImage(u.c,u.x,u.y);o.fill=[err(bad,hm),err(px(fc),hm)];
      let far=0;const fd=px(fc);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(y>h*.6)for(let k=0;k<3;k++)far=Math.max(far,Math.abs(fd[(y*w+x)*4+k]-bad[(y*w+x)*4+k]));o.far=far;
      return o;
    });
    for(const [k,limit] of [['noise',.45],['blur',.92],['glare',.6],['fill',.3]])assert.ok(m[k][1]<m[k][0]*limit,k+' '+m[k].map(v=>v.toFixed(1)));
    assert.ok(Math.max(...m.gray)-Math.min(...m.gray)<=2,'điểm xám '+m.gray);assert.equal(m.far,0);
    ok('thuật toán, sai lệch trước → sau: '+['noise','blur','glare','fill'].map(k=>k+' '+m[k].map(v=>v.toFixed(1)).join('→')).join(', '));
    // Giao diện: giữ mặt, giữ ảnh gốc, hoàn tác.
    await click('#demo');await ready();
    const before=await ev(()=>({v:project.versions.length,o:project.original}));
    // Mốc so là bản đang xem ngay trước khi xử lý, vì ảnh mẫu có sẵn thông số chỉnh.
    await ev(async()=>{window.was=await engine.full(baseSrc(),state,originalSrc(),()=>{});});
    await click('#denoise');await ready();
    const face=await ev(()=>{
      const a=window.was,b=baseSrc(),w=a.width,h=a.height,px=s=>{const c=surface(w,h);c.getContext('2d').drawImage(s,0,0);return c.getContext('2d').getImageData(0,0,w,h).data;},A=px(a),B=px(b);let inside=0,outside=0;
      const list=project.persons.filter(p=>p.box);
      for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const i=(y*w+x)*4,d=Math.abs(A[i]-B[i])+Math.abs(A[i+1]-B[i+1])+Math.abs(A[i+2]-B[i+2]);const near=list.some(({box:[X,Y,W,H]})=>((x/w-X-W/2)/(W/2))**2+((y/h-Y-H/2)/(H/2))**2<.7);if(near)inside=Math.max(inside,d);else outside=Math.max(outside,d);}
      return {inside,outside,n:list.length,v:project.versions.length,same:project.original};
    });
    assert.ok(face.n>0);assert.equal(face.inside,0,'mặt bị đổi');assert.ok(face.outside>10);assert.equal(face.v,before.v+1);assert.equal(face.same,before.o);
    await click('#undo');assert.equal(await ev(()=>state.base),before.o);await click('#redo');
    ok('giữ '+face.n+' khuôn mặt nguyên điểm ảnh, ảnh gốc giữ, hoàn tác được');
    await click('[data-draw=brush]');const b=await p.locator('#view').boundingBox();await p.mouse.move(b.x+b.width*.3,b.y+b.height*.3);await p.mouse.down();await p.mouse.move(b.x+b.width*.4,b.y+b.height*.35,{steps:6});await p.mouse.up();
    assert.equal(await ev(()=>state.regions.filter(r=>r.type==='mark').length),1);
    await click('#fill');await ready();await click('#deglare');await ready();await click('#deblur');await ready();await click('#autoWhite');await ready();await click('#relight');await ready();
    await p.check('#gridCompare');await p.waitForFunction(()=>document.querySelectorAll('#areaCards button').length>=10);
    await p.locator('#areaCards button').nth(2).click();assert.ok(await ev(()=>cam.z>1));
    const mask=await ev(()=>{const c=surface(400,300);rect(c.getContext('2d'),'#000',0,0,400,300);rect(c.getContext('2d'),'#fff',40,40,60,30);rect(c.getContext('2d'),'#fff',300,200,20,60);return c.toDataURL();});
    await click('#clearMarks');await p.setInputFiles('#maskFile',{name:'m.png',mimeType:'image/png',buffer:Buffer.from(mask.split(',')[1],'base64')});await ready();
    assert.equal(await ev(()=>marks().length),2);ok('cọ, mặt nạ PNG, vá, lóa, khử mờ, cân màu, đều sáng, so 9 ô');
    // Nắn ảnh giấy rồi lưu, mở lại: ảnh chụp ban đầu còn nguyên byte.
    const warped=await ev(()=>{const c=surface(900,700),g=c.getContext('2d');rect(g,'#5b4636',0,0,900,700);g.save();g.translate(450,350);g.rotate(.09);g.drawImage(landscape(1),-330,-220,660,440);g.restore();return c.toDataURL('image/png');});
    const raw=Buffer.from(warped.split(',')[1],'base64');await p.setInputFiles('#first',{name:'giay.png',mimeType:'image/png',buffer:raw}).catch(()=>{});await ready();
    await click('#openPaper');await ev(()=>{const f=(x,y)=>[(450+x*Math.cos(.09)-y*Math.sin(.09))/900,(350+x*Math.sin(.09)+y*Math.cos(.09))/700];paper.corners=[f(-330,-220),f(330,-220),f(330,220),f(-330,220)];paperView();});
    await click('#paperDone');await ready();
    const flat=await ev(()=>({w:originalSrc().width,h:originalSrc().height,raw:!!project.raw}));assert.ok(flat.raw);assert.ok(Math.abs(flat.w/flat.h-1.5)<.02,JSON.stringify(flat));
    const file=await save('#save','restore-du-an.json');await p.setInputFiles('#open',file);await ready();
    const back=await ev(async()=>{const a=new Uint8Array(await images.get(project.raw).blob.arrayBuffer());return [a.length,crc32(a)];}),crc=await ev(s=>crc32(Uint8Array.from(atob(s),c=>c.charCodeAt(0))),raw.toString('base64'));
    assert.deepEqual(back,[raw.length,crc]);ok('nắn ảnh giấy '+flat.w+' × '+flat.h+', dự án giữ ảnh chụp ban đầu nguyên byte');
  },
  async portrait(p){
    const {ready,click,ev,save}=tools(p);
    await p.goto(url('portrait.html'));await click('#demo');await ready();
    const g=await ev(()=>{
      // Ma trận phải là xoay cộng phóng đều: đo hai cạnh và góc của ô vuông sau khi đặt.
      const o=[];for(const q of doc.photos){const t=placement(live(q),354,472,doc.frame),c=Math.cos(t.angle)*t.scale,s=Math.sin(t.angle)*t.scale;o.push([Math.hypot(c,s),Math.hypot(-s,c),c*-s+s*c]);
        const at=([x,y])=>{const X=x*900-t.from[0],Y=y*1200-t.from[1];return [t.to[0]+X*c-Y*s,t.to[1]+X*s+Y*c];},[l,r,a,b]=q.place.points.map(at);o.at(-1).push(l[1]-r[1],(l[0]+r[0])/2-177,(b[1]-a[1])/472*100,a[1]/472*100);}
      return o;
    });
    for(const [a,b,dot,tilt,mid,head,top] of g){assert.ok(Math.abs(a-b)<1e-9&&Math.abs(dot)<1e-9);assert.ok(Math.abs(tilt)<.01&&Math.abs(mid)<.01);assert.ok(Math.abs(head-68)<.1&&Math.abs(top-10)<.1);}
    ok('ba ảnh căn cùng khung, mắt ngang, đầu cao 68%, tỷ lệ hai chiều bằng nhau');
    const k=await ev(()=>{const q=doc.photos[0],W=354,H=472,px=c=>c.getContext('2d').getImageData(0,0,W,H).data,base=px(shot(q,W,H));
      q.light.skinEven=80;q.light.skinWarm=20;const a=px(shot(q,W,H));q.light={...portraitDefaults};let shirt=0,skin=0;const at=(x,y)=>(y*W+x)*4;for(let u=0;u<3;u++){shirt=Math.max(shirt,Math.abs(a[at(60,455)+u]-base[at(60,455)+u]));skin=Math.max(skin,Math.abs(a[at(177,330)+u]-base[at(177,330)+u]));}
      return {shirt,skin,same:px(shot(q,W,H)).every((v,i)=>v===base[i])};});
    assert.ok(k.shirt<=1&&k.skin>2&&k.same,JSON.stringify(k));ok('màu da chỉ đổi ở vùng da, đặt lại trùng bản gốc');
    await click('[data-tab=back]');await p.selectOption('#backType','none');
    const cut=await ev(()=>{const c=shot(doc.photos[0],354,472),d=c.getContext('2d').getImageData(0,0,354,472).data,a=(x,y)=>d[(y*354+x)*4+3];return [a(5,5),a(348,5),a(177,250),a(177,80),a(177,460)];});
    assert.deepEqual(cut,[0,0,255,255,255]);
    const png=await save('#export','trong-suot.png');assert.equal(fs.readFileSync(png).readUInt32BE(16),354);
    await click('[data-brush=drop]');const v=await p.locator('#view').boundingBox();await p.mouse.move(v.x+v.width/2,v.y+v.height*.5);await p.mouse.down();await p.mouse.move(v.x+v.width/2+20,v.y+v.height*.5,{steps:4});await p.mouse.up();
    assert.equal(await ev(()=>doc.photos[current].cut.strokes.length),1);assert.ok(await ev(()=>{const m=matteFor(doc.photos[0]).mask,d=m.getContext('2d').getImageData(m.width/2|0,m.height/2|0,1,1).data;return d[3]===0;}));await click('#undoStroke');
    await p.selectOption('#backType','color');await click('#colors button:nth-child(2)');
    assert.deepEqual(await ev(()=>[...shot(doc.photos[0],354,472).getContext('2d').getImageData(4,4,1,1).data]),[47,127,208,255]);
    await p.selectOption('#format','jpg');await save('#export','the.jpg');await save('#zip','nhan-vat.zip');
    await click('[data-tab=print]');await p.selectOption('#paper','210x297');await p.check('#printAll');await save('#pdf','in.pdf');ok('nền trong suốt, nền xanh, cọ, ZIP, PDF A4');
    const file=await save('#save','chan-dung.json'),a=await ev(()=>{const c=fullShot(doc.photos[1]);return crc32(c.getContext('2d').getImageData(0,0,c.width,c.height).data);});
    await p.reload();await p.setInputFiles('#open',file);await ready();
    assert.equal(await ev(()=>{const c=fullShot(doc.photos[1]);return crc32(c.getContext('2d').getImageData(0,0,c.width,c.height).data);}),a);ok('lưu, mở lại dự án cho ảnh trùng từng điểm');
    await p.setInputFiles('#open',{name:'x.json',mimeType:'application/json',buffer:Buffer.from('{"format":"khac"}')});await ready();assert.equal(await ev(()=>doc.photos.length),3);
  },
  async hub(p){
    const {ready,click,ev,save}=tools(p);
    await p.goto(url('index.html'));
    for(const [q,id] of [['tách nền','thay-nen'],['tach nen','thay-nen'],['khu mo','khu-mo'],['3x4','anh-the-tay'],['ComfyUI','ai-cuc-bo'],['giấy khen','tron-excel'],['chữ ký','chu-ky'],['loa','phan-sang']])
      assert.equal(await ev(s=>searchTools(s)[0]?.id,q),id,q);
    await p.fill('#find','khử nhiễu');assert.match(await p.locator('#found a').first().textContent(),/Khử nhiễu/);assert.ok(await p.locator('#allTools').isHidden());
    await p.fill('#find','zzzz');assert.match(await p.textContent('#found'),/Chưa thấy/);await p.fill('#find','');ok('tìm kiếm có dấu và không dấu');
    const dead=await ev(()=>toolCatalog.map(t=>t.href.split('#')[0]));for(const f of dead)assert.ok(fs.existsSync(path.join(root,f)),f);
    // Bốn công cụ có lưu dự án: lưu, rồi mở lại từ trang chủ.
    await p.check('#keep');
    for(const [page,prep,look] of [['portrait.html',async()=>{await click('#demo');await ready();},()=>doc.photos.length],['restore.html',async()=>{await click('#demo');await ready();},()=>project.persons.length],['avatar.html',async()=>{},()=>doc.layers.length],['poster.html',async()=>{},()=>doc.layers.length]]){
      await p.goto(url(page));await prep();const n=await ev(look);assert.ok(n>0,page);
      const f=await save('#save','hub-'+page.replace('.html','.json'));
      await p.waitForFunction(k=>projectHub.list().then(l=>l.some(v=>v.kind===k)),page.replace('.html',''));
      await p.goto(url('index.html'));await Promise.all([p.waitForURL('**/'+page+'**'),p.setInputFiles('#openProject',f)]);
      await p.waitForFunction(([k,n])=>{try{return n===(k==='portrait.html'?doc.photos.length:k==='restore.html'?project.persons.length:doc.layers.length);}catch{return false;}},[page,n]);await ready();
      assert.doesNotMatch(p.url(),/mo-du-an/);
    }
    await p.goto(url('index.html'));await p.waitForFunction(()=>document.querySelectorAll('#recent>div').length===4);
    await Promise.all([p.waitForURL('**/portrait.html**'),p.locator('#recent button',{hasText:'chan-dung'}).first().click()]);await p.waitForFunction(()=>doc.photos.length===3);
    await p.goto(url('index.html'));await p.setInputFiles('#openProject',{name:'la.json',mimeType:'application/json',buffer:Buffer.from('{}')});await p.waitForFunction(()=>/không phải/.test(document.getElementById('hubNote').textContent));
    await click('#forget');await p.waitForFunction(()=>!document.querySelector('#recent>div'));
    await p.uncheck('#keep');await p.goto(url('avatar.html'));await save('#save','khong-nho.json');await p.waitForTimeout(300);assert.equal(await ev(()=>projectHub.list().then(l=>l.length)),0);
    ok('mở lại dự án từ trang chủ cho 4 công cụ, chỉ nhớ khi bật, xóa được');
    await p.goto(url('help.html'));
    for(const id of await ev(()=>toolCatalog.filter(t=>t.demo).map(t=>t.id))){await ev(i=>document.getElementById(i).scrollIntoView(),id);await p.waitForFunction(i=>document.querySelector('#'+i+' .sample').dataset.ready,id);}
    const cards=await ev(()=>[...document.querySelectorAll('.sample')].map(s=>s.querySelectorAll('canvas').length));assert.ok(cards.filter(n=>n===2).length>=cards.length-1,cards.join());
    assert.equal(await p.locator('article').count(),await ev(()=>toolCatalog.length));ok(await ev(()=>toolCatalog.length)+' hướng dẫn, '+cards.length+' ví dụ trước sau');
  },
  async pages(p){
    const names=fs.readdirSync(root).filter(f=>f.endsWith('.html')&&!/^(tao_|chinh_|phuc_|tach_)/.test(f)),rows=[];
    const {ev}=tools(p);
    for(const f of names){
      const t=Date.now();await p.goto(url(f));await p.waitForLoadState('load');const ms=Date.now()-t;assert.ok(ms<6000,f+' '+ms);rows.push(f+' '+ms);
      for(const w of [1390,768,390,320]){await p.setViewportSize({width:w,height:900});await p.waitForTimeout(40);const wide=await ev(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(wide<=1,f+' tràn '+wide+' px ở '+w);}
      await p.setViewportSize({width:1390,height:900});
      assert.ok(await ev(()=>!document.querySelector('canvas')||typeof vietFont==='object'),f+' thiếu viet-font');
    }
    // Mọi phông vẽ ra phải có đủ chữ Việt ở đúng độ đậm được dùng.
    const bad=await ev(()=>{
      const o=[],g=surface(1,1).getContext('2d');
      for(const f of ['Georgia','Arial','Segoe UI','Segoe Print','Segoe Script','Impact','Comic Sans MS','Courier New','Trebuchet MS','Times New Roman','Tahoma','Verdana','Calibri','Cambria'])for(const w of [400,700,800,900]){
        const width=back=>{g.font=w+' 80px "'+f+'",'+back;return Array.from('ềừấỹặợẦỄộọ',c=>g.measureText(c).width);},a=width('monospace'),b=width('serif');
        if(vietFont.state(f)!=='absent'&&a.some((v,i)=>Math.abs(v-b[i])>.5))o.push(f+' '+w);
      }return o;});
    assert.deepEqual(bad,[],'phông còn thiếu dấu');
    ok(names.length+' trang mở được, không tràn ngang 320–1390 px, 14 phông × 4 độ đậm đủ dấu. ms: '+rows.join(', '));
  }
};
(async()=>{
  const browser=await chromium.launch({channel});let bad=0;
  await Promise.all(Object.keys(parts).filter(k=>!only||k===only).map(async name=>{
    const x=await browser.newContext({viewport:{width:1390,height:940},acceptDownloads:true}),p=await x.newPage(),errors=[],outside=[];
    p.setDefaultTimeout(20000);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))outside.push(r.url());});
    try{await parts[name](p);assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);ok(name+' không lỗi trang, không yêu cầu ra ngoài • '+channel+' '+browser.version());}
    catch(e){bad++;console.error('FAIL '+name,e.stack?.slice(0,900),errors);await p.screenshot({path:path.join(out,'fail-'+name+'.png')}).catch(()=>{});}
    await x.close();
  }));
  await browser.close();process.exit(bad?1:0);
})();
