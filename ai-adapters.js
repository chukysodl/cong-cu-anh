'use strict';
// IMG-16. Mỗi dịch vụ là một adapter độc lập trong aiAdapters. Hai loại:
//  kind:'export'  soạn gói để người dùng tự gửi. Không có generate().
//  kind:'local'   gọi máy chủ trên chính máy này, chỉ khi người dùng bấm nút.
// Adapter phải ném lỗi khi thiếu kết quả. Không có ảnh thay thế hay kết quả giả lập.
// Mã thông báo tùy chọn chỉ nằm trong ô nhập của phiên, không ghi vào dự án hoặc bộ nhớ.

// Request: {task, promptVi, promptEn, negative, ratio, width, height, strength, seed,
//           images:[{file,label,role,roleEn}], mask:Blob|null}
const isLoopback=host=>/^(localhost|127\.0\.0\.1)$/i.test(host);
function localBase(value){
  let u;
  try{u=new URL(String(value).trim());}catch{throw Error('Địa chỉ máy chủ chưa hợp lệ. Ví dụ http://127.0.0.1:7860');}
  if(u.protocol!=='http:'||!isLoopback(u.hostname)||u.username||u.password)
    throw Error('Chỉ nhận địa chỉ http trên máy này, localhost hoặc 127.0.0.1.');
  return u.origin+u.pathname.replace(/\/+$/,'');
}
async function localFetch(url,options={},signal){
  if(!isLoopback(new URL(url).hostname))throw Error('Máy chủ cục bộ trả về địa chỉ ngoài máy này. Đã chặn.');
  let res;
  try{res=await fetch(url,{...options,signal,credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});}
  catch(e){
    if(signal?.aborted)throw Error('Đã dừng yêu cầu.');
    throw Error('Không kết nối được máy chủ. Kiểm tra dịch vụ đang chạy, đúng cổng và đã cho phép CORS từ trang này.');
  }
  if(!res.ok){
    const text=await res.text().catch(()=>'');
    throw Error('Máy chủ cục bộ báo lỗi '+res.status+'. '+(comfyErrors(text)||text.replace(/\s+/g,' ').slice(0,160)));
  }
  return res;
}
const jsonBody=(data,headers={})=>({method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)});
async function base64(blob){
  const bytes=new Uint8Array(await blob.arrayBuffer());
  let s='';
  for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return btoa(s);
}
function imageFrom64(value){
  if(typeof value!=='string'||!value)throw Error('Máy chủ không trả về ảnh.');
  let raw;
  try{raw=atob(value.replace(/^data:[^,]*,/,''));}catch{throw Error('Dữ liệu ảnh trả về bị hỏng.');}
  const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
  const type=bytes[0]===137&&bytes[1]===80?'image/png':bytes[0]===255&&bytes[1]===216?'image/jpeg':
    bytes[0]===82&&bytes[8]===87?'image/webp':'';
  if(!type)throw Error('Máy chủ trả về định dạng không phải PNG, JPG hoặc WebP.');
  return new Blob([bytes],{type});
}
const pause=(ms,signal)=>new Promise((resolve,reject)=>{
  const stop=()=>{clearTimeout(t);reject(Error('Đã dừng yêu cầu.'));};
  const t=setTimeout(()=>{signal?.removeEventListener('abort',stop);resolve();},ms);
  if(signal?.aborted)stop();else signal?.addEventListener('abort',stop,{once:true});
});
const fileNames=req=>req.images.map((r,i)=>String(i+1).padStart(2,'0')+'-'+(plainName(r.label)||'anh')+'.'+(({'image/png':'png','image/webp':'webp'})[r.file.type]||'jpg'));
const plainName=s=>String(s).toLowerCase().replaceAll('đ','d').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);

const aiAdapters=Object.freeze([
  {
    id:'chatgpt',name:'ChatGPT',kind:'export',site:'https://chatgpt.com/',
    steps:['Tải gói ZIP rồi giải nén.','Mở ChatGPT, đính kèm ảnh theo số thứ tự trong tên tệp.','Dán nội dung yêu cầu và gửi.','Tải ảnh kết quả về máy, sau đó bấm Nhập ảnh kết quả.'],
    format(req,lang){
      const names=fileNames(req),en=lang==='en';
      return [en?'Edit the first attached image. The attachments, in order:':'Chỉnh sửa ảnh đính kèm đầu tiên. Danh sách ảnh theo thứ tự:',
        ...req.images.map((r,i)=>(i+1)+'. '+names[i]+' – '+(en?r.roleEn:r.role)),
        ...(req.mask?[en?'mask.png marks the area to change in white. Leave black areas unchanged.':'mask.png đánh dấu vùng cần sửa bằng màu trắng. Giữ nguyên vùng đen.']:[]),
        '',en?req.promptEn:req.promptVi].join('\n');
    }
  },
  {
    id:'gemini',name:'Gemini',kind:'export',site:'https://gemini.google.com/',
    steps:['Tải gói ZIP rồi giải nén.','Mở Gemini, chọn chế độ tạo hoặc sửa ảnh, thêm ảnh theo thứ tự.','Dán nội dung yêu cầu và gửi. Nếu số ảnh vượt giới hạn, ưu tiên ảnh 01 và ảnh khuôn mặt.','Tải ảnh kết quả về máy, sau đó bấm Nhập ảnh kết quả.'],
    format(req,lang){
      const en=lang==='en';
      return [...req.images.map((r,i)=>(en?'Image ':'Ảnh ')+(i+1)+': '+(en?r.roleEn:r.role)+'.'),
        ...(req.mask?[en?'Last image: mask, white means editable.':'Ảnh cuối: mặt nạ, vùng trắng được phép sửa.']:[]),
        '',en?'Task: edit Image 1.':'Nhiệm vụ: chỉnh sửa Ảnh 1.',en?req.promptEn:req.promptVi].join('\n');
    }
  },
  {
    id:'other',name:'Công cụ khác',kind:'export',site:'',
    steps:['Tải gói ZIP. Tệp yeu-cau.json mô tả thứ tự, vai trò ảnh và kích thước.','Dùng các tệp trong công cụ bạn chọn.','Nhập ảnh kết quả PNG, JPG hoặc WebP để chỉnh tiếp.'],
    format:(req,lang)=>(lang==='en'?req.promptEn:req.promptVi)+(req.negative?'\n\n'+(lang==='en'?'Avoid: ':'Tránh: ')+req.negative:'')
  },
  {
    id:'a1111',name:'Stable Diffusion WebUI (cục bộ)',kind:'local',address:'http://127.0.0.1:7860',maxImages:1,mask:true,
    setup:'Chạy WebUI hoặc Forge với tùy chọn --api và --cors-allow-origins ghi địa chỉ trang này. Chỉ gửi ảnh 01, không gửi ảnh tham chiếu.',
    async probe(ctx,signal){
      const list=await (await localFetch(ctx.base+'/sdapi/v1/sd-models',{},signal)).json();
      return {models:Array.isArray(list)?list.map(m=>String(m.title||m.model_name||'')).filter(Boolean):[]};
    },
    async generate(req,ctx,signal){
      const body={init_images:[await base64(req.images[0].file)],prompt:req.promptEn,negative_prompt:req.negative,
        denoising_strength:req.strength,width:req.width,height:req.height,steps:28,cfg_scale:6,seed:req.seed,batch_size:1,n_iter:1};
      if(req.mask)Object.assign(body,{mask:await base64(req.mask),mask_blur:6,inpainting_fill:1,inpaint_full_res:false,inpainting_mask_invert:0});
      if(ctx.model)body.override_settings={sd_model_checkpoint:ctx.model};
      const stop=()=>fetch(ctx.base+'/sdapi/v1/interrupt',{method:'POST',credentials:'omit'}).catch(()=>{});
      signal?.addEventListener('abort',stop,{once:true});
      let live=true;
      if(ctx.onProgress)(async()=>{
        while(live){
          await new Promise(r=>setTimeout(r,1000));
          if(!live)return;
          const s=await fetch(ctx.base+'/sdapi/v1/progress?skip_current_image=true',{credentials:'omit',cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
          if(live&&s?.state?.sampling_steps)ctx.onProgress({text:'Đang tạo ảnh',value:s.state.sampling_step,max:s.state.sampling_steps});
        }
      })();
      try{
        const data=await (await localFetch(ctx.base+'/sdapi/v1/img2img',jsonBody(body),signal)).json();
        return imageFrom64(data?.images?.[0]);
      }finally{live=false;signal?.removeEventListener('abort',stop);}
    }
  },
  {
    id:'comfy',name:'ComfyUI (cục bộ)',kind:'local',address:'http://127.0.0.1:8188',maxImages:8,mask:true,workflow:true,
    setup:'Mở trang này bằng mo-cung-comfyui.bat trong thư mục công cụ, hoặc chạy ComfyUI với --enable-cors-header. Có sẵn quy trình sửa cả ảnh và sửa theo mặt nạ cho checkpoint SD 1.5, SDXL đã có trong máy. Với mô hình khác, nạp workflow dạng API và đặt %prompt%, %negative%, %image%, %image2%, %mask%, %seed%, %width%, %height%, %strength% vào các ô tương ứng.',
    async probe(ctx,signal){
      const s=await (await localFetch(ctx.base+'/system_stats',{},signal)).json();
      if(!s?.system)throw Error('Địa chỉ này không trả lời như ComfyUI.');
      const [models,queue]=await Promise.all([
        localFetch(ctx.base+'/models/checkpoints',{},signal).then(r=>r.json()).catch(()=>[]),
        localFetch(ctx.base+'/queue',{},signal).then(r=>r.json()).catch(()=>({}))]);
      const d=s.devices?.[0],busy=(queue.queue_running?.length||0)+(queue.queue_pending?.length||0);
      return {models:Array.isArray(models)?models.filter(m=>typeof m==='string'):[],
        note:['ComfyUI '+(s.system.comfyui_version||''),d?String(d.name||'').replace(/^cuda:\d+ | : .*$/g,'')+', trống '+(d.vram_free/2**30).toFixed(1)+' / '+(d.vram_total/2**30).toFixed(1)+' GB':'',busy?'đang có '+busy+' việc trong hàng đợi':'đang rảnh'].filter(Boolean).join(' • ')};
    },
    async generate(req,ctx,signal){
      const flow=ctx.workflow||(ctx.model?comfyBuiltIn(ctx.model,!!req.mask,ctx.steps):null);
      if(!flow)throw Error('Hãy chọn mô hình hoặc nạp workflow ComfyUI dạng API trước.');
      const run=Math.random().toString(36).slice(2,8),report=ctx.onProgress||(()=>{}),text=JSON.stringify(flow),values={'%prompt%':req.promptEn,'%negative%':req.negative,'%seed%':req.seed<0?Math.floor(Math.random()*2**31):req.seed,
        '%width%':req.width,'%height%':req.height,'%strength%':req.strength};
      if(!text.includes('%image%'))throw Error('Workflow thiếu %image% nên ảnh gốc sẽ không được dùng.');
      const upload=async(file,name)=>{
        const form=new FormData();form.append('image',file,name);form.append('subfolder','cong-cu-anh');form.append('overwrite','true');
        const r=await (await localFetch(ctx.base+'/upload/image',{method:'POST',body:form},signal)).json();
        if(!r?.name)throw Error('ComfyUI không nhận ảnh.');
        return (r.subfolder?r.subfolder+'/':'')+r.name;
      };
      const names=fileNames(req);
      for(const [i,image] of req.images.entries()){
        const token=i?'%image'+(i+1)+'%':'%image%';
        if(text.includes(token))values[token]=await upload(image.file,'cca-'+names[i].replace(/(\.\w+)$/,'-'+run+'$1'));
      }
      if(text.includes('%mask%')){
        if(!req.mask)throw Error('Workflow cần mặt nạ. Hãy khoanh vùng và bật gửi mặt nạ.');
        values['%mask%']=await upload(req.mask,'cca-mask-'+run+'.png');
      }
      const missing=[...text.matchAll(/%image\d*%/g)].find(m=>!(m[0] in values));
      if(missing)throw Error('Workflow cần '+missing[0]+' nhưng chưa có đủ ảnh tham chiếu.');
      const fill=v=>typeof v==='string'?(v in values?values[v]:v.replace(/%(prompt|negative)%/g,m=>values[m])):
        Array.isArray(v)?v.map(fill):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,fill(x)])):v;
      const client='cong-cu-anh-'+run;
      let id='',steps=null,started=false,failure='';
      const close=ctx.watch===false?()=>{}:comfyWatch(ctx.base,client,({type,data})=>{
        if(!id||data?.prompt_id!==id)return;
        if(type==='execution_start'||type==='executing')started=true;
        if(type==='progress'){steps=data;report({text:'Đang tạo ảnh, bước',value:data.value,max:data.max});}
        else if(type==='executing'&&data.node){const c=flow[data.node]?.class_type||'';if(!steps||steps.value>=steps.max)report({text:/Loader/.test(c)?'Đang nạp mô hình':/Decode/.test(c)?'Đang dựng điểm ảnh':'Đang chuẩn bị'});}
        else if(type==='execution_error')failure=String(data.exception_message||'').trim().slice(0,220);
      });
      const stop=()=>{if(id)comfyCancel(ctx.base,id);};
      signal?.addEventListener('abort',stop,{once:true});
      try{
        // Không gắn tín hiệu dừng vào lúc gửi để luôn biết mã việc cần hủy.
        id=(await (await localFetch(ctx.base+'/prompt',jsonBody({prompt:fill(flow),client_id:client}))).json()).prompt_id;
        if(!id)throw Error('ComfyUI không nhận workflow.');
        if(signal?.aborted){await comfyCancel(ctx.base,id);throw Error('Đã dừng yêu cầu.');}
        let lost=0;
        for(;;){
          await pause(ctx.poll??1000,signal);
          const item=(await (await localFetch(ctx.base+'/history/'+encodeURIComponent(id),{},signal)).json())?.[id];
          if(!item){
            if(!started){
              const q=await fetch(ctx.base+'/queue',{credentials:'omit',cache:'no-store',signal}).then(r=>r.ok?r.json():null).catch(()=>null);
              if(Array.isArray(q?.queue_running)){
                const waiting=(q.queue_pending||[]).sort((a,b)=>a[0]-b[0]).findIndex(v=>v[1]===id);
                if(q.queue_running.some(v=>v[1]===id)){started=true;lost=0;}
                else if(waiting>=0){lost=0;report({text:'Đang chờ, còn '+(waiting+q.queue_running.length)+' việc phía trước'});}
                else if(++lost>5)throw Error('ComfyUI đã bỏ việc này khỏi hàng đợi.');
              }
            }
            continue;
          }
          if(item.status?.status_str==='error'){
            const cut=(item.status.messages||[]).some(m=>m[0]==='execution_interrupted'),why=failure||(item.status.messages||[]).find(m=>m[0]==='execution_error')?.[1]?.exception_message;
            throw Error(cut?'Việc này đã bị dừng trong ComfyUI.':'ComfyUI báo lỗi: '+String(why||'xem cửa sổ ComfyUI').trim().slice(0,220));
          }
          const all=Object.values(item.outputs||{}).flatMap(o=>o.images||[]),image=all.find(o=>o.type==='output')||all[0];
          if(!image)throw Error('Workflow đã chạy xong nhưng không có ảnh đầu ra.');
          const q=new URLSearchParams({filename:image.filename,subfolder:image.subfolder||'',type:image.type||'output'});
          return (await localFetch(ctx.base+'/view?'+q,{},signal)).blob();
        }
      }finally{close();signal?.removeEventListener('abort',stop);}
    }
  },
  {
    id:'edits',name:'Máy chủ cục bộ kiểu OpenAI Images',kind:'local',address:'http://127.0.0.1:8080',maxImages:8,mask:true,token:true,
    setup:'Dành cho máy chủ mô hình trên máy này có /v1/images/edits. Dịch vụ phải cho phép CORS. Không nhập khóa của dịch vụ đám mây vào đây.',
    async probe(ctx,signal){
      const list=await (await localFetch(ctx.base+'/v1/models',{headers:bearer(ctx)},signal)).json();
      return {models:(list?.data||[]).map(m=>String(m.id||'')).filter(Boolean)};
    },
    async generate(req,ctx,signal){
      const form=new FormData(),names=fileNames(req);
      if(ctx.model)form.append('model',ctx.model);
      form.append('prompt',req.promptEn);form.append('n','1');form.append('size',req.width+'x'+req.height);form.append('response_format','b64_json');
      req.images.forEach((r,i)=>form.append(req.images.length>1?'image[]':'image',r.file,names[i]));
      if(req.mask)form.append('mask',await alphaMask(req.mask),'mask.png');
      const data=await (await localFetch(ctx.base+'/v1/images/edits',{method:'POST',headers:bearer(ctx),body:form},signal)).json();
      const item=data?.data?.[0];
      if(item?.url&&!item.b64_json)return (await localFetch(new URL(item.url,ctx.base).href,{},signal)).blob();
      return imageFrom64(item?.b64_json);
    }
  }
].map(Object.freeze));
// /v1/images/edits quy ước vùng trong suốt là vùng được sửa.
async function alphaMask(blob){
  const src=await createImageBitmap(blob),c=surface(src.width,src.height),g=c.getContext('2d');
  g.drawImage(src,0,0);src.close();
  const img=g.getImageData(0,0,c.width,c.height),d=img.data;
  for(let i=0;i<d.length;i+=4){d[i+3]=255-d[i];d[i]=d[i+1]=d[i+2]=0;}
  g.putImageData(img,0,0);return blobOf(c,'image/png');
}
function bearer(ctx){return ctx.token?{Authorization:'Bearer '+ctx.token}:{};}

// Đi qua ranh giới photoAdapter() của IMG-07 để kiểm tra Blob thật và giải mã được.
async function runLocalAdapter(id,req,settings,signal){
  const adapter=aiAdapters.find(a=>a.id===id);
  if(adapter?.kind!=='local')throw Error('Adapter này chỉ xuất yêu cầu, không tự tạo ảnh.');
  const ctx={...settings,base:localBase(settings.address)};
  const checked=photoAdapter({generate:(_,{signal})=>adapter.generate({...req,images:req.images.slice(0,adapter.maxImages)},ctx,signal)});
  return checked.generate({prompt:req.promptEn,language:'en',ratio:req.ratio,references:req.images.map(r=>({file:r.file,role:r.roleEn}))},signal);
}
async function probeLocalAdapter(id,settings,signal){
  const adapter=aiAdapters.find(a=>a.id===id);
  return adapter.probe({...settings,base:localBase(settings.address)},signal);
}

// ZIP lưu nguyên byte, tên tệp UTF-8. Dùng crc32 có sẵn trong files.js.
async function bundleZip(files){
  const parts=[],directory=[];
  let offset=0,size=0;
  for(const {name,blob} of files){
    const data=new Uint8Array(await blob.arrayBuffer()),label=new TextEncoder().encode(name),head=new Uint8Array(30),entry=new Uint8Array(46),v=new DataView(head.buffer),d=new DataView(entry.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);
    v.setUint32(14,crc32(data),true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,label.length,true);
    d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);entry.set(head.subarray(4),6);d.setUint32(42,offset,true);
    parts.push(head,label,blob);directory.push(entry,label);
    offset+=30+label.length+data.length;size+=46+label.length;
  }
  const tail=new DataView(new ArrayBuffer(22));
  tail.setUint32(0,0x06054b50,true);tail.setUint16(8,files.length,true);tail.setUint16(10,files.length,true);tail.setUint32(12,size,true);tail.setUint32(16,offset,true);
  return new Blob([...parts,...directory,tail],{type:'application/zip'});
}
function exportBundle(adapter,req){
  const names=fileNames(req),text=s=>new Blob(['\ufeff'+s],{type:'text/plain;charset=utf-8'});
  const manifest={format:'cong-cu-anh/ai-request',version:1,service:adapter.id,task:req.task,prompt:{vi:req.promptVi,en:req.promptEn,avoid:req.negative},
    ratio:req.ratio,size:[req.width,req.height],images:req.images.map((r,i)=>({order:i+1,file:'anh/'+names[i],role:r.role,roleEn:r.roleEn})),
    mask:req.mask?'anh/mask.png':null,note:'Gói yêu cầu, chưa phải ảnh kết quả.'};
  const files=[{name:'yeu-cau-tieng-viet.txt',blob:text(adapter.format(req,'vi'))},{name:'prompt-english.txt',blob:text(adapter.format(req,'en'))},
    {name:'yeu-cau.json',blob:new Blob([JSON.stringify(manifest,null,2)],{type:'application/json'})},
    ...req.images.map((r,i)=>({name:'anh/'+names[i],blob:r.file}))];
  if(req.mask)files.push({name:'anh/mask.png',blob:req.mask});
  files.push({name:'huong-dan.txt',blob:text(adapter.name+'\n\n'+adapter.steps.map((s,i)=>(i+1)+'. '+s).join('\n')+'\n\nẢnh được gửi tới dịch vụ khi bạn tự đính kèm. Chỉ gửi ảnh khi người trong ảnh hoặc gia đình đồng ý.')});
  return bundleZip(files);
}

// Các lựa chọn bảo toàn của IMG-14, ghi riêng cho từng người.
const traits=[
  ['face','Khuôn mặt','hình dạng khuôn mặt, mắt, mũi, miệng, dấu riêng','face shape, eyes, nose, mouth and distinguishing marks'],
  ['body','Vóc dáng','vóc dáng và tỷ lệ cơ thể','body shape and proportions'],
  ['hair','Mái tóc','kiểu tóc, đường chân tóc, màu tóc','hairstyle, hairline and hair color'],
  ['pose','Tư thế','tư thế, hướng đầu, vị trí tay','pose, head direction and hand position'],
  ['expression','Biểu cảm','biểu cảm và hướng nhìn','expression and gaze']
];
const aiTasks=[
  ['restore','Phục chế ảnh cũ','Phục chế ảnh lưu trữ. Loại bụi, vết xước, nếp gấp và ám màu. Chỉ vá vùng hỏng theo chi tiết lân cận, giữ hạt ảnh tự nhiên. Không suy diễn phần khuôn mặt bị khuất.','Restore this archival photograph. Remove dust, scratches, creases and color casts. Repair damage only from adjacent detail and keep natural grain. Do not invent hidden facial features.'],
  ['color','Tô màu ảnh đen trắng','Tô màu ảnh đen trắng một cách tiết chế, da và vải tự nhiên. Giữ nguyên đường nét, độ sáng và bố cục. Không thêm chi tiết mới.','Colorize this black and white photograph with restrained, natural skin and fabric tones. Keep every contour, the luminance and the composition. Add no new detail.'],
  ['region','Chỉ sửa vùng đã khoanh','Chỉ sửa trong vùng đánh dấu, hòa ánh sáng và hạt ảnh với xung quanh. Giữ nguyên mọi điểm ngoài vùng.','Edit only the marked area and blend its light and grain with the surroundings. Leave everything outside the area unchanged.'],
  ['background','Làm sạch hậu cảnh','Làm sạch và sắp gọn hậu cảnh. Giữ nguyên người, quần áo, đường viền tóc và bóng tiếp xúc.','Clean and simplify the background. Keep the people, clothing, hair edges and contact shadows unchanged.'],
  ['portrait','Ảnh đại diện sáng tạo','Dựng ảnh đại diện từ ảnh gốc với ánh sáng mềm và nền gọn. Chủ thể ở giữa, chừa khoảng để cắt hình tròn. Giữ kết cấu da thật.','Create a profile picture from the source with soft light and a simple background. Center the subject with room for a circular crop. Keep real skin texture.']
];
function composeStudioPrompt(lang,{task,persons,images,mask,ratio,extra}){
  const en=lang==='en',q=(vi,e)=>en?e:vi,row=aiTasks.find(t=>t[0]===task)||aiTasks[0],lines=[row[en?3:2]];
  if(persons.length){
    lines.push(q('Trong ảnh có '+persons.length+' người cần đối chiếu. Giữ đúng số người và vị trí, không hoán đổi hoặc trộn đặc điểm.',
      'There '+(persons.length>1?'are '+persons.length+' people':'is 1 person')+' to match. Keep the headcount and positions. Never swap or blend features.'));
    persons.forEach((p,i)=>{
      const keep=traits.filter(t=>p.keep[t[0]]).map(t=>t[en?3:2]),refs=images.map((r,j)=>r.person===p.id?j+1:0).filter(Boolean);
      let s=q('Người ','Person ')+(i+1);
      if(p.box){const x=p.box[0]+p.box[2]/2,y=p.box[1]+p.box[3]/2;s+=q(', tâm khuôn mặt cách mép trái '+Math.round(x*100)+'%, mép trên '+Math.round(y*100)+'%',', face centered '+Math.round(x*100)+'% from the left and '+Math.round(y*100)+'% from the top');}
      s+='. ';
      if(keep.length)s+=q('Giữ nguyên ','Preserve ')+keep.join('; ')+'. ';
      if(refs.length)s+=q('Đối chiếu ảnh số ','Match against image ')+refs.join(', ')+'. ';
      if(p.note?.trim())s+=q('Ghi chú: ','Note: ')+p.note.trim();
      lines.push(s.trim());
    });
  }
  if(mask)lines.push(q('Mặt nạ đi kèm: trắng là vùng được sửa, đen là vùng giữ nguyên.','A mask is attached: white is editable, black must stay unchanged.'));
  lines.push(q('Tỷ lệ khung hình: ','Aspect ratio: ')+ratio+q('. Giữ khung hình và vị trí như ảnh số 1.','. Keep the framing and alignment of image 1.'));
  if(extra?.trim())lines.push(extra.trim());
  lines.push(q('Tránh da nhựa, chi tiết thừa, biến dạng tay và khuôn mặt, chữ hoặc logo tự thêm.','Avoid plastic skin, extra details, distorted hands or faces, and added text or logos.'));
  return lines.join('\n\n');
}
