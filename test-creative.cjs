// Offline end-to-end tests. Synthetic pixels and metadata only.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PW||'playwright');
const channel=process.argv[2]||'chrome';
const out=path.resolve(process.argv[3]||require('node:os').tmpdir(),'creative-'+channel);
fs.mkdirSync(out,{recursive:true});
const file=s=>path.join(out,s);
const url=s=>pathToFileURL(path.resolve(s+'.html')).href;

// Little-endian EXIF with an orientation and a GPS IFD containing a fictional latitude.
function tagJpeg(jpeg){
  const t=Buffer.alloc(80);
  t.write('II');t.writeUInt16LE(42,2);t.writeUInt32LE(8,4);
  t.writeUInt16LE(2,8);
  function entry(pos,tag,type,n,value){
    t.writeUInt16LE(tag,pos);t.writeUInt16LE(type,pos+2);
    t.writeUInt32LE(n,pos+4);t.writeUInt32LE(value,pos+8);
  }
  entry(10,274,3,1,1);entry(22,34853,4,1,38);
  t.writeUInt16LE(1,38);entry(40,2,5,3,56);
  [10,1,15,1,12,1].forEach((v,i)=>t.writeUInt32LE(v,56+i*4));
  const app=Buffer.from([255,225,0,88,69,120,105,102,0,0]);
  return Buffer.concat([jpeg.subarray(0,2),app,t,jpeg.subarray(2)]);
}

async function run(browser){
  const ctx=await browser.newContext({offline:true,viewport:{width:1400,height:930}});
  const p=await ctx.newPage(),errors=[],requests=[];
  p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  p.on('dialog',d=>d.accept());
  p.setDefaultTimeout(10000);
  const el=s=>p.locator(s);
  const click=s=>el(s).click();
  const fill=(s,v)=>el(s).fill(String(v));
  const select=(s,v)=>el(s).selectOption(v);
  const ready=()=>el('#wait').waitFor({state:'hidden'});
  const upload=async(s,a)=>{await el(s).setInputFiles(a);await ready();};
  const shot=name=>p.screenshot({path:file(name+'.png')});
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  async function save(id,name){
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:20000}),click('#'+id)]);
    await d.saveAs(file(name));await ready();
    assert(fs.statSync(file(name)).size>100);
    return d.suggestedFilename();
  }
  async function drag(x,y,u,v){
    await el('#board').scrollIntoViewIfNeeded();
    const r=await el('#board').boundingBox();
    await p.mouse.move(r.x+r.width*x,r.y+r.height*y);
    await p.mouse.down();
    await p.mouse.move(r.x+r.width*u,r.y+r.height*v,{steps:5});
    await p.mouse.up();
  }
  await p.goto(url('index'));
  await fits();await shot('home');
  assert.equal(await el('.creative a').count(),3);
  async function fixture(name,w,h,color,mimeType='image/png'){
    const b=await p.evaluate(([w,h,color,type])=>{
      const c=document.createElement('canvas');c.width=w;c.height=h;
      const g=c.getContext('2d');
      if(color==='noise'){
        const pixels=g.createImageData(w,h);let v=17;
        for(let i=0;i<pixels.data.length;i++){
          v=(v*16807)%2147483647;pixels.data[i]=(i%4===3)?255:v%256;
        }
        g.putImageData(pixels,0,0);
      }else{
        g.fillStyle=color;g.fillRect(0,0,w,h);
        if(w===1200){g.fillStyle='#ff00ff';g.fillRect(480,300,240,200);}
      }
      return c.toDataURL(type,.96).split(',')[1];
    },[w,h,color,mimeType]);
    const buffer=Buffer.from(b,'base64');
    return {name,mimeType,buffer};
  }
  const input=await fixture('Học sinh.png',1200,800,'#00a499');
  const logo=await fixture('Logo.png',100,100,'#ff7000');
  const noise=await fixture('Dữ liệu.jpg',1050,780,'noise','image/jpeg');
  noise.buffer=tagJpeg(noise.buffer);fs.writeFileSync(file('source.jpg'),noise.buffer);

  await click('.creative a[href="poster.html"]');
  await el('#gallery button').first().waitFor();
  const count=await el('#gallery button').count();
  assert.equal(count,22);
  for(let i=0;i<count;i++){
    await el('#gallery button').nth(i).click();
    assert.equal(await el('#warning').innerText(),'');
    await save('export','template-'+i+'.png');
  }
  await select('#filter','Giấy khen');
  assert.equal(await el('#gallery button').count(),2);
  await el('#gallery button').first().click();
  await select('#format','PDF');await save('export','certificate.pdf');
  await click('#addText');await fill('#words','Đặng Thùy Dương');
  await el('#words').blur();
  for(const prop of ['curve','outline','shadow'])await el('[data-prop='+prop+']').press('ArrowRight');
  await click('#dup');await click('#hide');await click('#undo');await click('#redo');await click('#hide');
  await click('#lock');assert(await el('#words').isDisabled());await click('#lock');
  await click('#down');await click('#up');
  await click('#controls summary');await click('[data-at=top]');
  await upload('#addPhoto',input);
  await upload('#replace',logo);
  await select('[data-prop=effect]','bw');
  const x=await el('[data-prop=x]').inputValue();
  await drag(.5,.5,.61,.59);
  assert.notEqual(await el('[data-prop=x]').inputValue(),x);
  await click('#undo');assert.equal(await el('[data-prop=x]').inputValue(),x);
  await click('#redo');
  await select('#format','JPG');await save('export','before.jpg');
  await save('save','design.json');await click('#del');
  await upload('#open',file('design.json'));
  await save('export','after.jpg');
  assert(fs.readFileSync(file('after.jpg')).equals(fs.readFileSync(file('before.jpg'))));
  await upload('#open',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  assert.match(await el('#status').innerText(),/hợp lệ/);
  await shot('poster');
  console.log('PASS 22 designs, layers, drag, project round trip');

  await p.goto(url('batch'));
  await upload('#files',[noise,input]);
  await fill('#width',640);await fill('#target',55);
  await fill('#prefix','Lớp Bốn');await fill('#from',9);
  await save('zip','batch.zip');
  await fill('#target','');await el('#stripExif').uncheck();
  await save('one','kept.jpg');await el('#stripExif').check();
  await save('one','removed.jpg');
  await select('#unit','cm');await fill('#width',5.08);await fill('#height',2.54);
  await select('#fit','crop');await select('#format','PNG');
  await upload('#logo',logo);await select('#position','tl');
  await el('#opacity').press('End');await fill('#water','Văn phòng');
  await save('one','mark.png');await save('zip','stamp.zip');
  await select('#format','WebP');await select('#position','tile');
  await save('one','tile.webp');
  await click('#reset');await fill('#target',1);
  await click('#zip');await ready();
  assert.match(await el('#warning').innerText(),/giới hạn/);
  await el('#shrink').check();await save('one','tiny.jpg');
  await click('#reset');await click('#clear');
  const large=await fixture('Ảnh lớn.png',6000,4000,'#fbab15');
  await upload('#files',[large,large,large]);
  await fill('#height',400);await select('#format','WebP');
  await save('zip','large.zip');
  await shot('batch');console.log('PASS compression, rename, logo, EXIF, ZIP');

  await p.goto(url('guide'));
  await upload('#files',[input,logo,input]);
  await fill('#title','Hướng dẫn điền biểu mẫu');
  await fill('#caption','Mở tệp và kiểm tra các mục bắt buộc');
  for(const [i,tool] of ['arrow','line','curve','rect','ellipse','number','number','mask'].entries()){
    await click('[data-tool='+tool+']');
    if(tool==='mask')await drag(.36,.3,.64,.7);
    else if(tool==='number')await drag(.84,.1+i*.11,.84,.1+i*.11);
    else await drag(.05,.08+i*.17,.31,.2+i*.17);
  }
  await click('#undo');await click('#redo');
  await click('[data-tool=text]');await fill('#annotation','Nhấn vào đây');await drag(.68,.12,.68,.12);
  await save('single','redacted.png');
  await select('#format','JPG');await save('single','redacted.jpg');
  await click('#next');await click('#prev');
  assert.match(await el('#caption').inputValue(),/bắt buộc/);
  await save('long','guide.jpg');await save('pdf','guide.pdf');
  await select('#perPage','3');await save('pdf','guide-three.pdf');
  await shot('guide');
  await p.evaluate(async()=>{
    const data=new DataTransfer();
    const c=document.createElement('canvas');c.width=250;c.height=180;
    const b=await new Promise(r=>c.toBlob(r));
    data.items.add(new File([b],'paste.png',{type:'image/png'}));
    document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data}));
  });
  await ready();assert.equal(await el('#steps button').count(),4);
  // Never request access to the operator's actual screen or clipboard.
  await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=640;c.height=480;
    c.getContext('2d').fillRect(0,0,640,480);
    Object.defineProperty(navigator,'mediaDevices',{value:{
      getDisplayMedia:async()=>{
        window.testStream=c.captureStream(10);
        requestAnimationFrame(()=>c.getContext('2d').fillRect(0,0,12,12));
        return window.testStream;
      }
    }});
  });
  await click('#capture');
  await el('#steps button').nth(4).waitFor();
  assert(await p.evaluate(()=>testStream.getTracks().every(t=>t.readyState==='ended')));
  await p.evaluate(()=>navigator.mediaDevices.getDisplayMedia=async()=>{throw Error('denied');});
  await click('#capture');assert.match(await el('#status').innerText(),/Chưa chụp/);
  console.log('PASS guide, masks, synthetic clipboard and capture');

  const phone=await ctx.newPage();
  phone.on('pageerror',e=>errors.push(e.message));
  for(const name of ['index','poster','batch','guide']){
    await phone.goto(url(name));
    if(name==='batch'||name==='guide')await phone.locator('#demo').click();
    for(const width of [320,375,768,1024]){
      await phone.setViewportSize({width,height:820});
      assert(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' '+width);
      if(width===375)await phone.screenshot({path:file(name+'-mobile.png')});
    }
  }
  const touch=await browser.newPage({offline:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844}});
  await touch.goto(url('guide'));await touch.locator('#demo').tap();
  await touch.locator('[data-tool=number]').tap();await touch.locator('#board').tap();
  assert(await touch.locator('#undo').isEnabled());
  await touch.goto(url('poster'));await touch.locator('#addText').tap();
  await touch.locator('#words').fill('Thiết kế trên điện thoại');
  assert(await touch.locator('#undo').isEnabled());
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('PASS mobile and offline',channel,browser.version());
}
(async()=>{
  const browser=await chromium.launch({channel});
  try{await run(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
