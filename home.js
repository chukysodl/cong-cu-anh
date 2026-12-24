'use strict';
// IMG-20. Tìm công cụ và mở lại dự án trên trang chủ.
(()=>{
  const find=document.getElementById('find'),found=document.getElementById('found'),rest=document.getElementById('allTools'),note=document.getElementById('hubNote'),recent=document.getElementById('recent'),keep=document.getElementById('keep');
  function show(){
    const q=find.value.trim(),list=searchTools(q);
    found.hidden=!q;rest.hidden=!!q;
    found.replaceChildren(...(list.length?list.slice(0,12).map(t=>{
      const card=document.createElement('div'),a=document.createElement('a'),b=document.createElement('b'),p=document.createElement('span'),h=document.createElement('a');
      a.href=t.href;b.textContent=t.name;p.textContent=t.short+(t.net?' Cần mạng lần đầu.':'');a.append(b,p);
      h.href='help.html#'+t.id;h.textContent='Hướng dẫn';h.className='how';card.append(a,h);return card;
    }):[Object.assign(document.createElement('p'),{textContent:'Chưa thấy công cụ phù hợp. Thử từ ngắn hơn, ví dụ: nền, mờ, in, chữ ký.'})]));
  }
  find.oninput=show;
  find.onkeydown=e=>{if(e.key==='Enter')found.querySelector('a')?.click();if(e.key==='Escape'){find.value='';show();}};
  document.getElementById('openProject').onchange=async e=>{
    const [file]=e.target.files;e.target.value='';if(!file)return;
    try{await projectHub.send(file,file.name);}catch(err){note.textContent=err.message||'Không mở được dự án.';}
  };
  async function draw(){
    keep.checked=projectHub.keeping();
    let list=[];try{list=await projectHub.list();}catch{note.textContent='Trình duyệt này không cho lưu dự án. Vẫn mở được từ tệp.';}
    document.getElementById('forget').hidden=!list.length;
    recent.replaceChildren(...list.map(v=>{
      const row=document.createElement('div'),b=document.createElement('button'),x=document.createElement('button'),name=document.createElement('b'),info=document.createElement('span');
      name.textContent=v.name.replace(/\.json$/i,'');info.textContent=projectHub.kinds[v.kind][1]+' • '+new Date(v.time).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})+' • '+(v.size/1048576).toFixed(1)+' MB';
      b.append(name,info);b.onclick=()=>projectHub.send(v.blob,v.name).catch(()=>{note.textContent='Không mở được dự án này.';});
      x.textContent='Xóa';x.setAttribute('aria-label','Xóa '+v.name);x.onclick=async()=>{await projectHub.remove(v.id);draw();};row.append(b,x);return row;
    }));
  }
  keep.onchange=()=>{if(!projectHub.setKeeping(keep.checked))note.textContent='Trình duyệt không lưu được lựa chọn này.';else note.textContent=keep.checked?'Từ giờ, mỗi lần Lưu dự án sẽ có thêm một bản nhớ ở đây. Đừng bật trên máy dùng chung.':'Đã tắt. Các bản đã nhớ vẫn còn cho đến khi bạn xóa.';};
  document.getElementById('forget').onclick=async()=>{if(confirm('Xóa mọi dự án đã nhớ trên trình duyệt này? Tệp đã tải về không bị xóa.')){await projectHub.clear();draw();}};
  addEventListener('pageshow',draw);
  show();
})();
