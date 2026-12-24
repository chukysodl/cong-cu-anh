'use strict';
// IMG-20. Danh mục chức năng. Trang chủ tìm trong đây, trang hướng dẫn dựng từ đây.
// net: true là chức năng cần mạng để tải mô hình lần đầu.
const toolCatalog=[
  {id:'phuc-che',group:'Phục chế ảnh',name:'Phục chế ảnh cũ theo vùng',href:'restore.html',words:'anh cu phai mau xuoc bui o vang khoi phuc lam net cham den trang',short:'Chỉnh màu phai, xóa bụi xước, so trước sau và lưu nhiều phiên bản.',
    steps:['Bấm Mở ảnh hoặc Dùng ảnh mẫu.','Kéo các thanh ở mục Chỉnh. Kéo vạch giữa ảnh để so.','Vào mục Vùng để chỉnh riêng một chỗ.','Bấm Lưu phiên bản khi ưng, rồi Tải ảnh.'],note:'Ảnh gốc không đổi. Lưu dự án để giữ mọi phiên bản.',demo:'restore'},
  {id:'anh-giay',group:'Phục chế ảnh',name:'Xử lý ảnh chụp lại từ ảnh giấy',href:'restore.html#anh-giay',words:'chup lai anh giay album nan thang meo cat mep anh sang lech scan anh cu',short:'Nắn thẳng, cắt mép giấy và làm đều ánh sáng.',
    steps:['Mở ảnh chụp, vào mục Nâng cao.','Bấm Nắn và cắt mép giấy, kéo bốn góc đúng mép ảnh.','Chọn tỷ lệ nếu biết cỡ ảnh giấy, bấm Nắn ảnh.','Ảnh tối một bên thì chọn hướng lệch rồi bấm Làm đều ánh sáng.'],note:'Nắn trước khi khoanh vùng. Ảnh chụp ban đầu vẫn nằm trong dự án.',demo:'paper'},
  {id:'phan-sang',group:'Phục chế ảnh',name:'Giảm phản sáng, bóng lóa',href:'restore.html#nang-cao',words:'loa sang phan chieu den flash bong kinh khu loa glare',short:'Hạ lớp sáng mờ phủ lên ảnh do đèn hoặc kính.',
    steps:['Vào mục Nâng cao, chọn Cọ vẽ hoặc Bầu dục.','Khoanh vùng lóa, rộng hơn vệt sáng một chút.','Bấm Giảm phản sáng.','Chỗ cháy trắng hẳn thì dùng Vá theo mặt nạ.'],note:'Không lấy lại được chi tiết đã cháy trắng. Gợi ý vùng lóa có thể nhận nhầm áo trắng.',demo:'glare'},
  {id:'va-anh',group:'Phục chế ảnh',name:'Vá vùng ảnh hỏng bằng mặt nạ',href:'restore.html#nang-cao',words:'rach mat goc nep gap xoa vat thua inpaint mask lo thung phuc hoi vung hu hong',short:'Tô vùng rách, nếp gấp rồi lấp bằng kết cấu xung quanh.',
    steps:['Vào mục Nâng cao, chọn Cọ vẽ và chỉnh cỡ cọ.','Tô kín chỗ hỏng, hoặc nạp mặt nạ PNG có vùng trắng.','Bật Giữ nguyên khuôn mặt đã khoanh nếu vết hỏng sát mặt.','Bấm Vá theo mặt nạ. Hoàn tác nếu chưa ưng.'],note:'Hợp với tường, trời, vải. Không dựng lại được mắt, miệng hoặc chữ đã mất.',demo:'fill'},
  {id:'khu-nhieu',group:'Phục chế ảnh',name:'Khử nhiễu ảnh',href:'restore.html#nang-cao',words:'nhieu hat noise anh toi iso cao min',short:'Làm sạch hạt nhiễu, giữ mép và chi tiết.',
    steps:['Vào mục Nâng cao, phần Khử nhiễu.','Để mức 50, bấm Khử nhiễu. Trang tự đo độ nhiễu.','Da trông như nhựa thì hoàn tác, giảm mức hoặc tăng Giữ hạt ảnh.'],demo:'noise'},
  {id:'khu-mo',group:'Phục chế ảnh',name:'Khử mờ, rung tay',href:'restore.html#nang-cao',words:'mo nhoe rung tay lech net lam net deblur sac net',short:'Lấy lại độ nét khi ảnh lệch nét hoặc rung nhẹ.',
    steps:['Chọn kiểu mờ. Vệt kéo một hướng là rung tay.','Đặt độ mờ nhỏ trước, tăng dần.','Bấm Khử mờ. Thấy viền kép thì hoàn tác và giảm độ mờ.'],note:'Ảnh nhòe nặng không thể thành ảnh nét.',demo:'blur'},
  {id:'can-mau',group:'Phục chế ảnh',name:'Cân bằng màu, sửa ám màu',href:'restore.html#nang-cao',words:'can bang trang white balance am vang am xanh mau sai',short:'Đưa ảnh ám vàng, ám xanh về màu gần đúng.',
    steps:['Vào mục Nâng cao, phần Cân bằng màu.','Bấm Chấm điểm xám rồi chấm vào chỗ trắng hoặc xám thật.','Không có chỗ trắng thì thử Tự động.'],demo:'white'},
  {id:'nhan-vat',group:'Phục chế ảnh',name:'Giữ và so khuôn mặt',href:'restore.html#nhan-vat',words:'giu nguyen khuon mat nhan vat anh tham chieu nhan dang so sanh mat',short:'Khoanh mặt từng người, giữ điểm ảnh gốc và so với ảnh tham chiếu.',
    steps:['Vào mục Nhân vật, thêm người rồi khoanh khuôn mặt.','Bật Giữ mặt theo ảnh gốc.','Thêm ảnh tham chiếu và gán cho người đó để so.'],note:'Trang so điểm ảnh, không nhận dạng người.'},
  {id:'so-vung',group:'Phục chế ảnh',name:'So từng vùng trước và sau',href:'restore.html#nang-cao',words:'so sanh truoc sau khac biet kiem tra',short:'Xem trước, sau và phần đã đổi của từng vùng hoặc chín ô.',
    steps:['Vào mục Nâng cao, kéo xuống So từng vùng.','Bật Chia cả ảnh thành 9 ô để soát hết ảnh.','Bấm một thẻ để phóng to đúng chỗ đó.']},

  {id:'chan-dung',group:'Chân dung và ảnh thẻ',name:'Chỉnh sáng, màu da chân dung',href:'portrait.html#anh-sang',words:'chan dung mau da sang da anh sang khuon mat lech sang studio',short:'Bù sáng, nâng vùng tối, làm đều màu da mà không sửa nét mặt.',
    steps:['Mở ảnh, vào mục Ánh sáng.','Kéo Vùng tối khi mặt tối, Bù sáng trái phải khi sáng lệch.','Chỉnh Màu da ở mức nhỏ, bật Xem trước khi chỉnh để so.'],demo:'light'},
  {id:'thay-nen',group:'Chân dung và ảnh thẻ',name:'Tách nền, thay nền chân dung',href:'portrait.html#nen',words:'tach nen thay nen xoa phong nen xanh nen trang trong suot png background',short:'Đổi nền một màu, chuyển màu, ảnh khác hoặc trong suốt. Không cần mạng.',
    steps:['Vào mục Nền, chọn kiểu nền.','Mép chưa đúng thì chỉnh Mức nhận nền.','Bấm Cọ giữ lại hoặc Cọ bỏ đi rồi tô trên ảnh.','Tải ảnh. Nền trong suốt luôn xuất PNG.'],note:'Tách theo màu nên hợp nền trơn. Nền rối cần tô cọ, hoặc dùng Ảnh thẻ tách bằng AI.',demo:'matte'},
  {id:'anh-the-tay',group:'Chân dung và ảnh thẻ',name:'Căn mặt, cắt ảnh thẻ',href:'portrait.html',words:'anh the 2x3 3x4 4x6 3.5x4.5 ho chieu can mat kich thuoc 300dpi in',short:'Đặt mốc mắt, đỉnh đầu, cằm để xoay và cắt đúng khung.',
    steps:['Chọn kích thước, bấm Đặt mốc khuôn mặt.','Kéo bốn mốc vào đúng chỗ, bấm Khung ảnh.','Chỉnh Đầu cao và Cách mép trên theo yêu cầu nơi nhận.','Vào mục In để xếp trang 10 × 15, 13 × 18 hoặc A4.'],note:'Ảnh chỉ xoay, dời và phóng đều nên tỷ lệ mặt và người giữ nguyên.',demo:'align'},
  {id:'nhieu-anh',group:'Chân dung và ảnh thẻ',name:'Nhiều ảnh cùng một người',href:'portrait.html',words:'nhieu anh nhan vat dong bo hang loat zip cung mot nguoi',short:'Dùng chung cỡ, nền, ánh sáng cho mọi ảnh của một nhân vật.',
    steps:['Bấm + Thêm để đưa nhiều ảnh vào.','Đặt mốc mặt cho từng ảnh.','Chỉnh ánh sáng một ảnh, bấm Áp ánh sáng cho mọi ảnh.','So ở hàng So cùng khung rồi Tải ZIP.']},
  {id:'anh-the-ai',group:'Chân dung và ảnh thẻ',name:'Ảnh thẻ, đổi trang phục',href:'tao_anh_the.html',net:true,words:'anh the ao vest ao so mi doi ao tach nen ai lam dep in anh',short:'Tách nền bằng AI, thử áo, in nhiều khổ.',
    steps:['Mở ảnh, chờ tách nền.','Chọn nền, trang phục và cỡ ảnh.','Xếp trang rồi tải về.'],note:'Cần mạng để tải mô hình lần đầu.'},
  {id:'anh-the-lo',group:'Chân dung và ảnh thẻ',name:'Ảnh thẻ hàng loạt',href:'studio.html#lo',words:'anh the nhieu nguoi lop hoc danh sach a4',short:'Cắt ảnh và đặt tên cho nhiều người theo danh sách.',
    steps:['Chọn nhiều ảnh, dán danh sách tên.','Chỉnh khung từng ảnh nếu cần.','Tải ZIP hoặc PDF A4.']},

  {id:'ai-cuc-bo',group:'Kết nối AI',name:'Dùng AI chạy trên máy (ComfyUI)',href:'restore.html#ket-noi',words:'comfyui stable diffusion webui ai local cuc bo image to image inpainting mo hinh checkpoint sdxl',short:'Sửa cả ảnh hoặc sửa trong mặt nạ bằng mô hình có sẵn trên máy.',
    steps:['Mở ComfyUI của bạn.','Chạy mo-cung-comfyui.bat trong thư mục công cụ. Cần có Python 3.','Chọn ComfyUI, bấm Kiểm tra rồi chọn mô hình.','Đánh dấu vùng và bật gửi mặt nạ nếu chỉ sửa một chỗ.','Bấm Tạo trên máy này. Bấm Dừng để hủy.'],note:'Trang không tải mô hình. AI vẽ lại nên có thể đổi nét mặt, hãy so kỹ hoặc bật giữ mặt gốc.'},
  {id:'ai-dong-goi',group:'Kết nối AI',name:'Đóng gói yêu cầu cho ChatGPT, Gemini',href:'restore.html#ket-noi',words:'chatgpt gemini yeu cau prompt dong goi',short:'Tạo gói ảnh và yêu cầu để bạn tự gửi, rồi nhập kết quả về.',
    steps:['Chọn dịch vụ, kiểm tra yêu cầu.','Tải gói ZIP và tự gửi cho dịch vụ.','Nhập ảnh kết quả về thành phiên bản mới.'],note:'Ảnh chỉ rời máy khi bạn tự gửi.'},
  {id:'soan-yeu-cau',group:'Kết nối AI',name:'Soạn yêu cầu AI song ngữ',href:'photo.html',words:'prompt yeu cau tieng anh anh tham chieu ai photo',short:'Soạn yêu cầu Việt và Anh từ nhiều ảnh tham chiếu.',steps:['Thêm ảnh và chọn vai trò từng ảnh.','Chọn việc cần làm, sao chép yêu cầu.','Nhập ảnh kết quả để chỉnh tiếp.']},

  {id:'sang-tao',group:'Thiết kế',name:'Ảnh đại diện, chữ nghệ thuật, thơ',href:'avatar.html',words:'avatar anh dai dien tron chu cong tho len anh bia facebook youtube 4k 8k',short:'Khung tròn, chữ cong, thơ trên ảnh và ảnh bìa.',steps:['Chọn mẫu, thay ảnh.','Bấm chữ trên ảnh để sửa, kéo và xoay.','Tải PNG, chọn cỡ tới 8K nếu cần.'],note:'Phông thiếu dấu tiếng Việt được tự thay bằng phông đủ chữ.',demo:'font'},
  {id:'poster',group:'Thiết kế',name:'Thiết kế poster',href:'poster.html',words:'poster ap phich to roi mau lop chu',short:'Chọn mẫu, ghép ảnh và chỉnh từng lớp.',steps:['Chọn mẫu.','Bấm từng lớp để sửa chữ, ảnh.','Lưu dự án hoặc tải ảnh.']},
  {id:'theo-mau',group:'Thiết kế',name:'Tạo ảnh theo mẫu',href:'studio.html',words:'thong bao truong hoc thiep chuc mung phu luc anh a4 mau',short:'Thông báo, thiệp và phụ lục ảnh A4.',steps:['Chọn mẫu.','Điền chữ và chọn ảnh.','Tải ảnh hoặc in.']},
  {id:'tron-excel',group:'Thiết kế',name:'Thiết kế từ Excel',href:'merge.html',words:'giay khen thu moi the bien ten excel danh sach tron thu',short:'Ghép danh sách vào giấy khen, thư mời, thẻ.',steps:['Dán bảng từ Excel.','Chọn mẫu và nối cột.','Kiểm tra từng trang rồi tải.']},
  {id:'giao-duc',group:'Thiết kế',name:'Studio giáo dục',href:'school.html',words:'thoi khoa bieu so do lop nhan vo thiep hoc sinh truong',short:'Thời khóa biểu, sơ đồ lớp, nhãn vở.',steps:['Chọn loại tài liệu.','Dán dữ liệu.','Tải PDF hoặc ảnh.']},
  {id:'tem-qr',group:'Thiết kế',name:'Tem QR',href:'qr.html',words:'ma qr tem nhan in link',short:'Tạo nhiều mã QR và tự kiểm tra từng tem.',steps:['Dán danh sách.','Chọn mẫu tem.','Đợi kiểm tra rồi tải A4.']},

  {id:'tai-lieu',group:'Tài liệu và hàng loạt',name:'Xử lý ảnh tài liệu',href:'scan.html',words:'scan quet giay to nan thang can cuoc hai mat pdf',short:'Nắn thẳng giấy tờ, làm sáng nền, ghép A4.',steps:['Mở ảnh chụp giấy.','Kiểm tra bốn góc.','Chọn chế độ màu rồi tải PDF.'],demo:'scan'},
  {id:'chu-ky',group:'Tài liệu và hàng loạt',name:'Tách chữ ký, con dấu',href:'tach_chu_ky_con_dau.html',words:'chu ky con dau trong suot tach nen giay',short:'Bỏ nền giấy và xuất PNG đúng cỡ.',steps:['Mở ảnh chụp.','Khoanh vùng, chọn màu mực.','Tải PNG trong suốt.']},
  {id:'hang-loat',group:'Tài liệu và hàng loạt',name:'Xử lý ảnh hàng loạt',href:'batch.html',words:'nen anh giam dung luong doi kich thuoc logo dong dau hang loat',short:'Nén, đổi cỡ, thêm logo cho nhiều ảnh.',steps:['Chọn nhiều ảnh.','Đặt cỡ, dung lượng, logo.','Tải ZIP.']},
  {id:'chu-thich',group:'Tài liệu và hàng loạt',name:'Chụp và chú thích',href:'guide.html',words:'chup man hinh mui ten danh so che thong tin huong dan',short:'Đánh dấu từng bước, che thông tin.',steps:['Mở hoặc dán ảnh chụp màn hình.','Đặt mũi tên, số, vùng che.','Tải ảnh hoặc PDF A4.']},
  {id:'so-do',group:'Tài liệu và hàng loạt',name:'Vẽ sơ đồ trên ảnh',href:'plan.html',words:'so do mat bang ky hieu cong tuong kich thuoc a3',short:'Đặt ký hiệu và kích thước lên mặt bằng.',steps:['Mở ảnh mặt bằng.','Đặt ký hiệu, ghi kích thước.','Lưu dự án hoặc xuất.']},
  {id:'ngoai-troi',group:'Tài liệu và hàng loạt',name:'Chỉnh ảnh ngoài trời, ghép mặt',href:'chinh_anh_ngoai_troi.html',net:true,words:'troi xanh phong canh ghep hinh ghep mat xoa phong ngoai troi',short:'Chỉnh trời, xóa phông, ghép hình.',steps:['Mở ảnh.','Chọn nhóm chỉnh sửa.','Tải ảnh.'],note:'Một số bước cần mạng để tải mô hình lần đầu.'},
  {id:'anh-cu-ai',group:'Phục chế ảnh',name:'Phục hồi ảnh cũ bằng AI',href:'phuc_hoi_anh_cu.html',net:true,words:'anh cu ai khuon mat gfpgan trang phuc xua ao dai quan phuc va xuoc',short:'Vá xước, làm rõ mặt và thử trang phục xưa bằng mô hình AI.',steps:['Mở ảnh cũ.','Làm lần lượt nắn, màu, vá xước, khuôn mặt.','So với ảnh gốc rồi tải.'],note:'Mô hình lớn, cần mạng lần đầu. AI có thể đổi nét mặt.'}
];
const plainText=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
function searchTools(query){
  const words=plainText(query).split(/[^\p{L}\p{N}.]+/u).filter(Boolean);if(!words.length)return [];
  return toolCatalog.map(t=>{
    const name=plainText(t.name),keys=t.words,rest=plainText(t.short+' '+t.group+' '+t.steps.join(' '));let score=0;
    for(const w of words){const s=(' '+name).includes(' '+w)?9:(' '+keys).includes(' '+w)?6:name.includes(w)?4:rest.includes(' '+w)?2:0;if(!s)return null;score+=s;}
    const all=words.join(' ');if(name.includes(all))score+=12;else if(keys.includes(all))score+=8;
    return {t,score};
  }).filter(Boolean).sort((a,b)=>b.score-a.score).map(v=>v.t);
}
