'use strict';
// IMG-18. Quy trình dựng sẵn cho ComfyUI, chỉ dùng nút có trong bản gốc của ComfyUI và mô hình
// đã có trên máy. Không nút nào tải mô hình. Ảnh kết quả là ảnh tạm, không vào thư mục output.
function comfyPreset(model){
  if(/turbo|lightning|hyper|lcm/i.test(model))return {steps:8,cfg:2,sampler_name:'dpmpp_sde',scheduler:'karras'};
  return {steps:28,cfg:5.5,sampler_name:'dpmpp_2m',scheduler:'karras'};
}
function comfyBuiltIn(model,mask,steps=0){
  const p=comfyPreset(model);if(steps)p.steps=steps;
  const flow={
    1:{class_type:'CheckpointLoaderSimple',inputs:{ckpt_name:model}},
    2:{class_type:'LoadImage',inputs:{image:'%image%'}},
    3:{class_type:'ImageScale',inputs:{image:['2',0],upscale_method:'lanczos',width:'%width%',height:'%height%',crop:'disabled'}},
    4:{class_type:'VAEEncode',inputs:{pixels:['3',0],vae:['1',2]}},
    5:{class_type:'CLIPTextEncode',inputs:{clip:['1',1],text:'%prompt%'}},
    6:{class_type:'CLIPTextEncode',inputs:{clip:['1',1],text:'%negative%'}},
    7:{class_type:'KSampler',inputs:{model:['1',0],positive:['5',0],negative:['6',0],latent_image:['4',0],seed:'%seed%',denoise:'%strength%',...p}},
    8:{class_type:'VAEDecode',inputs:{samples:['7',0],vae:['1',2]}},
    9:{class_type:'PreviewImage',inputs:{images:['8',0]}}
  };
  if(mask){
    // Chỉ khử nhiễu lại phần trắng của mặt nạ. Vùng ngoài được trang ghép lại từ ảnh gửi đi.
    flow[10]={class_type:'LoadImageMask',inputs:{image:'%mask%',channel:'red'}};
    flow[11]={class_type:'GrowMask',inputs:{mask:['10',0],expand:8,tapered_corners:true}};
    flow[12]={class_type:'SetLatentNoiseMask',inputs:{samples:['4',0],mask:['11',0]}};
    flow[13]={class_type:'DifferentialDiffusion',inputs:{model:['1',0]}};
    flow[7].inputs.latent_image=['12',0];flow[7].inputs.model=['13',0];
  }
  return flow;
}
// Theo dõi tiến trình qua WebSocket. Không mở được thì việc tạo ảnh vẫn chạy, chỉ hỏi hàng đợi.
function comfyWatch(base,clientId,onEvent){
  let socket=null;
  try{
    const u=new URL(base);
    socket=new WebSocket('ws://'+u.host+u.pathname.replace(/\/+$/,'')+'/ws?clientId='+encodeURIComponent(clientId));
    socket.onmessage=e=>{if(typeof e.data!=='string')return;try{onEvent(JSON.parse(e.data));}catch{}};
    socket.onerror=()=>{};
  }catch{}
  return ()=>{try{socket?.close();}catch{}};
}
// Hủy đúng việc của mình: đang chờ thì rút khỏi hàng đợi, đang chạy mới ngắt. Không gửi lệnh
// ngắt chung vì máy chủ có thể đang làm việc khác của người dùng.
async function comfyCancel(base,id){
  const send=(path,data)=>fetch(base+path,{...jsonBody(data),credentials:'omit'});
  try{
    const q=await (await fetch(base+'/queue',{credentials:'omit',cache:'no-store'})).json();
    if((q.queue_running||[]).some(v=>v[1]===id))await send('/interrupt',{prompt_id:id});
    else await send('/queue',{delete:[id]});
  }catch{}
}
function comfyErrors(text){
  try{
    const data=JSON.parse(text),nodes=Object.values(data.node_errors||{}).flatMap(n=>(n.errors||[]).map(e=>n.class_type+': '+(e.details||e.message)));
    return [data.error?.message||data.error,...nodes].filter(Boolean).join(' ').slice(0,300);
  }catch{return '';}
}
// Ghép kết quả sửa theo mặt nạ lên ảnh đã gửi, nên điểm ảnh ngoài vùng giữ nguyên tuyệt đối.
async function pasteInside(result,source,mask){
  const [r,m]=await Promise.all([createImageBitmap(result),createImageBitmap(mask)]),w=source.width,h=source.height;
  if(Math.abs(r.width/r.height/(w/h)-1)>.03){r.close();m.close();return null;}
  const out=surface(w,h),g=out.getContext('2d',{willReadFrequently:true}),top=surface(w,h),q=top.getContext('2d',{willReadFrequently:true}),mm=surface(w,h),mg=mm.getContext('2d',{willReadFrequently:true});
  g.drawImage(source,0,0);q.imageSmoothingQuality='high';q.drawImage(r,0,0,w,h);mg.drawImage(m,0,0,w,h);r.close();m.close();
  const md=mg.getImageData(0,0,w,h).data,n=w*h,on=new Float32Array(n);
  for(let i=0;i<n;i++)on[i]=md[i*4]/255;
  const f=Math.max(1,Math.round(Math.max(w,h)/500)),soft=boxBlur(boxBlur(on,w,h,f),w,h,f),a=g.getImageData(0,0,w,h),b=q.getImageData(0,0,w,h).data;
  for(let i=0;i<n;i++){const t=Math.min(on[i],clamp(soft[i]*2-1,0,1));if(t)for(let c=0;c<3;c++)a.data[i*4+c]+=(b[i*4+c]-a.data[i*4+c])*t;}
  g.putImageData(a,0,0);return out;
}
