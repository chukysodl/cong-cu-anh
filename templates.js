'use strict';
// All compositions share a 1000-unit design width. Export sizes are independent.
const templates=[];
function design(name,group,format,bg,build){
  const [width,height]=format;
  const layers=[];
  const add=(kind,x,y,w,h,color,extra={})=>layers.push({kind,x,y,w,h,color,angle:0,alpha:100,...extra});
  const text=(x,y,w,size,value,color,options={})=>{
    const lines=value.split('\n').length;
    add('text',x,y,w,lines*size*1.25,color,{value,size,align:'center',font:'Arial',bold:true,
      italic:false,curve:0,outline:0,edge:'#ffffff',shadow:0,...options});
  };
  const shape=(x,y,w,h,color,form='box',extra)=>add('shape',x,y,w,h,color,{form,...extra});
  const pic=(x,y,w,h,asset='school',radius=0,extra)=>add('image',x,y,w,h,'#ffffff',{asset,radius,zoom:100,panX:50,panY:50,...extra});
  build(text,shape,pic);
  templates.push({name,group,width,height,bg,layers});
}

const vertical=[2480,3508], horizontal=[3508,2480], square=[2400,2400], wide=[3200,1200];
const serif={font:'Georgia'}, pen={font:'Georgia',italic:true,bold:false}, left={align:'left'};
const ivory='#fff8e6', white='#ffffff', navy='#12284f', honey='#ffc84e', coral='#ee5b44', pine='#14544f';
const school='TRƯỜNG TIỂU HỌC BAN MAI';

design('Ngày tựu trường','Trường học',vertical,'#2343ac',(t,s,p)=>{
  s(50,55,900,1300,'#385cc8','arch');
  p(95,494,810,814,'school',47);
  t(60,108,880,32,school,ivory);
  t(30,190,940,117,'Khai giảng',honey,{...serif,curve:60});
  t(90,393,820,48,'NĂM HỌC 2026 – 2027',white);
  s(61,1070,245,245,coral,'seal',{angle:-9});
  t(67,1146,234,67,'05/9',white,{angle:-9});
  t(295,1325,620,29,'07:30   •   SÂN TRƯỜNG BAN MAI',white);
});
design('Dấu ấn một năm','Trường học',vertical,ivory,(t,s,p)=>{
  s(0,0,52,1415,coral);
  t(106,81,820,34,'LỄ TỔNG KẾT  /  2026 – 2027',pine,left);
  t(100,162,885,122,'Dấu ấn\nmột năm',navy,{...serif,...left});
  s(784,180,157,157,honey,'burst');
  p(105,529,490,572,'library',3);
  p(615,529,328,277,'sunset',3);
  p(615,825,328,276,'school',3);
  t(105,1150,790,57,'Hẹn gặp lại mùa thu!',coral,{...pen,...left});
  t(110,1278,840,32,'LỚP 5A    /    26 THÁNG 5    /    HỘI TRƯỜNG',navy,left);
});
design('Ngày hội khoa học','Trường học',square,'#111d45',(t,s,p)=>{
  s(466,-126,700,700,'#644dea','circle');
  s(700,24,278,278,'#65ead1','orbit');
  t(65,88,500,34,'CLB SÁNG TẠO',white,left);
  t(58,290,910,118,'NGÀY HỘI\nKHOA HỌC',white,{...left,shadow:9});
  s(70,632,428,100,'#66f1cd','pill');
  t(70,654,428,43,'STEM • 2027',navy);
  t(73,784,900,46,'Khám phá thế giới bằng thí nghiệm',white,left);
  t(74,875,840,30,'Thứ Bảy  •  08:00  •  Nhà đa năng','#72eacd',left);
});
design('Hội sách sân trường','Trường học',horizontal,'#f4b840',(t,s,p)=>{
  s(0,0,417,707,pine);
  p(47,54,387,595,'library',45,{angle:-5});
  t(469,83,490,30,'THƯ VIỆN BAN MAI',pine);
  t(452,167,531,93,'Mở sách\nmở đời',navy,serif);
  s(569,457,283,9,ivory);
  t(467,510,507,39,'Đổi sách lấy cây xanh',pine,pen);
  t(477,610,484,25,'21 THÁNG 4   •   08:30',navy);
});
design('Tri ân 20/11','Ngày lễ',vertical,'#f4e8d5',(t,s,p)=>{
  s(63,60,874,1294,'#aa7638','frame');
  s(145,163,710,710,'#cf674f','bouquet');
  t(118,117,764,37,'NGÀY NHÀ GIÁO VIỆT NAM',pine,{curve:38});
  t(80,876,840,136,'20/11','#962f36',serif);
  t(84,1081,832,68,'Thay lời tri ân',pine,pen);
  t(112,1234,776,29,'Kính tặng thầy cô với tất cả yêu thương',navy);
});
design('Tháng ba rực rỡ','Ngày lễ',square,'#fbd5df',(t,s,p)=>{
  s(-154,301,722,722,'#ef5948','flower');
  s(582,-94,588,588,'#f4718b','flower');
  s(303,183,395,589,'#a5204f','arch');
  t(312,331,376,145,'8/3',ivory,pen);
  t(325,552,350,32,'TÔN VINH\nPHÁI ĐẸP',white);
  t(446,845,520,51,'Rạng rỡ mỗi ngày','#922344',pen);
});
design('Duyên Việt 20/10','Ngày lễ',horizontal,'#094f49',(t,s,p)=>{
  s(530,-115,665,914,'#0d6962','circle');
  s(472,8,571,690,'#ee998e','bouquet',{angle:16});
  t(54,101,566,29,'NGÀY PHỤ NỮ VIỆT NAM',ivory,left);
  t(48,187,548,128,'20.10','#f1c37f',{...left,...serif});
  t(55,366,506,67,'Duyên Việt',white,{...left,...pen});
  t(57,544,483,28,'Chúc bạn luôn an vui\nvà tự tin tỏa sáng.',ivory,{...left,bold:false});
});
design('Lời cảm ơn','Ngày lễ',square,'#521944',(t,s,p)=>{
  s(201,151,598,678,'#ffbd79','arch');
  p(229,179,542,620,'sunset',48);
  s(65,605,870,228,ivory,'box',{angle:-5});
  t(80,654,840,87,'Cảm ơn cô!','#701947',{...pen,angle:-5});
  t(30,42,940,33,'20   /   11      •      GỬI NGƯỜI TRUYỀN CẢM HỨNG',ivory);
  s(703,136,173,173,honey,'burst');
  t(80,911,840,26,'Tập thể lớp 5A kính tặng',ivory);
});
design('Giấy khen truyền thống','Giấy khen',horizontal,'#fffaf0',(t,s)=>{
  s(20,20,960,667,'#b98936','frame');
  s(37,37,926,633,'#b98936','frame');
  t(90,68,820,23,school,navy);
  t(50,126,900,86,'GIẤY KHEN','#a21f32',serif);
  t(80,254,840,26,'Tặng học sinh',navy,pen);
  t(60,298,880,61,'Nguyễn Minh Anh',navy,serif);
  t(75,408,850,26,'Đã có thành tích xuất sắc trong học tập',navy,{bold:false});
  t(100,461,800,22,'Năm học 2026 – 2027',navy,pen);
  t(556,538,372,21,'HIỆU TRƯỞNG',navy);
  s(147,489,129,145,'#bf933d','medal');
});
design('Chứng nhận sáng tạo','Giấy khen',horizontal,white,(t,s)=>{
  s(0,0,229,707,'#192f65');
  s(-30,347,321,321,'#326ee8','orbit');
  s(106,82,235,250,honey,'medal');
  t(370,94,550,21,'TRUNG TÂM SÁNG TẠO TRẺ','#2352be',left);
  t(364,148,602,62,'CHỨNG NHẬN',navy,left);
  t(303,312,630,63,'Đỗ Bảo Ngọc','#1941a3',{...left,...pen});
  s(305,408,610,4,'#2b64c2');
  t(306,446,645,27,'Hoàn thành khóa học Thiết kế số\nvới dự án cuối kỳ xuất sắc.',navy,{...left,bold:false});
  t(306,600,615,22,'THÁNG 6  /  2027                       BAN TỔ CHỨC',navy,left);
});
design('Thư mời họp phụ huynh','Mời & báo tin',vertical,'#f8f3ed',(t,s,p)=>{
  p(0,0,1000,460,'school');
  s(79,350,842,976,white,'box');
  s(425,303,150,150,'#f89566','flower');
  t(103,493,794,104,'Thư mời',pine,pen);
  t(95,666,810,43,'HỌP PHỤ HUYNH LỚP 4A',navy);
  t(111,806,778,32,'Kính mời quý phụ huynh tham dự\nbuổi gặp mặt đầu năm học.',pine,{bold:false});
  s(202,969,596,110,pine,'pill');
  t(197,1001,606,33,'08:00  •  15/09  •  PHÒNG 204',white);
  t(102,1179,796,41,'Trân trọng kính mời!',navy,pen);
});
design('Thiệp mời dạ tiệc','Mời & báo tin',square,'#221b36',(t,s)=>{
  s(88,50,824,902,'#463653','arch');
  s(352,76,296,296,'#f1cd8a','burst');
  t(120,386,760,31,'TRÂN TRỌNG KÍNH MỜI',ivory);
  t(30,486,940,92,'Đêm hội cuối năm','#ffd89c',serif);
  t(150,672,700,51,'18:30  /  28.12',white,pen);
  t(110,832,780,28,'SẢNH HOA SEN    •    TRANG PHỤC TRANG TRỌNG',ivory);
});
design('Thông báo nghỉ lễ','Mời & báo tin',square,'#f8f5ed',(t,s)=>{
  s(0,0,1000,285,coral);
  t(42,54,916,39,'VĂN PHÒNG CƠ QUAN',white,left);
  t(42,134,916,87,'THÔNG BÁO',white,left);
  s(60,363,297,343,navy,'box');
  t(64,418,289,129,'02',white);
  t(64,603,289,38,'THÁNG 9',honey);
  t(407,374,565,54,'Lịch nghỉ lễ\nQuốc khánh',navy,{...left,...serif});
  t(408,592,568,33,'Vui lòng hoàn tất bàn giao\ntrước kỳ nghỉ.',navy,{...left,bold:false});
  s(60,809,880,6,navy);
  t(60,869,896,35,'Mở cửa trở lại lúc 08:00 ngày 04/09',navy,left);
});
design('Tuyển thành viên','Mời & báo tin',vertical,'#c4ff6a',(t,s,p)=>{
  s(0,100,1000,285,'#151824','box',{angle:-7});
  t(12,150,976,119,'GIA NHẬP',white,{angle:-7});
  p(83,422,834,567,'library',0,{angle:4});
  s(669,749,302,302,'#ff795b','seal');
  t(679,855,277,60,'CLB',navy,{angle:13});
  t(61,1063,906,88,'NHIẾP ẢNH',navy,left);
  t(61,1225,885,36,'Đăng ký tại phòng Đoàn trước 30/09',navy,left);
});
design('Hội nghị cán bộ','Hội nghị',wide,'#a81924',(t,s)=>{
  s(-106,106,369,369,'#bf3031','orbit');
  s(755,-90,312,312,'#bd2b32','orbit');
  s(44,29,912,317,'#eeb665','frame');
  t(76,54,848,19,'ĐƠN VỊ TỔ CHỨC    •    VĂN PHÒNG',ivory);
  t(59,113,882,67,'HỘI NGHỊ','#ffe58a',serif);
  t(58,213,884,30,'CÁN BỘ, CÔNG CHỨC, VIÊN CHỨC',white);
  t(90,293,820,19,'Ngày 15 tháng 01 năm 2027',ivory,pen);
});
design('Diễn đàn chuyển đổi số','Hội nghị',wide,'#0b1b48',(t,s)=>{
  s(693,-66,478,478,'#294ddb','circle');
  s(650,10,335,335,'#60e8d3','orbit');
  t(51,48,556,22,'DIỄN ĐÀN   /   2027','#56f8ce',left);
  t(44,112,738,64,'CHUYỂN ĐỔI SỐ',white,left);
  t(51,211,600,31,'Kết nối dữ liệu • Phục vụ cộng đồng','#b7d6ff',left);
  t(51,305,580,20,'08:00    —    HỘI TRƯỜNG A',white,left);
});
for(const verticalPlan of [false,true]){
  design(verticalPlan?'Lịch học theo ngày':'Thời khóa biểu tuần','Lịch học',verticalPlan?vertical:horizontal,verticalPlan?'#fff1dc':'#e9f2ff',(t,s)=>{
    const color=verticalPlan?'#963e28':'#214991';
    t(45,40,910,verticalPlan?72:52,verticalPlan?'Tuần của em':'THỜI KHÓA BIỂU',color,verticalPlan?{...left,...serif}:left);
    t(47,verticalPlan?149:120,884,verticalPlan?33:23,'Lớp 4A    •    Học kỳ I    •    Trường Ban Mai',navy,left);
    const subjects=['Toán','Tiếng Việt','Âm nhạc','Tiếng Anh','Khoa học','Thể dục','Mỹ thuật','Tin học'];
    for(let day=0;day<5;day++){
      const x=verticalPlan?48:42+day*184, y=verticalPlan?252+day*220:188;
      s(x,y,verticalPlan?904:173,verticalPlan?195:451,white,'pill',{radius:16});
      s(x,y,verticalPlan?172:173,verticalPlan?195:73,day%2?pine:color,'pill',{radius:15});
      t(x,y+(verticalPlan?80:21),172,verticalPlan?30:25,'Thứ '+(day+2),white);
      for(let k=0;k<4;k++){
        const tx=verticalPlan?x+180+k*178:x;
        t(tx,y+(verticalPlan?81:112+k*82),173,verticalPlan?28:25,subjects[(day*3+k)%8],navy,{bold:false});
      }
    }
  });
}
design('Bìa Facebook câu lạc bộ','Mạng xã hội',[2460,936],pine,(t,s,p)=>{
  p(0,0,440,381,'sunset');
  s(368,-32,89,460,honey,'box',{angle:9});
  t(483,67,483,25,'CÂU LẠC BỘ DÃ NGOẠI',ivory);
  t(450,141,530,68,'Đi để lớn',white,pen);
  t(487,277,486,22,'Mỗi tháng một hành trình',ivory);
});
design('Bìa Facebook thư viện','Mạng xã hội',[2460,936],'#fff2db',(t,s,p)=>{
  p(33,54,218,278,'library',8,{angle:-5});
  p(748,38,210,294,'school',44);
  t(241,74,508,32,'THƯ VIỆN CỘNG ĐỒNG',pine);
  t(236,147,530,66,'Góc đọc sách',navy,serif);
  t(235,269,525,22,'MỞ CỬA MỖI NGÀY  •  08:00 – 17:00',coral);
});
design('YouTube mẹo văn phòng','Mạng xã hội',[2560,1440],'#632ed0',(t,s,p)=>{
  s(535,-83,625,731,'#ffcf3e','circle');
  s(593,90,390,392,navy,'burst');
  t(575,177,417,148,'05',white,{angle:8});
  t(36,62,589,33,'HỌC NHANH  /  TẬP 01',white,left);
  t(32,136,625,91,'MẸO HAY\nVĂN PHÒNG',white,{...left,outline:6,edge:'#251254',shadow:6});
  s(41,422,502,73,'#53efba','pill');
  t(65,438,454,30,'LÀM NGAY TRONG 1 PHÚT',navy);
});
design('YouTube khám phá','Mạng xã hội',[2560,1440],navy,(t,s,p)=>{
  p(0,0,1000,563,'school');
  s(0,0,1000,563,'#0b183a','fade');
  t(41,302,914,93,'GÓC SÂN TRƯỜNG',white,{...left,shadow:8,outline:3,edge:navy});
  t(50,453,874,41,'Bí mật sau giờ tan học',honey,{...pen,...left});
  s(53,45,216,59,coral,'pill');
  t(56,59,210,24,'TẬP 01   ▶',white);
});
