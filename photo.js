'use strict';
const refs=[],favoriteKey='cong-cu-anh/photo-favorites-v1';
const provider=photoAdapter();
let mode=0,language=0,saved=[],manual=[null,null],resultImage=null,turns=0;
function setOptions(el,values,selected=0){
  el.replaceChildren(...values.map(([name],i)=>new Option(name,i)));
  el.selectedIndex=selected;
}
for(const id of ['style','light'])setOptions($(id),lookups[id]);
function setMode(i){
  mode=i;
  const scene=scenarios[i];
  [...$('presets').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  $('detailBox').hidden=!scene.options;
  $('ageBox').hidden=!scene.age;
  if(scene.options){
    $('detailLabel').textContent=scene.label;
    setOptions($('detail'),scene.options);
  }
  $('ratio').value=scene.ratio||$('ratio').options[0].value;
  refreshPrompt();
}
function promptAt(lang){return manual[lang]??composePhotoPrompt(lang,mode,refs);}
function countText(){
  $('length').textContent=val('prompt').length+' ký tự'+(manual[language]!==null?' • Bản tự sửa, chọn Soạn lại để cập nhật':'');
}
function refreshPrompt(){
  $('vi').setAttribute('aria-pressed',language===0);
  $('en').setAttribute('aria-pressed',language===1);
  $('prompt').lang=language?'en':'vi';
  $('prompt').value=promptAt(language);
  countText();
}
$('presets').append(...scenarios.map((s,i)=>button(s.name,()=>setMode(i))));
$('settings').oninput=e=>{if(e.target.type!=='file')refreshPrompt();};
$('prompt').oninput=()=>{manual[language]=val('prompt');countText();};
$('reset').onclick=()=>{manual=[null,null];refreshPrompt();};
$('vi').onclick=()=>{language=0;refreshPrompt();};
$('en').onclick=()=>{language=1;refreshPrompt();};
$('copyPrompt').onclick=async()=>{
  try{await navigator.clipboard.writeText(val('prompt'));say('Đã sao chép nội dung.');}
  catch{$('prompt').select();say('Đã chọn nội dung. Dùng lệnh Sao chép của thiết bị.');}
};
$('saveText').onclick=()=>download(new Blob(['\ufeffTiếng Việt\n\n',promptAt(0),'\n\nEnglish\n\n',promptAt(1)],{type:'text/plain;charset=utf-8'}),'Yeu-cau-song-ngu.txt');
function displayRefs(){
  $('refs').replaceChildren(...refs.map((r,i)=>{
    const row=document.createElement('div'),select=document.createElement('select');
    select.setAttribute('aria-label','Vai trò ảnh '+(i+1));
    setOptions(select,lookups.role,r.role);
    select.onchange=()=>{r.role=+select.value;refreshPrompt();};
    const remove=button('Bỏ',()=>{refs.splice(i,1);displayRefs();});
    row.append(String(i+1),r.thumb,select,remove);
    return row;
  }));
  refreshPrompt();
}
function addRefs(files){
  job('Đọc ảnh tham chiếu',async tick=>{
    const group=[];
    for(const [i,file] of files.entries()){
      tick(i+1,files.length);
      const src=await decode(file,250),thumb=surface(118,118);
      cover(thumb.getContext('2d'),photo(src,''),0,0,118,118);
      src.close?.();
      group.push({file,thumb,role:i+refs.length?1:0});
    }
    tick();refs.push(...group);displayRefs();
  });
}
inputFiles('references',addRefs);
dropFiles($('settings'),addRefs);
// The integration boundary is deliberately separate from the offline UI.
function photoRequest(){
  return {prompt:promptAt(language),language:language?'en':'vi',ratio:$('ratio').selectedIndex?val('ratio'):'original',
    references:refs.map(r=>({file:r.file,role:lookups.role[r.role][1]}))};
}
function storeFavorites(next){
  try{localStorage.setItem(favoriteKey,JSON.stringify(next));saved=next;displayFavorites();}
  catch{say('Không lưu được. Kiểm tra quyền lưu trữ hoặc tải TXT để giữ nội dung.');}
}
function displayFavorites(){
  $('favCount').textContent='Bộ yêu thích ('+saved.length+')';
  $('favs').replaceChildren(...saved.map((pair,i)=>{
    const row=document.createElement('div');row.className='flex';
    const open=button(pair[0].slice(0,72)||'Mẫu '+(i+1),()=>{manual=pair.slice();refreshPrompt();say('Đã mở hai bản chữ. Ảnh tham chiếu không được lưu.');});
    const remove=button('Xóa',()=>{if(confirm('Xóa yêu cầu này khỏi bộ yêu thích?'))storeFavorites(saved.filter((_,j)=>j!==i));});
    row.append(open,remove);return row;
  }));
}
try{
  const items=JSON.parse(localStorage.getItem(favoriteKey));
  if(Array.isArray(items))saved=items.filter(p=>Array.isArray(p)&&p.length===2&&p.every(v=>typeof v==='string'));
}catch{}
$('favorite').onclick=()=>{
  const pair=[promptAt(0),promptAt(1)];
  if(!saved.some(p=>p[0]===pair[0]&&p[1]===pair[1]))storeFavorites([pair,...saved]);
  $('favorites').open=true;
};
function drawResult(exporting=false){
  const src=resultImage;
  const sw=turns%2?src.height:src.width,sh=turns%2?src.width:src.height;
  const [a,b]=val('crop').split(':').map(Number);
  const ratio=a&&b?a/b:sw/sh;
  const w=Math.max(1,Math.round(Math.min(sw,sh*ratio))),h=Math.max(1,Math.round(Math.min(sh,sw/ratio)));
  const c=exporting?surface(w,h):$('resultView');
  const k=exporting?1:Math.min(1,1450/Math.max(w,h));
  c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';
  rect(g,'white',0,0,c.width,c.height);
  const scale=Math.max(c.width/sw,c.height/sh)*num('zoom')/100;
  g.translate((c.width-sw*scale)*num('panX')/100+sw*scale/2,(c.height-sh*scale)*num('panY')/100+sh*scale/2);
  g.rotate(turns*Math.PI/2);
  g.filter='brightness('+num('brightness')+'%) contrast('+num('contrast')+'%)';
  g.drawImage(src,-src.width*scale/2,-src.height*scale/2,src.width*scale,src.height*scale);
  $('dims').textContent=w+' × '+h+' px';
  return c;
}
function resetImage(){
  turns=0;$('crop').selectedIndex=0;
  for(const el of $('sliders').querySelectorAll('input'))el.value=el.defaultValue;
  drawResult();
}
function loadResult([file]){
  job('Mở ảnh kết quả',async tick=>{
    const src=await decode(file);
    tick();resultImage?.close?.();resultImage=src;
    $('adjust').hidden=false;resetImage();
    $('edit').scrollIntoView({block:'start'});
  });
}
$('toEdit').onclick=()=>$('edit').scrollIntoView({block:'start'});
inputFiles('result',loadResult);dropFiles($('edit'),loadResult);
$('sliders').oninput=()=>drawResult();
$('rotate').onclick=()=>{turns=(turns+1)%4;drawResult();};
$('restore').onclick=resetImage;
for(const id of ['png','jpg'])$(id).onclick=()=>job('Xuất ảnh',async()=>{
  const c=drawResult(true);
  return {name:'Anh-ket-qua.'+id,blob:id==='jpg'?await jpegWithDpi(c,300):await png300(c)};
});
setMode(0);displayFavorites();
