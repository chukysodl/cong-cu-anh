'use strict';

// Reused verbatim from tao_anh_the.html to keep the original standalone tool intact.
// The regression test checks the shared source against that file.
const mmToPx = (mm, dpi) => Math.round(mm / 25.4 * dpi);
function gridPack(W, H, groups, gap, split) {
  const E = 1e-6, items = [], lack = {};
  let free = [{ x: 0, y: 0, w: W, h: H }], missing = 0;
  const cap = (r, P) => { const c = Math.floor((r.w + E) / (P.w + gap)), q = Math.floor((r.h + E) / (P.h + gap)); return { c, n: c * q }; };
  const fillOne = (g, want) => {
    let bi = -1, best = null;
    free.forEach((r, i) => {
      const k = cap(r, g.P); if (!k.n) return;
      const score = k.n >= want ? 1e6 - k.n : k.n;   // ưu tiên ô vừa đủ chứa hết, không thì ô chứa được nhiều nhất
      if (!best || score > best.score) { bi = i; best = { ...k, score }; }
    });
    if (bi < 0) return 0;
    const r = free.splice(bi, 1)[0], k = Math.min(want, best.n), cols = Math.min(k, best.c), rows = Math.ceil(k / cols), last = k - (rows - 1) * cols;
    const sw = g.P.w + gap, sh = g.P.h + gap, bw = cols * sw, bh = rows * sh;
    for (let j = 0; j < k; j++) items.push({ key: g.key, P: g.P, x: r.x + (j % cols) * sw, y: r.y + Math.floor(j / cols) * sh });
    if (last < cols) free.push({ x: r.x + last * sw, y: r.y + (rows - 1) * sh, w: (cols - last) * sw, h: sh });
    if (split) free.push({ x: r.x + bw, y: r.y, w: r.w - bw, h: r.h }, { x: r.x, y: r.y + bh, w: bw, h: r.h - bh });
    else free.push({ x: r.x + bw, y: r.y, w: r.w - bw, h: bh }, { x: r.x, y: r.y + bh, w: r.w, h: r.h - bh });
    free = free.filter(f => f.w > E && f.h > E);
    return k;
  };
  for (const g of groups) if (g.n != null) {
    let left = g.n; while (left > 0) { const k = fillOne(g, left); if (!k) break; left -= k; }
    if (left > 0) { missing += left; lack[g.key] = left; }
  }
  for (const g of groups) if (g.n == null) while (fillOne(g, 1e4)) {}
  return { items, missing, lack };
}

async function jpegWithDpi(canvas, dpi) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.95));
  const buf = new Uint8Array(await blob.arrayBuffer());
  // Ghi DPI vào khối JFIF (APP0) để máy in / phần mềm hiểu đúng kích thước
  if (buf[2] === 0xFF && buf[3] === 0xE0 && buf[6] === 0x4A && buf[7] === 0x46 && buf[8] === 0x49 && buf[9] === 0x46 && buf[10] === 0) {
    buf[13] = 1; buf[14] = dpi >> 8; buf[15] = dpi & 255; buf[16] = dpi >> 8; buf[17] = dpi & 255;
  }
  return new Blob([buf], { type: 'image/jpeg' });
}

// PNG pHYs and the ZIP container both use the same CRC-32.
const crcTable = Uint32Array.from({length:256},(_,i)=>{
  for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
function crc32(bytes) {
  let sum=0xffffffff;
  for(const b of bytes)sum=(sum>>>8)^crcTable[(sum^b)&255];
  return (sum^0xffffffff)>>>0;
}

async function png300(canvas) {
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const view=new DataView(bytes.buffer);
  const chunk=new Uint8Array(21), meta=new DataView(chunk.buffer);
  meta.setUint32(0,9);
  chunk.set([112,72,89,115],4);
  meta.setUint32(8,11811);
  meta.setUint32(12,11811);
  chunk[16]=1;
  meta.setUint32(17,crc32(chunk.subarray(4,17)));
  let start=33,end=start;
  while(end+12<=bytes.length){
    const tag=view.getUint32(end+4), next=end+12+view.getUint32(end);
    if(tag===0x70485973){start=end;end=next;break;}
    if(tag===0x49444154){end=start;break;}
    end=next;
  }
  return new Blob([bytes.subarray(0,start),chunk,bytes.subarray(end)],{type:'image/png'});
}

function download(blob,name) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}

// Store JPEG files without recompressing. UTF-8 filenames, no directory paths.
async function portraitZip(items, dimensions) {
  const c=surface(dimensions.w,dimensions.h);
  const ctx=c.getContext('2d');
  ctx.imageSmoothingQuality='high';
  return imageZip(items,"jpg",async item=>{
    rect(ctx,'white',0,0,c.width,c.height);
    cover(ctx,item,0,0,c.width,c.height);
    return jpegWithDpi(c,300);
  });
}

async function imageZip(items,extension,encode) {
  const parts=[], directory=[], used=new Set();
  let offset=0, dirSize=0;
  for(const item of items){
    const blob=await encode(item);
    const data=new Uint8Array(await blob.arrayBuffer());
    if(offset+data.length+1024>0xffffffff)throw Error('ZIP vượt 4 GB. Hãy chia nhỏ lô ảnh.');
    const base=item.label.normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')
      .replace(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i,'_$&').slice(0,72).replace(/[ .]+$/,'') || 'Ảnh';
    let name=base, suffix=2;
    while(used.has(name.toLowerCase()))name=base+' ('+(suffix++)+')';
    used.add(name.toLowerCase());
    const utf8=new TextEncoder().encode(name+'.'+extension);
    const local=new Uint8Array(30), central=new Uint8Array(46);
    const a=new DataView(local.buffer), b=new DataView(central.buffer);
    a.setUint32(0,0x04034b50,true);
    a.setUint16(4,20,true);
    a.setUint16(6,0x800,true);
    a.setUint16(12,33,true);
    a.setUint32(14,crc32(data),true);
    a.setUint32(18,data.length,true);
    a.setUint32(22,data.length,true);
    a.setUint16(26,utf8.length,true);
    b.setUint32(0,0x02014b50,true);
    b.setUint16(4,20,true);
    central.set(local.subarray(4),6);
    b.setUint32(42,offset,true);
    parts.push(local,utf8,blob);
    directory.push(central,utf8);
    offset+=local.length+utf8.length+data.length;
    dirSize+=central.length+utf8.length;
  }
  const tail=new DataView(new ArrayBuffer(22));
  tail.setUint32(0,0x06054b50,true);
  tail.setUint16(8,items.length,true);
  tail.setUint16(10,items.length,true);
  tail.setUint32(12,dirSize,true);
  tail.setUint32(16,offset,true);
  return new Blob([...parts,...directory,tail],{type:'application/zip'});
}

// Each A4 page uses the same 300 dpi JPEG as the print view. Keep only
// compressed blobs between pages. All PDF syntax is ASCII, separate from pixels.
async function a4Pdf(count, render, mmWidth=210, mmHeight=297) {
  const parts=[], offsets=[0];
  let length=0;
  function append(part){
    parts.push(part);
    length+=typeof part==='string'?part.length:part.size;
  }
  function object(id,dict,stream){
    offsets[id]=length;
    append(id+' 0 obj\n<< '+dict);
    if(stream){
      append(' /Length '+(stream.size??stream.length)+' >>\nstream\n');
      append(stream);
      append('\nendstream');
    }else append(' >>');
    append('\nendobj\n');
  }
  const width=(mmWidth*72/25.4).toFixed(4), height=(mmHeight*72/25.4).toFixed(4);
  append('%PDF-1.4\n%');
  append(new Blob([new Uint8Array([226,227,207,211,10])]));
  object(1,'/Type /Catalog /Pages 2 0 R');
  const kids=Array.from({length:count},(_,i)=>(3+i*3)+' 0 R');
  object(2,'/Type /Pages /Count '+count+' /Kids ['+kids.join(' ')+']');
  for(let i=0;i<count;i++){
    const id=3+i*3;
    const c=await render(i);
    const jpg=await jpegWithDpi(c,300);
    object(id,'/Type /Page /Parent 2 0 R /MediaBox [0 0 '+width+' '+height+'] '+
      '/Resources << /XObject << /Im '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R');
    object(id+1,'/Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+
      ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpg);
    object(id+2,'','q '+width+' 0 0 '+height+' 0 0 cm /Im Do Q');
  }
  const xref=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const offset of offsets.slice(1))append(String(offset).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}

async function printPages(count, render, cancelled) {
  const container=document.getElementById('printing');
  const clear=()=>{
    for(const img of container.children)URL.revokeObjectURL(img.src);
    container.replaceChildren();
  };
  clear();
  try {
    for(let i=0;i<count;i++){
      const image=new Image();
      image.src=URL.createObjectURL(await jpegWithDpi(render(i),300));
      container.append(image);
      await image.decode();
    }
    if(cancelled()){clear();return;}
    window.addEventListener('afterprint',clear,{once:true});
    window.print();
  }catch(error){clear();throw error;}
}
