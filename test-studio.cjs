// Run with Node + Playwright from the project directory. No server or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium}=require(process.env.PW || 'playwright');
const channel=process.argv[2] || 'chrome';
const out=path.resolve(process.argv[3] || require('node:os').tmpdir(), 'studio-'+channel);
fs.mkdirSync(out,{recursive:true});
const local=file=>pathToFileURL(path.resolve(file)).href;
const shared=fs.readFileSync('files.js','utf8').replaceAll('\r','');
const old=fs.readFileSync('tao_anh_the.html','utf8').replaceAll('\r','');
for(const [start,end] of [['function gridPack','function layoutSheet'],['async function jpegWithDpi','function download(blob, name) { MOBI.save']]){
  assert(shared.includes(old.slice(old.indexOf(start),old.indexOf(end)).trim()));
}

async function run(browser) {
  const ctx=await browser.newContext({offline:true,viewport:{width:1320,height:920},acceptDownloads:true});
  const p=await ctx.newPage(), errors=[], network=[];
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>{errors.push(e.message);console.log('Page error',e.message);});
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  p.on('dialog',d=>d.accept());
  const by=id=>p.locator('#'+id);
  const shot=name=>p.screenshot({path:path.join(out,name+'.png')});
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  async function save(id,name,w,h){
    const [d]=await Promise.all([p.waitForEvent('download'),by(id).click()]);
    const filename=path.join(out,name);
    await d.saveAs(filename);
    if(w){
      const info=await p.evaluate(async url=>{
        const img=new Image();img.src=url;await img.decode();return [img.naturalWidth,img.naturalHeight];
      },local(filename));
      assert.deepEqual(info,[w,h]);
    }
    console.log(name,w||'',h||'');
  }
  async function fixture(name,w,h,color){
    const b64=await p.evaluate(([w,h,color])=>{
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,w,h);
      g.fillStyle='#ffd600';g.beginPath();g.arc(w/2,h/2,Math.min(w,h)/5,0,Math.PI*2);g.fill();
      return c.toDataURL().split(',')[1];
    },[w,h,color]);
    return {name,mimeType:'image/png',buffer:Buffer.from(b64,'base64')};
  }
  async function upload(id,files){
    await by(id).setInputFiles(files);
    await p.locator('main:not([inert])').waitFor();
  }
  await p.goto(local('index.html'));
  await fits();
  const routes=await p.locator('.tools a:not([href^="studio"])').evaluateAll(as=>as.map(a=>a.href));
  assert.equal(routes.length,4);
  for(const url of routes){
    await p.goto(url);
    assert(await p.locator('h1').isVisible());
    assert.equal(await by('file').count(),1);
    console.log(await p.title());
  }
  assert.deepEqual(errors,[]);
  console.log('Legacy requests',network.splice(0));
  await p.goto(local('index.html'));
  await p.locator('.hero').click();
  await by('demo').click();
  await fits();
  await shot('editor');
  await save('png','poster.png',1920,1080);
  await by('title').fill('Nguyễn Đỗ Hà • Lớp 5');
  await p.locator('button[aria-label="Xanh lá"]').click();
  await by('save').click();
  await p.locator('button[aria-label="Xanh lam"]').click();
  await by('title').fill('Ngày khai giảng '.repeat(80));
  await by('warning').waitFor();
  assert((await by('warning').innerText()).includes('tràn'));
  await by('restore').click();
  assert.equal(await by('color').inputValue(),'#146756');
  assert.equal(await by('title').inputValue(),'Nguyễn Đỗ Hà • Lớp 5');
  assert.deepEqual(await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem(localStorage.key(0)))).sort()),['color','kicker','subtitle','title']);
  const wide=await fixture('Đồi xanh.png',6000,4000,'#008580');
  const tall=await fixture('Ánh sáng.png',800,1300,'#b34758');
  await upload('files',wide);
  await save('jpg','landscape.jpg',1920,1080);
  await p.locator('[data-layout=card]').click();
  await upload('files',tall);
  await save('png','square.png',1600,1600);
  await by('zoom').press('End');
  const box=await by('canvas').boundingBox();
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await p.mouse.down();await p.mouse.move(box.x+box.width*.6,box.y+box.height/2);await p.mouse.up();
  assert(Number(await by('x').inputValue())<50);
  await by('clear').click();
  await p.locator('[data-layout=paper]').click();
  await upload('files',[wide,tall]);
  await by('caption').fill('Học sinh lớp 4A • Đỗ Hà');
  await save('png','appendix.png',2480,3508);
  await save('jpg','appendix.jpg',2480,3508);
  await save('pdf','appendix.pdf');
  await p.locator('a[href="#ai"]').click();
  await by('topic').fill('Cổng trường buổi sáng');
  await by('ratio').selectOption('1:1');
  await upload('ref',tall);
  assert.match(await by('prompt').inputValue(),/tham chiếu/);
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.copied=v}}));
  await by('copy').click();
  assert.equal(await p.evaluate(()=>window.copied),await by('prompt').inputValue());
  await p.evaluate(()=>navigator.clipboard.writeText=async()=>{throw Error('denied')});
  await by('copy').click();
  assert(await by('prompt').evaluate(t=>t.selectionEnd===t.value.length && t.selectionStart===0));
  await by('removeRef').click();
  assert.doesNotMatch(await by('prompt').inputValue(),/tham chiếu/);
  await upload('result',wide);
  await p.waitForURL('**#mau');
  await by('preview').waitFor();
  assert.equal(await by('fileName').innerText(),'Đồi xanh');
  await p.locator('a[href="#lo"]').click();
  await by('batch').waitFor();
  await upload('files',[wide,tall,wide,tall,wide]);
  await by('names').fill('Đỗ Hà\nĐỗ Hà\nMai/An\n\nNguyễn Hồng');
  await by('person').fill('Tạm');
  assert((await by('names').inputValue()).startsWith('Tạm'));
  await by('person').fill('Đỗ Hà');
  await by('later').click();
  assert.equal(await by('fileName').innerText(),'Đồi xanh');
  await by('earlier').click();
  await by('copies').selectOption('12');
  await by('size').selectOption('40');
  await save('zip','portraits.zip');
  await save('jpg','batch.jpg',2480,3508);
  await by('next').click();
  assert.match(await by('page').innerText(),/Trang 2/);
  await shot('batch');
  await p.evaluate(()=>window.print=()=>window.didPrint=true);
  await by('print').click();
  await p.waitForFunction(()=>window.didPrint);
  const total=await p.locator('#printing img').count();
  assert.equal(total,4);
  await p.pdf({path:path.join(out,'print.pdf'),preferCSSPageSize:true,printBackground:true});
  await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  await by('remove').click();
  assert.equal((await by('names').inputValue()).split('\n').length,4);
  await by('clear').click();
  const broken={name:'broken.jpg',mimeType:'image/jpeg',buffer:Buffer.from('test')};
  await upload('files',broken);
  assert.match(await by('status').innerText(),/Không đọc/);
  await upload('files',tall);
  await by('names').fill('Hà\nMai\nMinh\nĐức');
  await upload('files',[tall,broken,tall]);
  assert.match(await by('loadError').innerText(),/broken.jpg/);
  assert.equal(await p.locator('#strip button').count(),1);
  assert.equal(await by('names').inputValue(),'Hà\nMai\nMinh\nĐức');
  await upload('files',[tall,tall,tall]);
  assert.equal(await p.locator('#strip button').count(),4);
  assert(await by('loadError').isHidden());
  await by('clear').click();
  // 60 distinct colour codes, 12 copies each, 16 portraits per A4 sheet.
  p.setDefaultTimeout(120000);
  const batch=[];
  for(let i=0;i<60;i++){
    const color=[30+50*(i%5),30+60*(Math.floor(i/5)%4),30+90*Math.floor(i/20)];
    batch.push(await fixture('Học sinh '+(i+1)+'.png',400,600,'rgb('+color.join(',')+')'));
  }
  await upload('files',[...batch,batch[0]]);
  assert.match(await by('status').innerText(),/Bỏ qua 1 ảnh/);
  assert.equal(await p.locator('#strip button').count(),60);
  await by('names').fill(batch.map(f=>f.name.slice(0,-4)).join('\n'));
  assert.equal(await by('page').innerText(),'Trang 1 / 45');
  await save('zip','class.zip');
  await by('pdf').click();
  await by('cancel').click();
  await by('progressBox').waitFor({state:'hidden'});
  assert.equal(await p.locator('#strip button').count(),60);
  await save('pdf','class.pdf');
  await by('progressBox').waitFor({state:'hidden'});
  await by('clear').click();
  p.setDefaultTimeout(6500);
  await p.setViewportSize({width:375,height:812});
  await p.goto(local('index.html'));
  await fits(); await shot('phone-home');
  await p.locator('.hero').click();
  await by('demo').click();
  await fits();await shot('phone');
  await by('title').fill('Khai giảng năm học');
  await by('subtitle').fill('Đón học sinh lớp Một');
  await by('subtitle').blur();
  await p.locator('[data-layout=paper]').click();
  await fits();await shot('phone-paper');
  await save('jpg','mobile.jpg',2480,3508);
  for(const hash of ['ai','lo','mau']){
    await p.locator('a[href="#'+hash+'"]').click();
    await p.locator('a[aria-current][href="#'+hash+'"]').waitFor();
    if(hash==='lo')await by('demo').click();
    await fits();await shot('phone-'+hash);
    await p.setViewportSize({width:320,height:700});
    await fits();await p.setViewportSize({width:375,height:812});
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(network,[]);
  const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true});
  await phone.goto(local('studio.html'));
  await phone.locator('#demo').tap();
  await phone.locator('[data-layout=card]').tap();
  await phone.locator('#zoom').scrollIntoViewIfNeeded();
  await phone.locator('#zoom').tap();
  await phone.locator('#center').tap();
  assert.equal(await phone.locator('#zoom').inputValue(),'100');
  await phone.locator('a[href="#lo"]').tap();
  await phone.locator('#batch').waitFor();
  await phone.locator('#demo').tap();
  await phone.locator('#portrait').scrollIntoViewIfNeeded();
  await phone.screenshot({path:path.join(out,'phone-portrait.png')});
  await phone.close();
  console.log('PASS',browser.version(),out);
}
(async()=>{
  const browser=await chromium.launch({channel});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
