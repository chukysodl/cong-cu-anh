// Offline, synthetic inputs only. Run verify-work.py fixtures first.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW||'playwright');
const channel=process.argv[2]||'chrome';
const root=path.resolve(process.argv[3]||require('node:os').tmpdir());
const out=path.join(root,'work-'+channel);
fs.mkdirSync(out,{recursive:true});
const file=s=>path.join(out,s);
const url=s=>pathToFileURL(path.resolve(s+'.html')).href;

async function run(browser){
  const ctx=await browser.newContext({offline:true,viewport:{width:1390,height:940},hasTouch:true});
  const p=await ctx.newPage(),errors=[],requests=[];
  p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  p.on('dialog',d=>d.accept());
  p.setDefaultTimeout(8000);
  const el=s=>p.locator(s);
  const click=s=>el(s).click();
  const val=s=>el(s).inputValue();
  const fill=(s,v)=>el(s).fill(String(v));
  const select=(s,v)=>el(s).selectOption(v);
  const ready=()=>el('#wait').waitFor({state:'hidden'});
  async function put(s,inputs){await el(s).setInputFiles(inputs);await ready();}
  async function save(s,name){
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),click(s)]);
    await d.saveAs(file(name));await ready();
    assert.ok(fs.statSync(file(name)).size>100);
  }
  const shot=name=>p.screenshot({path:file(name+'.png')});
  async function drag(x,y,u,v){
    await p.mouse.move(x,y);await p.mouse.down();
    await p.mouse.move(u,v,{steps:7});await p.mouse.up();
  }
  async function handle(id,dx,dy){
    const r=await el('[data-handle='+id+']').boundingBox();
    const x=r.x+r.width/2,y=r.y+r.height/2;
    await drag(x,y,x+dx,y+dy);
  }
  await p.goto(url('index'));
  assert.deepEqual(await el('.suite a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['photo.html','plan.html','merge.html']);
  await click('.suite a:first-child');await p.waitForURL(url('photo'));await el('#presets button').first().waitFor();
  const photo=async(name,color)=>({name,mimeType:'image/png',buffer:Buffer.from(await p.evaluate(color=>{
    const c=document.createElement('canvas');c.width=640;c.height=480;
    const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,640,480);
    g.fillStyle='#103684';g.fillRect(100,200,80,90);
    return c.toDataURL().split(',')[1];
  },color),'base64')});
  const green=await photo('0007.png','#55e5aa'),red=await photo('nv08.PNG','#d33040');
  const presets=el('#presets button');
  assert.equal(await presets.count(),9);
  const vi=new Set(),en=new Set();
  for(let i=0;i<9;i++){
    await presets.nth(i).click();await click('#vi');vi.add(await val('#prompt'));
    await click('#en');en.add(await val('#prompt'));
  }
  assert.equal(vi.size,9);assert.equal(en.size,9);
  await presets.nth(7).click();await fill('#age',72);await put('#references',[green,red]);
  await select('#refs div:nth-child(2) select','3');
  assert.match(await val('#prompt'),/Clothing only/);
  await click('#face');assert.doesNotMatch(await val('#prompt'),/facial geometry/);
  assert.deepEqual(await p.evaluate(async()=>{
    const r=photoRequest();let refused=false;
    try{await provider.generate(r);}catch{refused=true;}
    return [r.references.length,r.references[1].role,provider.available,refused];
  }),[2,'Clothing only',false,true]);
  await click('#favorite');await save('#saveText','prompts.txt');
  await p.reload();assert.equal(await el('#favs div').count(),1);
  assert.equal(await el('#refs canvas').count(),0);
  await click('#favCount');await click('#favs button:first-child');
  assert.match(await val('#prompt'),/72 tuổi/);
  await put('#result',green);await select('#crop','1:1');await click('#rotate');
  await save('#jpg','edited.jpg');await save('#png','edited.png');
  console.log('PASS bilingual prompts, roles, favorites, adapter, edits');

  await p.goto(url('plan'));await click('#demo');
  const n=await el('#layers button').count();
  await p.keyboard.press('Delete');assert.equal(await el('#layers button').count(),n);
  assert.ok(await p.evaluate(()=>anchorPoints(items.find(o=>o.type==='gate')).some(([x,y])=>Math.hypot(x-520,y-720)<3)));
  await put('#background',green);assert.ok(await el('#bgLock').isChecked());
  await click('#bgLock');await click('#bgLock');
  assert.equal(await el('#stock button').count(),10);
  for(const b of await el('#stock button').all()){await b.click();await click('#undo');}
  await click('[data-symbol=fence]');const width=Number(await val('#width'));
  await handle('size',25,9);assert.ok(Number(await val('#width'))>width);
  await handle('rotate',25,6);assert.notEqual(await val('#angle'),'0');
  await click('#dup');await click('[data-align=center]');await click('[data-align=middle]');
  await click('#lock');assert.ok(await el('#delete').isDisabled());await click('#lock');
  const a=await el('#map').boundingBox();
  const dragNorm=(x,y,u,v)=>drag(a.x+x*a.width,a.y+y*a.height,a.x+u*a.width,a.y+v*a.height);
  await dragNorm(.5,.5,.39,.6);
  assert.ok(await p.evaluate(()=>current().x<540));
  await click('#undo');await click('#redo');
  for(const mode of ['line','dashed','dimension','arrow','curve']){
    await click('[data-mode='+mode+']');await dragNorm(.18,.04,.48,.04);
    assert.equal(await p.evaluate(()=>current().type),mode==='dashed'?'line':mode);
  }
  await handle('bend',0,36);assert.ok(Number(await val('#bend'))>80);
  const w=Number(await val('#width'));await handle('end',40,0);assert.ok(Number(await val('#width'))>w);
  await click('[data-mode=text]');await p.mouse.click(a.x+.7*a.width,a.y+.54*a.height);
  await fill('#label','Sân <A> & B');await el('#label').blur();
  await save('#save','map.json');await click('#blank');await put('#open',file('map.json'));
  assert.match(await el('#map').textContent(),/Sân <A> & B/);
  await shot('drawing');
  for(const [fmt,name] of [['SVG','map.svg'],['PNG','map.png'],['PDF','A4.pdf']]){
    await select('#format',fmt);await save('#export',name);
  }
  await select('#paper','A3');await save('#export','A3.pdf');
  const bad=JSON.parse(fs.readFileSync(file('map.json'),'utf8'));
  bad.items[0].src='https://example.invalid/test.png';
  await put('#open',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))});
  assert.match(await el('#status').textContent(),/không hợp lệ/);
  assert.match(await el('#map').textContent(),/CỔNG CHÍNH/);
  console.log('PASS drawing, handles, symbols, background, project and exports');

  await p.goto(url('merge'));await click('#demo');await save('#csv','sample.csv');
  const samples=el('#samples button');
  assert.equal(await samples.count(),6);
  for(let i=0;i<6;i++){
    await samples.nth(i).click();await shot('design-'+i);
  }
  await samples.nth(2).click();await click('#next');assert.equal(await el('#position').textContent(),'2 / 100');
  await fill('#search','HS100');await click('#records button');assert.equal(await el('#position').textContent(),'100 / 100');
  await save('#zip','cards.zip');await save('#pdf','cards.pdf');
  await click('#pack');assert.match(await el('#printHint').textContent(),/10 trang A4/);
  await save('#pdf','packed.pdf');await click('#pack');
  console.log('PASS 6 templates, 100 JPGs, single and packed PDF');
  await put('#sheetFile',file('sample.csv'));assert.match(await el('#stats').textContent(),/Thiếu ảnh 100/);
  const csv='Mã HS;Họ và tên;Lớp\r\nA1;"Trần; ""Bình""";5B\r\na1;;5C\r\nA2;"Đỗ\nAn";4A';
  await put('#sheetFile',{name:'test.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  assert.match(await el('#stats').textContent(),/Thiếu tên 1Trùng mã 2/);
  assert.equal(await val('#field-ten'),'Trần; "Bình"');assert.ok(await el('#pdf').isDisabled());
  await samples.first().click();await click('#issues');assert.equal(await el('#records button').count(),2);
  await click('#correction summary');await fill('#field-ma','A3');await click('#next');await fill('#field-ten','An');
  assert.ok(await el('#pdf').isEnabled());
  await click('#custom summary');await fill('#text-0','LỚP {{lop}}');await click('#restore');
  assert.equal(await val('#text-0'),'{{donvi}}');
  for(const xlsx of ['shared.xlsx','staff.xlsx']){
    await put('#sheetFile',path.join(root,xlsx));
    assert.equal(await val('#field-ma'),'HS02');
    await select('#sheet','1');await ready();
    assert.equal(await val('#field-ma'),'0007');assert.equal(await val('#field-ngay'),'23/12/2026');
  }
  await samples.nth(3).click();
  await put('#faces',[{name:'0007.png',mimeType:'image/png',buffer:Buffer.from('bad image')},red]);
  await el('#stats').getByText('Ảnh lỗi 1').waitFor();
  assert.ok(await el('#pdf').isDisabled());
  await put('#faces',green);
  await p.waitForFunction(()=>$('preview').width===1350);
  assert.doesNotMatch(await el('#stats').textContent(),/Ảnh lỗi/);
  assert.match(await el('#stats').textContent(),/Thiếu ảnh 1/);
  await click('#skip');await p.waitForFunction(()=>$('preview').width===1350);
  await el('#preview').scrollIntoViewIfNeeded();await shot('staff');await save('#zip','staff.zip');
  await put('#sheetFile',{name:'bad.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from('invalid')});
  assert.equal(await val('#field-ma'),'0007');
  assert.match(await el('#status').textContent(),/không hợp lệ/);
  console.log('PASS XLSX, CSV, matching, missing fields, duplicates, corrections, broken files');
  for(const width of [390,320]){
    await p.setViewportSize({width,height:830});
    for(const page of ['index','photo','plan','merge']){
      await p.goto(url(page));
      if(page==='photo'){await el('#presets button').nth(4).tap();assert.equal(await val('#ratio'),'16:9');}
      if(page==='plan'){
        await el('#demo').tap();await el('[data-symbol=gate]').tap();
        await el('#map').scrollIntoViewIfNeeded();
        const r=await el('#map').boundingBox();
        const cdp=await ctx.newCDPSession(p);
        for(const [type,x] of [['touchStart',.5],['touchMove',.4],['touchMove',.3],['touchEnd',0]]){
          const touchPoints=x?[{x:r.x+x*r.width,y:r.y+.5*r.height}]:[];
          await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
        }
        await p.waitForFunction(()=>current()?.x<480);
        await cdp.detach();
      }
      if(page==='merge'){await el('#demo').tap();await el('#next').tap();}
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+' '+width);
      await shot(page+width);
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('PASS touch, narrow screens and offline',channel,browser.version());
}
(async()=>{
  const b=await chromium.launch({channel});
  try{await run(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
