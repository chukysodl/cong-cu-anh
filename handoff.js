'use strict';
// IMG-20. Mở lại dự án. Dữ liệu nằm trong IndexedDB của trình duyệt này, không gửi đi đâu.
// Chỉ nhớ dự án khi người dùng bật ở trang chủ. Tệp JSON tải về vẫn là bản lưu chính.
const projectHub=(()=>{
  const kinds={restore:['restore.html','Phục chế ảnh'],portrait:['portrait.html','Studio chân dung'],avatar:['avatar.html','Studio sáng tạo'],poster:['poster.html','Poster'],plan:['plan.html','Sơ đồ']},keepKey='cong-cu-anh-nho-du-an',LIMIT=12;
  function open(){return new Promise((ok,no)=>{const r=indexedDB.open('cong-cu-anh',1);r.onupgradeneeded=()=>{r.result.createObjectStore('recent',{keyPath:'id'});r.result.createObjectStore('pending');};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
  async function use(store,mode,fn){
    const db=await open();
    try{return await new Promise((ok,no)=>{const t=db.transaction(store,mode),r=fn(t.objectStore(store));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error||Error('Không ghi được vào bộ nhớ trình duyệt.'));});}finally{db.close();}
  }
  function kindOf(data){
    const m=/^cong-cu-anh\/(restore|portrait|avatar)$/.exec(data?.format||'');if(m)return m[1];
    if(data?.version===1&&Array.isArray(data.doc?.layers)&&!data.format)return 'poster';
    if(data?.version===1&&Array.isArray(data.items)&&['A3','A4'].includes(data.paper))return 'plan';
    return '';
  }
  const inspect=async blob=>{try{return kindOf(JSON.parse(await blob.text()));}catch{return '';}};
  const keeping=()=>{try{return localStorage.getItem(keepKey)==='1';}catch{return false;}};
  const setKeeping=on=>{try{on?localStorage.setItem(keepKey,'1'):localStorage.removeItem(keepKey);return true;}catch{return false;}};
  const list=async()=>(await use('recent','readonly',s=>s.getAll())).sort((a,b)=>b.time-a.time);
  const remove=id=>use('recent','readwrite',s=>s.delete(id)),clear=()=>use('recent','readwrite',s=>s.clear());
  async function remember(blob,name){
    const kind=await inspect(blob);if(!kind)return false;
    const old=await list(),id=kind+'/'+name;
    await use('recent','readwrite',s=>{for(const v of old.filter(v=>v.id!==id).slice(LIMIT-1))s.delete(v.id);return s.put({id,kind,name,time:Date.now(),size:blob.size,blob});});
    return true;
  }
  async function send(blob,name){
    const kind=await inspect(blob);if(!kind)throw Error('Đây không phải tệp dự án của bộ công cụ này.');
    await use('pending','readwrite',s=>s.put({blob,name,time:Date.now()},kind));
    location.href=kinds[kind][0]+'?mo-du-an=1';
  }
  async function receive(){
    const input=document.getElementById('open'),kind=Object.keys(kinds).find(k=>location.pathname.endsWith('/'+kinds[k][0]));
    if(!input||!kind||!/[?&]mo-du-an=1/.test(location.search))return;
    history.replaceState(null,'',location.pathname.split('/').pop()+location.hash);
    const got=await use('pending','readonly',s=>s.get(kind));await use('pending','readwrite',s=>s.delete(kind));
    if(!got||Date.now()-got.time>120000)return;
    const box=new DataTransfer();box.items.add(new File([got.blob],got.name,{type:'application/json'}));
    input.files=box.files;input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  return Object.freeze({kinds,inspect,keeping,setKeeping,list,remove,clear,remember,send,receive});
})();
if(document.getElementById('open')){
  // Ghi thêm bản nhớ khi người dùng bấm Lưu dự án. Tệp vẫn tải về như trước.
  const saveFile=download;
  download=function(blob,name){
    saveFile(blob,name);
    if(/\.json$/i.test(name)&&projectHub.keeping())projectHub.remember(blob,name).catch(()=>say('Đã tải tệp dự án. Trình duyệt không còn chỗ để nhớ dự án này.'));
  };
  projectHub.receive().catch(()=>say('Không mở được dự án từ trang chủ. Hãy bấm Mở dự án.'));
}
