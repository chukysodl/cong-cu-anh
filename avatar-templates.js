'use strict';
const artSizes=[
  {id:'avatar',name:'Ảnh đại diện tròn (TikTok, Facebook)',width:1080,height:1080,shape:'circle'},
  {id:'square',name:'Bài viết vuông 1:1',width:1080,height:1080,shape:'rect'},
  {id:'portrait',name:'Thơ, trích dẫn dọc 4:5',width:1080,height:1350,shape:'rect'},
  {id:'story',name:'Bìa TikTok, tin 9:16',width:1080,height:1920,shape:'rect',safe:[.06,.13,.8,.62]},
  {id:'fbcover',name:'Ảnh bìa Facebook',width:1640,height:624,shape:'rect',safe:[.13,.04,.74,.92]},
  {id:'ytcover',name:'Ảnh bìa YouTube 16:9',width:2560,height:1440,shape:'rect',safe:[.198,.353,.604,.294]},
  {id:'wide',name:'Ảnh ngang 16:9',width:1920,height:1080,shape:'rect'}
];
const docDefaults={v:1,name:'Thiết kế',size:'avatar',width:1080,height:1080,shape:'circle',safe:null,corner:0,bg:'gradient',bgA:'#3857d6',bgB:'#8f6ae8',bgTilt:60,
  photo:'',photoFit:'cover',photoZoom:100,photoX:50,photoY:50,photoLook:'',shade:0,shadeColor:'#0c1738',shadeEven:false,ring:'none',ringWidth:34,ringA:'#ffffff',ringB:'#ffd45c',layers:[]};
const look=name=>looks.find(l=>l[0]===name)[1];
const word=(value,x,y,size,extra={})=>({...textDefaults,value,x,y,size,...extra});
const deco=(form,x,y,w,color,extra={})=>({...shapeDefaults,form,x,y,w,h:w,color,...extra});
function design(name,size,extra,layers){
  const s=artSizes.find(v=>v.id===size);
  return {...docDefaults,name,size,width:s.width,height:s.height,shape:s.shape,safe:s.safe||null,...extra,layers};
}
const artTemplates=[
  design('Vòng chữ quanh ảnh','avatar',{photo:'demo',ring:'solid',ringWidth:118,ringA:'#20347e',photoZoom:100},[
    word('LỚP HỌC HẠNH PHÚC',500,500,68,{path:'circle',radius:441,spacing:5,c1:'#ffe08a'}),
    word('Cô Mai • 4A',500,500,58,{path:'circle',side:'bottom',radius:441,spacing:3})]),
  design('Viền chuyển sắc','avatar',{photo:'demo',ring:'gradient',ringWidth:46,ringA:'#ff5f9e',ringB:'#ffc24d',shade:62},[
    word('Minh An',500,800,128,{font:'Palatino Linotype',...look('Bóng mềm')})]),
  design('Chữ cái đầu','avatar',{bg:'gradient',bgA:'#0f7d6c',bgB:'#0a3d62',ring:'double',ringWidth:40,ringA:'#ffe19a',ringB:'#ffffff'},[
    word('BM',500,470,400,{font:'Palatino Linotype',...look('Vàng kim')}),word('BAN MAI',500,735,72,{spacing:14,c1:'#fff3cf'})]),
  design('Neon kênh sáng tạo','avatar',{bg:'radial',bgA:'#33206b',bgB:'#0b0a21',ring:'gradient',ringWidth:26,ringA:'#ff3ec8',ringB:'#35d9ff'},[
    word('Góc nhỏ',500,430,170,{...look('Neon')}),word('KỂ CHUYỆN MỖI NGÀY',500,630,52,{path:'arc',bend:-16,spacing:4,c1:'#c9f6ff',glow:14,glowColor:'#35d9ff'})]),
  design('Trích dẫn trên ảnh','square',{photo:'school',shade:78,shadeEven:true},[
    word('“',500,250,300,{font:'Palatino Linotype',c1:'#ffd45c'}),word('Mỗi ngày học một điều nhỏ,\nmỗi năm đi một quãng xa.',500,520,76,{font:'Palatino Linotype',bold:false,italic:true,w:900,shadow:10,shadowAlpha:60}),
    word('Góc lớp học',500,810,42,{c1:'#ffd45c',spacing:4})]),
  design('Ca dao trên nền giấy','portrait',{bg:'gradient',bgA:'#fff8e6',bgB:'#f3dcb0',bgTilt:80,ring:'double',ringWidth:26,ringA:'#a9542e',ringB:'#dca75e'},[
    deco('flower',500,190,130,'#c8553d'),word('Công cha như núi Thái Sơn\nNghĩa mẹ như nước trong nguồn chảy ra\nMột lòng thờ mẹ kính cha\nCho tròn chữ hiếu mới là đạo con',500,610,50,{font:'Palatino Linotype',italic:true,bold:false,c1:'#5b2c17',leading:200,w:920}),
    word('Ca dao Việt Nam',500,1010,42,{c1:'#a9542e',spacing:3})]),
  design('Thơ bên cửa sổ','portrait',{photo:'sunset',shade:88,photoZoom:115},[
    word('Trăm năm trong cõi người ta\nChữ tài chữ mệnh khéo là ghét nhau',500,930,53,{font:'Palatino Linotype',italic:true,leading:165,w:920,shadow:12,shadowAlpha:80}),
    word('Nguyễn Du • Truyện Kiều',500,1105,38,{c1:'#ffdf9c',spacing:2})]),
  design('Bìa TikTok nổi khối','story',{bg:'gradient',bgA:'#ffcf5c',bgB:'#ff6f61',bgTilt:75},[
    deco('burst',500,770,860,'#ffe9a8',{alpha:55}),word('MẸO\nHỌC TỐT',470,700,190,{...look('Nổi khối'),depth:22,c1:'#ffffff',depthColor:'#b12f3d',leading:112}),
    word('3 phút mỗi ngày',470,1060,74,{path:'wave',bend:35,c1:'#6d1733'})]),
  design('Bìa kênh Facebook','fbcover',{photo:'library',shade:55,shadeEven:true},[
    word('Thư viện nhỏ của chúng mình',500,150,60,{font:'Palatino Linotype',...look('Bóng mềm'),w:900}),word('Đọc • Viết • Sẻ chia',500,262,31,{c1:'#ffe08a',spacing:4})]),
  design('Bìa YouTube','ytcover',{bg:'gradient',bgA:'#0c2b66',bgB:'#1794a5',bgTilt:20},[
    deco('orbit',130,110,300,'#4fd2d8',{alpha:45}),deco('orbit',890,470,260,'#ffd45c',{alpha:45}),word('LỚP HỌC SỐ',500,262,86,{...look('Biển xanh'),spacing:3,w:590}),word('Bài giảng mới mỗi tuần',500,336,34,{c1:'#ffffff',w:590})]),
  design('Chữ dán trong suốt','square',{bg:'none'},[word('Chúc mừng\nsinh nhật',500,500,170,{...look('Nhãn dán'),leading:120})]),
  design('Lời cảm ơn cong','square',{bg:'solid',bgA:'#fff4ef',corner:0},[
    word('Cảm ơn thầy cô',500,420,120,{font:'Palatino Linotype',path:'arc',bend:48,...look('Hoàng hôn')}),deco('bouquet',500,590,300,'#e05b6f'),word('Những điều nhỏ, nhớ rất lâu',500,850,48,{c1:'#7a3044',italic:true,font:'Palatino Linotype',bold:false})])
];
