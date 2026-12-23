// Offline, synthetic inputs only. Run verify-print.py fixtures first.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW||'playwright');
const channel=process.argv[2]||'chrome';
const root=path.resolve(process.argv[3]||require('node:os').tmpdir());
const out=path.join(root,'print-'+channel);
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
  const fixture=name=>path.join(root,name);
  const download=async(name)=>{await select('#format',name.split('.').pop());await save('#export',name);};
  const verified=()=>p.waitForFunction(()=>!checking,null,{timeout:45000});
  await p.goto(url('index'));
  assert.deepEqual(await el('.office a').evaluateAll(a=>a.map(x=>x.getAttribute('href'))),['school.html','scan.html','qr.html']);
  await p.goto(url('school'));
  assert.equal(await el('#samples button').count(),18);
  await shot('school');
  await save('#sampleTime','week.csv');await put('#file',file('week.csv'));
  assert.equal(await p.evaluate(()=>lessons.size),35);
  await put('#file',fixture('school.xlsx'));
  assert.deepEqual(await p.evaluate(()=>[lessons.size,lessons.get('0|Chiều|1'),lessons.get('5|Sáng|1')]),[15,'Đạo đức','Ngoại khóa']);
  await el('#colors input').first().fill('#2080a0');
  assert.equal(await p.evaluate(()=>colors.get('Toán')),'#2080a0');
  await fill('#lesson','Tập đọc');await click('#editSlot');
  assert.equal(await p.evaluate(()=>lessons.get('0|Sáng|1')),'Tập đọc');
  await download('school.jpg');
  for(const [i,n] of [[2,2],[3,4]]){
    await select('#sheet',String(i));await ready();
    assert.equal(await p.evaluate(()=>lessons.size),n);
  }
  await select('#sheet','1');await ready();
  assert.equal(await p.evaluate(()=>roster().length),31);
  async function seat(i){
    await el('#sheetView').scrollIntoViewIfNeeded();
    const pos=await p.evaluate(i=>{
      const a=hits[i],r=view.getBoundingClientRect();
      return {x:(a.x+a.w/2)*r.width/1000,y:(a.y+a.h/2)*r.width/1000};
    },i);
    await el('#sheetView').tap({position:pos});
  }
  await seat(0);await seat(4);
  assert.match(await p.evaluate(()=>roster()[0].name),/5$/);
  await fill('#rows','4');await fill('#cols','4');await select('#seats','1');
  assert.equal(await p.evaluate(()=>model(design).capacity),16);
  await click('#mix');await click('#sort');
  await click('[data-id=notebook]');await download('labels.pdf');
  await click('[data-id=cake]');await select('#recipient','4');
  assert.equal(await p.evaluate(()=>model(design).valid.length),1);
  await click('#demo');
  for(let i=0;i<18;i++){
    await el('#samples button').nth(i).click();
    await download('design-'+i+'.png');
  }
  console.log('PASS school tables, roster, 18 layouts, 31 pupils and touch seating');

  await p.goto(url('scan'));await click('#demo');await click('#remove');
  await put('#camera',fixture('front.png'));
  const corners=await p.evaluate(()=>current().corners);
  [[151,96],[938,152],[1009,677],[79,705]].forEach(([x,y],i)=>{
    assert.ok(Math.hypot(x-corners[i][0]*1100,y-corners[i][1]*820)<5);
  });
  await el('#before').scrollIntoViewIfNeeded();
  const b=await el('#before').boundingBox(),x=b.x+b.width*corners[0][0],y=b.y+b.height*corners[0][1];
  await drag(x,y,x+32,y+20);assert.ok((await p.evaluate(()=>current().corners[0][0]))>corners[0][0]+.035);
  await click('#full');await click('#rotate');assert.deepEqual(await p.evaluate(()=>current().corners[0]),[0,1]);
  await click('#detect');await put('#files',[fixture('back.png'),fixture('front.png')]);
  await click('#down');await click('#up');
  await click('[data-mode=gray]');await click('#apply');
  assert.ok(await p.evaluate(()=>documents.every(d=>d.mode==='gray')));
  await click('[data-mode=bw]');
  assert.ok(await p.evaluate(()=>{
    const c=$('after'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return d.every(v=>v===0||v===255);
  }));
  await click('[data-mode=color]');await fill('#strength','100');await click('#apply');
  await select('#layout','pair');await select('#dimensions','custom');await fill('#mmH','180');
  assert.ok(await el('#export').isDisabled());
  await fill('#mmH','54');await fill('#mmW','85.6');
  await el('#stripScan button').first().click();await shot('scan');
  await click('#paperView');await download('flatten.png');await download('scan.pdf');
  console.log('PASS scan corner fitting, edit, modes, ordering and A4 exports');

  await p.goto(url('qr'));await verified();
  await click('#demo');await verified();assert.equal(await el('#list button').count(),12);
  await save('#sample','sample.csv');await put('#file',file('sample.csv'));await verified();
  await put('#file',fixture('qr.xlsx'));await verified();
  await put('#logo',fixture('logo.png'));await verified();
  assert.match(await el('#proof').textContent(),/25 \/ 25/);
  await download('label.png');await download('label.svg');
  await download('qr.zip');await click('#paperView');await el('#labelView').waitFor();await shot('qr');
  await click('#next');await download('qr.pdf');
  await click('#single');await fill('#content','');await verified();assert.ok(await el('#export').isDisabled());
  await click('#onlyBad');assert.equal(await el('#list button').count(),1);
  await fill('#content','Đã sửa');await verified();assert.ok(await el('#export').isEnabled());
  await click('#clearLogo');
  for(const layout of ['folder','device','square']){
    await select('#layout',layout);await verified();assert.match(await el('#proof').textContent(),/25 \/ 25/);
  }
  await select('#layout','asset');
  const csv=['Mã,Nội dung',...Array.from({length:100},(_,i)=>'HS'+(i+1)+',Lớp 4A - '+(i+1))].join('\r\n');
  await put('#file',{name:'100.csv',mimeType:'text/csv',buffer:Buffer.from(csv)});
  await verified();assert.match(await el('#proof').textContent(),/100 \/ 100/);
  await download('hundred.pdf');
  console.log('PASS QR XLSX, CSV, 6 payload types, logo, layouts, decode and failed row');
  for(const width of [1024,768,390,320]){
    await p.setViewportSize({width,height:844});
    for(const page of ['index','school','scan','qr']){
      await p.goto(url(page));
      if(page==='scan')await el('#demo').tap();
      if(page==='school'){await el('[data-id=desks]').tap();await seat(0);await seat(3);}
      if(page==='qr'){await verified();await el('#add').tap();await fill('#content','Thư viện');await verified();}
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+' '+width);
      await shot(page+width);
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('PASS mobile, touch, offline',channel,browser.version());
}
(async()=>{
  const browser=await chromium.launch({channel});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
