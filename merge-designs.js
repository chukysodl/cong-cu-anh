'use strict';
// Reuse IMG-04 layouts and its auto-fitting renderer. Keep the originals unchanged.
const mergeDesigns=(()=>{
  function adapt(original,name,values){
    const doc=copy(templates.find(d=>d.name===original));
    doc.name=name;
    doc.layers.filter(l=>l.kind==='text').forEach((l,i)=>l.value=values[i]);
    return doc;
  }
  const award=adapt('Giấy khen truyền thống','Giấy khen',
    ['{{donvi}}','GIẤY KHEN','Tặng học sinh','{{ten}}','{{noidung}}','{{lop}}  •  {{ngay}}','HIỆU TRƯỞNG']);
  const certificate=adapt('Chứng nhận sáng tạo','Chứng nhận',
    ['{{donvi}}','CHỨNG NHẬN','{{ten}}','{{noidung}}','{{ngay}}                  BAN TỔ CHỨC']);
  const invite=adapt('Thư mời họp phụ huynh','Giấy mời',
    ['Giấy mời','Kính mời {{ten}}','Tham dự buổi gặp mặt {{lop}}\ntại {{donvi}}','08:00  •  {{ngay}}','Trân trọng kính mời!']);
  const custom=(...args)=>{design(...args);return templates.pop();};
  const student=custom('Thẻ học sinh','Thẻ',[1016,638],'#f5fafc',(t,s,p)=>{
    s(0,0,1000,126,pine);s(0,126,1000,10,'#eeb64a');
    t(40,32,920,46,'{{donvi}}',white);
    s(42,176,287,378,white);s(42,176,287,378,pine,'frame');
    t(55,334,261,37,'Ảnh 3 × 4',pine);p(46,180,279,370,'person');
    t(385,175,571,48,'THẺ HỌC SINH',pine,left);
    t(382,277,570,56,'{{ten}}',navy,left);
    t(382,390,570,38,'Lớp    {{lop}}',navy,{...left,bold:false});
    t(382,480,570,38,'Mã     {{ma}}',pine,left);
    s(0,604,1000,24,pine);
  });
  const delegate=custom('Thẻ đại biểu','Thẻ',[1063,1417],white,(t,s,p)=>{
    s(0,0,1000,548,navy);s(601,-153,528,528,'#4561aa','orbit');
    t(55,99,890,44,'{{donvi}}',white);t(62,206,876,102,'ĐẠI BIỂU',honey);
    s(301,402,398,480,'#e3eeff','pill',{radius:32});
    t(311,611,378,45,'Ảnh đại biểu',navy);p(309,410,382,464,'person',6);
    t(44,939,912,76,'{{ten}}',navy);t(55,1064,890,44,'{{chucvu}}',pine);
    s(0,1212,1000,121,navy);t(58,1245,884,40,'{{ma}}    /    {{ngay}}',white);
  });
  const sign=custom('Biển tên','Bàn',[2362,945],'#801e2e',(t,s)=>{
    s(14,14,972,372,'#e1b464','frame');s(438,102,124,3,honey);
    t(72,41,856,34,'{{donvi}}',ivory);t(38,136,924,87,'{{ten}}',white,serif);
    t(54,288,892,42,'{{chucvu}}',ivory,pen);
  });
  return [award,invite,student,delegate,sign,certificate].map((doc,i)=>({
    doc,original:copy(doc),photo:doc.layers.some(l=>l.asset==='person'),
    mm:[[297,210],[210,297],[86,54],[90,120],[200,80],[297,210]][i]
  }));
})();
