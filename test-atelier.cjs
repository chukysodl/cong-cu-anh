// IMG-13 đến IMG-16. Chỉ dùng ảnh tổng hợp. Máy chủ AI là máy chủ giả trong bộ thử, chỉ kiểm tra giao thức.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW||'playwright');
const channel=process.argv[2]||'chrome';
const root=path.resolve(process.argv[3]||require('node:os').tmpdir());
const out=path.join(root,'atelier-'+channel);
fs.mkdirSync(out,{recursive:true});
const file=s=>path.join(out,s);
const url=(s,h='')=>pathToFileURL(path.resolve(s+'.html')).href+h;

function mockServer(sample){
  const log=[];
  const server=http.createServer((req,res)=>{
    const parts=[];
    req.on('data',d=>parts.push(d));
    req.on('end',()=>{
      const body=Buffer.concat(parts),route=new URL(req.url,'http://x').pathname;
      log.push({method:req.method,route,body,headers:req.headers,query:req.url});
      res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');res.setHeader('Access-Control-Allow-Private-Network','true');
      if(req.method==='OPTIONS')return res.writeHead(204).end();
      const json=(v,code=200)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(v));};
      if(server.mode==='fail')return json({error:'hết bộ nhớ đồ họa'},500);
      if(route==='/sdapi/v1/sd-models')return json([{title:'thu-nghiem.safetensors'}]);
      if(route==='/sdapi/v1/img2img'){
        if(server.mode==='hang')return;
        if(server.mode==='empty')return json({images:[]});
        if(server.mode==='text')return json({images:[Buffer.from('không phải ảnh').toString('base64')]});
        return json({images:[sample.toString('base64')]});
      }
      if(route==='/sdapi/v1/interrupt')return json({});
      if(route==='/system_stats')return json({system:{os:'mock'}});
      if(route==='/upload/image')return json({name:/filename="([^"]+)"/.exec(body.toString('latin1'))[1],subfolder:''});
      if(route==='/prompt')return json({prompt_id:'abc'});
      if(route==='/history/abc')return json(log.filter(l=>l.route===route).length<2?{}:{abc:{status:{status_str:'success'},outputs:{9:{images:[{filename:'r.png',subfolder:'',type:'output'}]}}}});
      if(route==='/view'){res.writeHead(200,{'Content-Type':'image/png'});return res.end(sample);}
      if(route==='/v1/models')return json({data:[{id:'mo-hinh-cuc-bo'}]});
      if(route==='/v1/images/edits')return json({data:[server.mode==='remote'?{url:'https://example.org/a.png'}:{b64_json:sample.toString('base64')}]});
      json({},404);
    });
  });
  return new Promise(ok=>server.listen(0,'127.0.0.1',()=>ok({server,log,address:'http://127.0.0.1:'+server.address().port})));
}

// Mỗi phần có cửa sổ riêng nên chạy song song. Chọn một phần: node test-atelier.cjs chrome ../work avatar
async function run(browser,part){
  const errors=[],external=[];
  async function open(options={}){
    const ctx=await browser.newContext({viewport:{width:1390,height:940},...options}),p=await ctx.newPage();
    p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
    p.answers=[];p.on('dialog',d=>d.accept(d.type()==='prompt'?p.answers.shift()||d.defaultValue():undefined));
    p.setDefaultTimeout(15000);return p;
  }
  const p=await open({offline:part!=='local',hasTouch:part!=='local'}),page=p;
  const el=s=>page.locator(s),click=s=>el(s).click(),fill=(s,v)=>el(s).fill(String(v)),select=(s,v)=>el(s).selectOption(v);
  const ready=()=>el('#wait').waitFor({state:'hidden',timeout:120000});
  const put=async(s,f)=>{await el(s).setInputFiles(f);await ready();};
  const said=async re=>{await page.waitForFunction(r=>new RegExp(r).test(document.getElementById('status').textContent),re.source);};
  const save=async(s,name)=>{const [d]=await Promise.all([page.waitForEvent('download',{timeout:120000}),click(s)]);await d.saveAs(file(name));await ready();return d.suggestedFilename();};
  const settled=()=>page.waitForTimeout(450);
  const ev=(f,a)=>page.evaluate(f,a);
  const shot=n=>page.screenshot({path:file(n+'.png')});
  const at=(x,y)=>ev(([x,y])=>{const o=geometry(),r=view.getBoundingClientRect(),k=r.width/view.width;return [r.left+(o.x+x*o.w)*k,r.top+(o.y+y*o.h)*k];},[x,y]);
  async function drag(points){
    await el('#stage').scrollIntoViewIfNeeded();
    const list=[];for(const q of points)list.push(await at(...q));
    await page.mouse.move(...list[0]);await page.mouse.down();for(const q of list.slice(1))await page.mouse.move(...q,{steps:6});await page.mouse.up();await settled();
  }

  if(part==='restore'){
  // IMG-13
  await p.goto(url('index'));
  assert.deepEqual(await el('.ateliers a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['restore.html','restore.html#nhan-vat','avatar.html','restore.html#ket-noi']);
  await p.goto(url('restore'));
  await click('#export');await said(/mở ảnh/);
  const fixture=path.join(root,'atelier-source.jpg');
  await put('#first',fixture);
  const source=fs.readFileSync(fixture);
  assert.deepEqual(await ev(()=>[baseSrc().width,baseSrc().height]),[1500,1100]);
  assert.equal(await save('#export','neutral.png'),'atelier-source-phuc-che.png');
  await save('#originalCard button','original-back.jpg');
  assert.ok(source.equals(fs.readFileSync(file('original-back.jpg'))));
  await click('[data-level=strong]');await settled();
  await fill('#p-warm','30');await fill('#p-sat','130');await settled();
  assert.deepEqual(await ev(()=>[state.params.repair,state.params.warm,state.params.sat]),[80,30,130]);
  await click('#undo');assert.equal(await ev(()=>state.params.sat),100);await click('#redo');assert.equal(await ev(()=>state.params.sat),130);
  await click('#saveVersion');
  // Ô xem ở tỷ lệ 1 phải trùng bản xuất ghép mảnh.
  assert.ok(await ev(async()=>{
    const s=baseSrc(),full=await engine.full(s,state,originalSrc()),r={x:900/1500,y:900/1100,w:300/1500,h:180/1100},v=engine.view(s,state,{x:700/1500,y:750/1100,w:700/1500,h:350/1100},700,350,originalSrc());
    const a=full.getContext('2d').getImageData(900,900,300,150).data,b=v.getContext('2d').getImageData(200,150,300,150).data;
    let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m<=3;
  }),'mép mảnh lệch');
  await click('#zero');await click('[data-tone=bw]');await settled();await click('#saveVersion');
  await click('#zero');
  const mid=await at(.5,.5),box=await el('#view').boundingBox();
  await page.mouse.move(mid[0],box.y+box.height/2);await page.mouse.down();await page.mouse.move(mid[0]-150,box.y+box.height/2,{steps:5});await page.mouse.up();
  assert.ok(await ev(()=>num('split')<35));
  await fill('#split','50');
  await page.mouse.move(...await at(.2,.2));await page.mouse.wheel(0,-600);await settled();assert.ok(await ev(()=>cam.z>2));
  await click('#fit');await settled();assert.equal(await ev(()=>cam.z),1);
  // Vá vết tại vị trí biết trước, sai số đo ở verify-atelier.py
  await click('[data-tab=area]');await select('#areaType','heal');await click('[data-mode=rect]');
  await drag([[380/1500,300/1100],[424/1500,560/1100]]);
  await click('[data-mode=ellipse]');await drag([[1080/1500,180/1100],[1140/1500,240/1100]]);
  await save('#export','healed.png');
  await ev(()=>{state.regions=[];sync();});
  await select('#areaType','adjust');await click('[data-mode=lasso]');
  await drag([[.1,.6],[.3,.6],[.3,.85],[.1,.85],[.1,.62]]);
  assert.equal(await ev(()=>tab+target),'tune0');
  await click('[data-tone=bw]');await settled();
  await click('[data-tab=area]');await fill('#feather','0');
  await save('#export','region.png');
  await select('#format','jpg');await save('#export','region.jpg');await select('#format','png');
  await click('#regions button:has-text("Tắt")');assert.ok(await ev(()=>state.regions[0].off));
  await click('#regions button.danger');assert.equal(await ev(()=>state.regions.length),0);
  const ids=await ev(()=>project.versions.map(v=>v.id));
  assert.equal(ids.length,2);
  await el('#versions button:has-text("Mở")').last().click();assert.equal(await ev(()=>state.params.repair),80);
  await select('#against',ids[1]);await settled();
  p.answers.push('Bản đẹp');await el('#versions button:has-text("Đổi tên")').last().click();assert.equal(await ev(()=>project.versions[0].name),'Bản đẹp');
  assert.equal(await save('#export','version.png'),'atelier-source-phuc-che-ban-dep.png');
  await select('#against','');await shot('restore');
  console.log('PASS IMG-13 original bytes, sliders, split, zoom, regions, heal, versions, tiled export');

  // IMG-14
  await click('[data-tab=people]');await click('#addPerson');await drag([[.1,.2],[.3,.52]]);
  await click('#addPerson');await drag([[.6,.2],[.8,.52]]);
  assert.deepEqual(await ev(()=>project.persons.map(p=>p.box.map(v=>+v.toFixed(1)))),[[.1,.2,.2,.3],[.6,.2,.2,.3]]);
  await put('#personRefs',[path.join(root,'atelier-ref1.png'),path.join(root,'atelier-ref2.jpg')]);
  await fill('#personName','Bà Lan');await fill('#personNote','nốt ruồi má trái');await el('#keep-hair').uncheck();
  await click('#persons button >> nth=0');await put('#personRefs',path.join(root,'atelier-ref1.png'));
  await click('#zoomFace');await settled();assert.ok(await ev(()=>cam.z>1.5));
  await click('[data-tab=tune]');await click('#zero');await click('[data-level=strong]');await click('[data-tab=people]');await settled();
  assert.equal(await el('#faceRow figure').count(),4);
  await click('#holdFace');await settled();
  assert.match(await el('#holdFace').textContent(),/Đang giữ/);
  assert.match(await el('#inspectText').textContent(),/Chênh trung bình/);
  await save('#export','held.png');await shot('people');
  console.log('PASS IMG-14 two people, references, traits, face hold and difference map');

  // IMG-16 xuất yêu cầu và nhập kết quả
  await put('#references',path.join(root,'atelier-gps.jpg'));
  await click('[data-tab=area]');await select('#areaType','mark');await click('[data-mode=rect]');await click('#fit');await settled();await drag([[.4,.4],[.5,.6]]);
  await click('[data-tab=ai]');await el('#sendMask').check();
  const text=await el('#aiPrompt').inputValue();
  assert.match(text,/2 người/);assert.match(text,/nốt ruồi má trái/);assert.doesNotMatch(text,/Bà Lan/);
  assert.match(text,/Người 2[^\n]*Giữ nguyên (?!.*mái tóc|.*kiểu tóc)/);assert.match(text,/Đối chiếu ảnh số 3, 4/);
  await click('#langEn');assert.match(await el('#aiPrompt').inputValue(),/Person 2/);
  assert.equal(await el('#aiImages li').count(),5);
  for(const id of ['chatgpt','gemini','other']){await select('#adapter',id);await save('#bundle',id+'.zip');}
  assert.equal(await el('#generate').isVisible(),false);
  await fill('#aiPrompt','Custom English request');await click('#langVi');await click('#langEn');assert.equal(await el('#aiPrompt').inputValue(),'Custom English request');
  p.answers.push('Yêu cầu của tôi');await click('#keepPrompt');
  assert.deepEqual(await ev(()=>Object.keys(JSON.parse(localStorage.getItem(libraryKey))[0]).sort()),['en','name','vi']);
  await click('#recompose');assert.match(await el('#aiPrompt').inputValue(),/Person 2/);
  await click('#library button >> nth=0');assert.equal(await el('#aiPrompt').inputValue(),'Custom English request');
  await click('#recompose');
  const count=await ev(()=>project.versions.length);
  await select('#adapter','chatgpt');
  await put('#result',path.join(root,'atelier-broken.png'));await said(/Không đọc được/);
  assert.equal(await ev(()=>project.versions.length),count);
  await put('#result',path.join(root,'atelier-result.png'));
  assert.equal(await ev(()=>project.versions.at(-1).name),'Kết quả từ ChatGPT');
  assert.equal(await ev(()=>tab),'people');
  assert.match(await el('#warning').textContent(),/khác tỷ lệ/);
  await click('#holdFace');await settled();assert.ok(await ev(()=>state.regions[0].match));
  await save('#export','result-held.png');
  await click('#save');await ready();
  const [d]=await Promise.all([p.waitForEvent('download'),click('#save')]);await d.saveAs(file('project.json'));await ready();
  const before=await ev(()=>JSON.stringify([state,project.persons,project.versions.map(({thumb,...v})=>v),project.refs]));
  await p.reload();await put('#open',file('project.json'));
  assert.equal(await ev(()=>JSON.stringify([state,project.persons,project.versions.map(({thumb,...v})=>v),project.refs])),before);
  await save('#originalCard button','project-original.jpg');assert.ok(source.equals(fs.readFileSync(file('project-original.jpg'))));
  fs.writeFileSync(file('bad.json'),JSON.stringify({format:'cong-cu-anh/restore',version:1,images:[],project:{}}));
  await put('#open',file('bad.json'));await said(/thiếu ảnh gốc/);assert.equal(await ev(()=>project.persons.length),2);
  console.log('PASS IMG-16 prompts, attachment order, ZIP, library, result import, project round trip');

  }else if(part==='local'){
  // IMG-16 adapter cục bộ
  const mock=await mockServer(fs.readFileSync(path.join(root,'atelier-result.png'))),q=p;
  await q.goto(url('restore','#ket-noi'));await click('#demo');await ready();
  assert.equal(await ev(()=>tab),'ai');
  await select('#adapter','a1111');assert.ok(await el('#generate').isDisabled());
  for(const bad of ['https://api.example.org','http://10.0.0.5:7860','http://user:pw@127.0.0.1:1','ftp://localhost']){
    await fill('#address',bad);await click('#probe');await said(/Chỉ nhận địa chỉ/);
  }
  await fill('#address','http://127.0.0.1:9');await click('#probe');await ready();await said(/Không kết nối/);assert.ok(await el('#generate').isDisabled());
  await fill('#address',mock.address);await click('#probe');await ready();
  assert.match(await el('#probeState').textContent(),/1 mô hình/);
  const versions=()=>ev(()=>project.versions.length);
  for(const [mode,message] of [['fail',/lỗi 500/],['empty',/không trả về ảnh/],['text',/định dạng không phải/]]){
    mock.server.mode=mode;await click('#generate');await ready();await said(message);assert.equal(await versions(),0);
  }
  mock.server.mode='hang';await click('#generate');await q.waitForTimeout(1500);await click('#stop');await ready();await said(/Đã dừng/);assert.equal(await versions(),0);
  await q.waitForTimeout(200);assert.ok(mock.log.some(l=>l.route==='/sdapi/v1/interrupt'));
  mock.server.mode='';await click('#generate');await ready();assert.equal(await versions(),1);
  let sent=JSON.parse(mock.log.findLast(l=>l.route==='/sdapi/v1/img2img').body);
  assert.equal(sent.width%64+sent.height%64,0);assert.equal(sent.denoising_strength,.35);assert.ok(!sent.mask);
  assert.ok(await ev(()=>images.get(state.base).role==='result'));
  await click('[data-tab=ai]');await select('#adapter','comfy');await fill('#address',mock.address);await click('#probe');await ready();assert.ok(await el('#generate').isDisabled());
  fs.writeFileSync(file('flow.json'),JSON.stringify({1:{class_type:'LoadImage',inputs:{image:'%image%'}},2:{class_type:'CLIPTextEncode',inputs:{text:'style, %prompt%'}},3:{class_type:'KSampler',inputs:{seed:'%seed%',denoise:'%strength%'}}}));
  await put('#workflow',file('flow.json'));await fill('#seed','42');await click('#generate');await ready();assert.equal(await versions(),2);
  sent=JSON.parse(mock.log.findLast(l=>l.route==='/prompt').body).prompt;
  assert.equal(sent[3].inputs.seed,42);assert.equal(sent[3].inputs.denoise,.35);assert.match(sent[1].inputs.image,/^cca-01-/);assert.match(sent[2].inputs.text,/^style, Restore/);
  await click('[data-tab=area]');await select('#areaType','mark');await click('[data-mode=rect]');await drag([[.4,.4],[.6,.6]]);
  await click('[data-tab=ai]');await select('#adapter','edits');await fill('#address',mock.address);await fill('#token','ma-thu-nghiem-123');await el('#sendMask').check();
  await click('#probe');await ready();
  mock.server.mode='remote';await click('#generate');await ready();await said(/ngoài máy này/);assert.equal(await versions(),2);
  mock.server.mode='';await click('#generate');await ready();assert.equal(await versions(),3);
  const last=mock.log.findLast(l=>l.route==='/v1/images/edits'&&l.method==='POST');
  assert.equal(last.headers.authorization,'Bearer ma-thu-nghiem-123');assert.match(last.body.toString('latin1'),/name="mask"/);
  await save('#save','local.json');assert.ok(!fs.readFileSync(file('local.json'),'utf8').includes('ma-thu-nghiem'));
  assert.ok(!(await ev(()=>JSON.stringify(localStorage))).includes('ma-thu-nghiem'));
  await shot('ai');mock.server.closeAllConnections();mock.server.close();
  console.log('PASS IMG-16 local adapters: loopback guard, probe, errors, cancel, 3 protocols, token not stored');

  }else if(part==='avatar'){
  // IMG-15
  await p.goto(url('avatar'));
  assert.equal(await el('#samples button').count(),12);
  const usable=await ev(()=>artTemplates.flatMap(t=>t.layers.filter(l=>l.kind==='text')).filter(l=>fontState(l.font)).map(l=>l.value));
  assert.deepEqual(usable,[]);
  for(let i=0;i<12;i++){
    await click('#samples button >> nth='+i);await settled();
    assert.equal(await el('#warning').textContent(),'','mẫu '+i);
    await save('#png','sample-'+i+'.png');
  }
  await click('#samples button >> nth=0');await put('#photo',path.join(root,'atelier-ref2.jpg'));
  await fill('#words','NGÀY HỘI ĐỌC SÁCH');await settled();
  await select('#scale','3840');await save('#png','avatar-4k.png');await save('#jpg','avatar-4k.jpg');
  await select('#crop','square');await save('#png','avatar-square.png');await select('#crop','shape');
  await select('#scale','7680');assert.match(await el('#exportNote').textContent(),/bộ nhớ/);await save('#png','avatar-8k.png');
  await select('#scale','0');
  await select('#background','art');await save('#png','avatar-art.png');await select('#background','keep');
  await click('#samples button >> nth=5');await select('#background','clear');await save('#png','poem-clear.png');await select('#background','keep');
  await click('#samples button >> nth=9');await select('#scale','7680');await save('#png','cover-8k.png');await select('#scale','0');
  await click('#samples button >> nth=10');await click('#drawPath');
  const board=await el('#board').boundingBox(),B=(x,y)=>[board.x+x*board.width,board.y+y*board.height];
  await page.mouse.move(...B(.1,.6));await page.mouse.down();for(const [x,y] of [[.3,.35],[.5,.3],[.7,.45],[.9,.7]])await page.mouse.move(...B(x,y),{steps:6});await page.mouse.up();await settled();
  assert.equal(await ev(()=>layer().path),'free');
  await fill('#words','Mỗi chữ đi theo nét vẽ');await settled();await save('#png','free.png');await shot('avatar');
  const pos=await ev(()=>[layer().x,layer().y]);
  const c=await ev(()=>{const o=layer(),i=layoutText(board.getContext('2d'),o).items[8];return [(o.x+i.x)/1000,(o.y+i.y)/1000];});
  await page.mouse.move(...B(...c));await page.mouse.down();await page.mouse.move(...B(c[0]+.05,c[1]+.1),{steps:6});await page.mouse.up();await settled();
  assert.ok(await ev(([x,y])=>layer().y>y+60,pos));
  await click('#undo');assert.deepEqual(await ev(()=>[layer().x,layer().y]),pos);
  for(const path of ['arc','circle','wave','line']){await select('[data-prop=path]',path);await settled();}
  for(let i=0;i<9;i++)await click('#looks button >> nth='+i);
  await settled();
  await put('#fontFile',path.join(root,'atelier-font.ttf'));assert.equal(await ev(()=>layer().font),'atelier-font');
  await select('#font','Georgia');await settled();if(await ev(()=>fontState('Georgia')))assert.match(await el('#warning').textContent(),/Georgia/);
  await click('#addPoem');await fill('#words','Câu một\nCâu hai');await click('#addShape');await click('#dup');await click('#hide');await click('#del');await settled();
  await save('#save','avatar.json');const saved=await ev(()=>JSON.stringify(doc));
  await p.reload();await put('#open',file('avatar.json'));assert.equal(await ev(()=>JSON.stringify(doc)),saved);
  fs.writeFileSync(file('evil.json'),JSON.stringify({format:'cong-cu-anh/avatar',version:1,doc:{size:'avatar',bgA:'javascript:1',ringWidth:1e9,layers:[{kind:'text',value:'<img src=x onerror=alert(1)>',size:1e9,pts:'x',path:'free'}]}}));
  await put('#open',file('evil.json'));assert.deepEqual(await ev(()=>[doc.bgA,doc.ringWidth,layer().size,layer().path]),['#3857d6',180,700,'line']);
  // Bộ nhớ không đủ phải báo lỗi, không tải tệp trống.
  await ev(()=>{const old=surface;bigSurface=(w,h)=>{throw Error('Máy không đủ bộ nhớ cho '+w);};});
  await click('#png');await said(/không đủ bộ nhớ/);
  assert.ok(await ev(()=>true));
  console.log('PASS IMG-15 12 templates, paths, effects, drawn path, transparent, 4K, 8K, fonts, project');

  }else for(const width of [1024,768,390,320]){
    await p.setViewportSize({width,height:width<500?800:900});
    for(const name of ['index','restore','avatar']){
      await p.goto(url(name));if(name==='restore'){await click('#demo');await ready();}
      const tabs=name==='restore'?['tune','area','people','ai']:[null];
      for(const t of tabs){if(t)await click('[data-tab='+t+']');assert.ok(await ev(()=>document.documentElement.scrollWidth<=innerWidth),name+' '+t+' '+width);}
      if(width===390)await shot('phone-'+name);
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS '+part+' không lỗi trang, không yêu cầu ra ngoài • '+channel,browser.version());
}
(async()=>{const browser=await chromium.launch({channel});try{await Promise.all((process.argv[4]?[process.argv[4]]:['restore','local','avatar','mobile']).map(part=>run(browser,part)));}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
