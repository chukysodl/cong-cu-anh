'use strict';
// Use UTF-8 bytes for non-ASCII contact names, SSIDs and Vietnamese labels.
qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
const qrSizes={asset:[62,40],device:[90,54],folder:[48,64],square:[44,44]};
const xmlEscape=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]));
const wifiEscape=s=>s.replace(/([\\;,:"])/g,'\\$1');
const cardEscape=s=>s.replace(/([\\;,])/g,'\\$1').replace(/\r?\n/g,'\\n');
function payload(r){
  const clean=r.content.trim(),tel=r.phone.trim(),mail=r.email.trim();
  if(r.type==='url'){
    let url;
    try{url=new URL(clean);}catch{}
    if(!url||!['https:','http:'].includes(url.protocol))throw Error('Nhập đường dẫn đầy đủ bắt đầu bằng https:// hoặc http://.');
    return clean;
  }
  if(r.type==='wifi'){
    if(!r.ssid||(!r.password&&r.security!=='nopass'))throw Error('Thiếu tên mạng hoặc mật khẩu WiFi.');
    const pass=r.security==='nopass'?'':'P:'+wifiEscape(r.password)+';';
    return 'WIFI:T:'+r.security+';S:'+wifiEscape(r.ssid)+';'+pass+(r.hiddenNet?'H:true;':'')+';';
  }
  if(r.type==='card'){
    if(!r.person.trim())throw Error('Thiếu họ tên trên danh thiếp.');
    const name=cardEscape(r.person.trim());
    return ['BEGIN:VCARD','VERSION:3.0','N:'+name+';;;;','FN:'+name,r.org&&'ORG:'+cardEscape(r.org),
      r.role&&'TITLE:'+cardEscape(r.role),tel&&'TEL;TYPE=CELL:'+cardEscape(tel),
      mail&&'EMAIL:'+cardEscape(mail),'END:VCARD'].filter(Boolean).join('\r\n');
  }
  if(r.type==='phone'){
    if(!/^\+?[\d ().-]{3,}$/.test(tel))throw Error('Kiểm tra số điện thoại.');
    return 'tel:'+tel.replace(/[ ().-]/g,'');
  }
  if(r.type==='mail'){
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail))throw Error('Kiểm tra địa chỉ email.');
    return 'mailto:'+mail;
  }
  if(!clean)throw Error('Chưa có nội dung cho mã QR.');
  return r.content;
}
function qrPacking(){
  const [w,h]=qrSizes[val('layout')].map(mm=>mmToPx(mm,300));
  const gap=mmToPx(2,300),cols=Math.floor((mmToPx(200,300)+gap)/(w+gap)),rows=Math.floor((mmToPx(287,300)+gap)/(h+gap));
  return {w,h,cols,rows,count:cols*rows,at(i){
    return [Math.round((2480-cols*w-(cols-1)*gap)/2)+(i%cols)*(w+gap),
      Math.round((3508-rows*h-(rows-1)*gap)/2)+Math.floor(i/cols)*(h+gap)];
  }};
}
const measureLabel=surface(1,1).getContext('2d');
function makeLabel(r,logo){
  const value=payload(r),layout=val('layout'),color=val('color');
  const matrix=qrcode(0,logo?'H':'Q');
  if(new TextEncoder().encode(value).length>1663)throw Error('Nội dung quá dài. Hãy rút gọn mã.');
  try{matrix.addData(value);matrix.make();}catch{throw Error('Nội dung quá dài. Hãy rút gọn hoặc bỏ logo.');}
  const n=matrix.getModuleCount(),{w,h}=qrPacking(),sq=layout==='square',tall=layout==='folder';
  const area=sq?w:tall?w-64:h-48,pitch=Math.floor(area/(n+8));
  if(pitch<3)throw Error('Mã quá dày cho khổ tem. Chọn mẫu lớn hoặc rút ngắn nội dung.');
  const size=(n+8)*pitch;
  const cx=sq||tall?w/2:24+area/2,cy=tall?h*.47:h/2;
  const x=Math.round(cx-size/2),y=Math.round(cy-size/2);
  let path='';
  for(let i=0;i<n;i++)for(let j=0;j<n;){
    if(!matrix.isDark(i,j)){j++;continue;}
    const start=j;
    while(j<n&&matrix.isDark(i,j))j++;
    path+='M'+(4+start)+' '+(4+i)+'h'+(j-start)+'v1H'+(4+start)+'Z';
  }
  const parts=['<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">',
    '<rect width="100%" height="100%" fill="white"/>',
    '<path fill="#07152a" shape-rendering="crispEdges" transform="translate('+x+' '+y+') scale('+pitch+')" d="'+path+'"/>'];
  if(logo){
    const size=Math.round(n*pitch*positive('logoSize',8,22)/100);
    const X=Math.round(cx-size/2),Y=Math.round(cy-size/2);
    parts.push('<rect x="'+(X-4)+'" y="'+(Y-4)+'" width="'+(size+8)+'" height="'+(size+8)+'" rx="6" fill="white"/>',
      '<image href="'+logo+'" x="'+X+'" y="'+Y+'" width="'+size+'" height="'+size+'"/>');
  }
  function textAt(v,X,Y,width,font,fill,bold=false){
    if(!v)return;
    measureLabel.font=(bold?'bold ':'')+font+'px Arial';
    const fs=font*Math.min(1,width/Math.max(1,measureLabel.measureText(v).width));
    parts.push('<text x="'+X+'" y="'+Y+'" font-family="Arial, sans-serif" font-size="'+fs+'" font-weight="'+(bold?700:400)+'" text-anchor="middle" dominant-baseline="central" fill="'+fill+'">'+xmlEscape(v)+'</text>');
  }
  if(!sq){
    parts.push('<rect x="3" y="3" width="'+(w-6)+'" height="'+(h-6)+'" rx="18" fill="none" stroke="'+color+'" stroke-width="4"/>');
    const X=tall?w/2:(w+h)/2-6,W=tall?w-50:w-h-16;
    const title=r.title||r.code||r.person||r.ssid||'';
    if(tall){
      textAt(title,X,64,W,44,color,true);
      textAt(r.code!==title?r.code:'',X,h-104,W,32,'#142849',true);
      textAt(r.note,X,h-54,W,28,'#374764');
    }else{
      const device=layout==='device';
      parts.push('<rect x="'+(X-W*.16)+'" y="'+h*.49+'" width="'+W*.32+'" height="6" rx="3" fill="'+color+'"/>');
      textAt(title,X,h*.32,W,device?54:40,color,true);
      textAt(r.code!==title?r.code:'',X,h*.62,W,device?41:30,'#142849',true);
      textAt(r.note,X,h*(r.code&&r.code!==title ? .78 : .67),W,device?33:29,'#374764');
    }
  }
  parts.push('</svg>');
  const blob=new Blob(parts,{type:'image/svg+xml;charset=utf-8'});
  return {blob,w,h,value,x,y,size,pitch};
}
async function rasterLabel(label){
  const image=new Image(),url=URL.createObjectURL(label.blob);
  try{
    image.src=url;await image.decode();
    const c=surface(label.w,label.h);
    c.getContext('2d').drawImage(image,0,0);return c;
  }finally{URL.revokeObjectURL(url);}
}
function readBack(c,label,x=0,y=0){
  const {size,value}=label;
  const pixels=c.getContext('2d').getImageData(x+label.x,y+label.y,size,size);
  const result=jsQR(pixels.data,size,size,{inversionAttempts:'dontInvert'});
  if(!result||result.data!==value)throw Error('Đọc lại không khớp. Hãy giảm logo hoặc rút gọn nội dung.');
}
