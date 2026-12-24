// IMG-18. Thử với ComfyUI THẬT đang chạy trên máy này, qua mo-cung-comfyui.py. Không có máy chủ
// giả ở đây: không thấy ComfyUI hoặc mô hình thì thoát mã 2 và in CHƯA THỬ, không in PASS.
//   node test-comfy-real.cjs [chrome|msedge] ../work [http://127.0.0.1:8188]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {chromium}=require(process.env.PW||'playwright');
const channel=process.argv[2]||'chrome',out=path.join(path.resolve(process.argv[3]||'.'),'comfy-real'),comfy=process.argv[4]||'http://127.0.0.1:8188',LONG=40*60000;
fs.mkdirSync(out,{recursive:true});
const get=p=>fetch(comfy+p).then(r=>r.json());
(async()=>{
  let stats,models;
  try{stats=await get('/system_stats');models=await get('/models/checkpoints');}catch{}
  if(!stats?.system?.comfyui_version||!models?.length){console.log('CHƯA THỬ: không có ComfyUI thật hoặc chưa có checkpoint tại '+comfy);process.exit(2);}
  console.log('ComfyUI '+stats.system.comfyui_version+' • '+stats.devices[0]?.name+' • '+models.join(', '));
  const bridge=spawn(process.env.PYTHON||'python',['mo-cung-comfyui.py','--khong-mo','--port','8775','--comfy',comfy]);
  let browser,code=0;
  try{
    const base=await new Promise((ok,no)=>{let s='';bridge.stdout.on('data',d=>{s+=d;const m=/http:\/\/127\.0\.0\.1:877\d/.exec(s);if(m)ok(m[0]);});bridge.on('exit',()=>no(Error('Cầu nối không mở được')));});
    // Trang lạ không được đi qua cầu nối.
    const raw=(headers,p='/comfy/queue')=>new Promise(ok=>require('node:http').get(base+p,{headers},r=>{r.resume();ok(r.statusCode);}));
    assert.equal(await raw({Origin:'https://evil.example'}),403);assert.equal(await raw({Host:'evil.example:8775'}),403);
    assert.equal(await raw({'Sec-Fetch-Site':'cross-site'}),403);assert.equal(await raw({},'/comfy/manager/reboot'),404);assert.equal(await raw({},'/.git/config'),404);
    browser=await chromium.launch({channel});
    const p=await browser.newPage({viewport:{width:1390,height:940}}),errors=[],notes=new Set();
    p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.setDefaultTimeout(30000);
    await p.goto(base+'/restore.html#ket-noi');
    await p.exposeFunction('note',s=>{const k=s.replace(/\d+/g,'#');if(!notes.has(k)){notes.add(k);console.log('  tiến trình: '+s);}});
    await p.evaluate(()=>new MutationObserver(()=>note(document.getElementById('message').textContent)).observe(document.getElementById('message'),{childList:true,characterData:true,subtree:true}));
    const ready=()=>p.locator('#wait').waitFor({state:'hidden',timeout:LONG}),click=s=>p.locator(s).click(),ev=f=>p.evaluate(f);
    await click('#demo');await ready();
    await p.selectOption('#adapter','comfy');assert.equal(await p.inputValue('#address'),base+'/comfy');
    await click('#probe');await ready();
    console.log('  '+await p.textContent('#serverNote'));
    assert.deepEqual(await ev(()=>[...model.options].map(o=>o.value)),models);
    const fast=models.find(m=>/turbo|lightning/i.test(m))||models[0];await p.selectOption('#model',fast);
    await p.selectOption('#aiSize','768');await p.fill('#seed','20261224');await p.fill('#strength','40');

    // Hủy khi còn chờ hoặc vừa chạy: việc khác trên máy chủ phải còn nguyên.
    const before=await get('/queue'),others=[...before.queue_running,...before.queue_pending].map(v=>v[1]);
    await click('#generate');await p.waitForFunction(()=>/chờ|nạp|bước|chuẩn bị/i.test(document.getElementById('message').textContent),null,{timeout:60000});
    await click('#stop');await ready();
    // ComfyUI chỉ dừng ở ranh giới giữa hai nút hoặc hai bước, nên đang nạp mô hình thì phải chờ nạp xong.
    const from=Date.now();let now,mine;
    do{await p.waitForTimeout(1000);const later=await get('/queue');now=[...later.queue_running,...later.queue_pending];mine=now.filter(v=>JSON.stringify(v).includes('cong-cu-anh'));}while(mine.length&&Date.now()-from<90000);
    assert.equal(mine.length,0,'việc đã hủy vẫn còn trong hàng đợi');
    const done=Object.values(await get('/history?max_items=8')).filter(v=>JSON.stringify(v.prompt).includes('cong-cu-anh')).at(-1);
    if(done)assert.ok(done.status.messages.some(m=>m[0]==='execution_interrupted'),'việc của trang chạy hết thay vì dừng');
    console.log('  dừng sau '+Math.round((Date.now()-from)/1000)+' giây, '+(done?'ComfyUI ghi là bị ngắt':'rút khỏi hàng đợi khi chưa chạy'));
    for(const id of others){
      if(now.some(v=>v[1]===id))continue;
      const h=(await get('/history/'+id))[id];
      assert.ok(!(h?.status?.messages||[]).some(m=>m[0]==='execution_interrupted'),'đã ngắt nhầm việc khác');
    }
    assert.equal(await ev(()=>project.versions.length),0);
    console.log('PASS hủy đúng việc của trang, '+others.length+' việc khác không bị ngắt');

    // Sửa cả ảnh.
    let t=Date.now();await click('#generate');await ready();
    assert.equal(await ev(()=>project.versions.length),1,await p.textContent('#status'));
    const grab=async name=>{const s=await ev(()=>{const c=surface(baseSrc().width,baseSrc().height);c.getContext('2d').drawImage(baseSrc(),0,0);return c.toDataURL('image/png');});fs.writeFileSync(path.join(out,name),Buffer.from(s.split(',')[1],'base64'));};
    await grab('img2img.png');console.log('PASS image-to-image bằng '+fast+', '+Math.round((Date.now()-t)/1000)+' giây kể cả chờ');

    // Sửa trong mặt nạ: ngoài vùng phải giữ nguyên điểm ảnh đã gửi.
    await ev(()=>{state=copy(project.versions[0].state);state.base=project.original;state.regions=[{id:'m1',type:'mark',shape:'ellipse',box:[.02,.12,.3,.24],feather:0,off:false}];sync();showTab('ai');});
    await p.check('#sendMask');await p.fill('#strength','85');assert.match(await p.textContent('#flowNote'),/trong mặt nạ/);
    await ev(()=>{manual={vi:null,en:'a flat illustration of a warm evening sky with one hot air balloon'};refreshAi();});
    t=Date.now();await click('#generate');await ready();
    assert.equal(await ev(()=>project.versions.length),2,await p.textContent('#status'));
    await grab('inpaint.png');
    const diff=await ev(async()=>{
      const sent=await createImageBitmap(await cleanJpeg(originalSrc())),w=sent.width,h=sent.height,px=s=>{const c=surface(w,h);c.getContext('2d').drawImage(s,0,0);return c.getContext('2d').getImageData(0,0,w,h).data;},a=px(sent),b=px(baseSrc()),m=regionMask({shape:'ellipse',box:[.02,.12,.3,.24]},{x:0,y:0,w:1,h:1},w,h,0);
      let out=0,sum=0,n=0;for(let i=0;i<w*h;i++)for(let q=0;q<3;q++){const d=Math.abs(a[i*4+q]-b[i*4+q]);if(!m[i])out=Math.max(out,d);else if(m[i]===1){sum+=d;n++;}}
      return {size:[w,h],outside:out,inside:sum/n};
    });
    assert.equal(diff.outside,0);assert.ok(diff.inside>4,'trong vùng không đổi');
    console.log('PASS inpainting, trong vùng đổi '+diff.inside.toFixed(1)+'/255, ngoài vùng đổi 0, '+diff.size.join('×')+' px, '+Math.round((Date.now()-t)/1000)+' giây');
    // Lỗi thật từ máy chủ phải hiện thành lỗi, không thành ảnh.
    await p.setInputFiles('#workflow',{name:'sai.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({1:{class_type:'LoadImage',inputs:{image:'%image%'}},2:{class_type:'NutKhongCo',inputs:{x:['1',0]}}}))});
    await ready();await ev(()=>showTab('ai'));await p.uncheck('#sendMask');await click('#generate');await ready();
    assert.match(await p.textContent('#status'),/lỗi 400/);assert.equal(await ev(()=>project.versions.length),2);console.log('PASS báo đúng lỗi thật: '+await p.textContent('#status'));
    await p.screenshot({path:path.join(out,'page.png')});
    assert.ok([...notes].some(n=>/bước/.test(n)),'không nhận được tiến trình từng bước');assert.deepEqual(errors,[]);
    console.log('PASS ComfyUI THẬT • '+channel+' '+browser.version());
  }catch(e){console.error(e);code=1;}
  finally{await browser?.close();bridge.kill();}
  process.exit(code);
})();
