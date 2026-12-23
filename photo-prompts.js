'use strict';
const scenarios=[
  {name:'Phục chế ảnh cũ',instruction:[
    'Phục chế bản ảnh lưu trữ. Loại bụi, vết xước, nếp gấp và ám màu do lão hóa. Chỉ vá vùng hỏng dựa trên chi tiết lân cận, giữ hạt phim và đường nét có thật. Không suy diễn khuôn mặt bị khuất.',
    'Restore the archival photograph. Remove dust, scratches, creases and age-related color casts. Repair damaged areas from adjacent evidence, retaining the original film grain and real contours. Do not invent obscured facial features.'],
    label:'Xử lý màu',options:[['Giữ màu nguyên bản','Retain the original palette'],['Đen trắng trung tính','Use neutral black and white'],['Tô màu nhẹ theo thời kỳ','Apply restrained, period-appropriate color']]},
  {name:'Ảnh gia đình',instruction:[
    'Phục hồi ảnh gia đình. Đối chiếu riêng từng người theo vị trí. Giữ nguyên số người, thứ tự, khoảng cách và cử chỉ. Sửa vùng phai màu, làm rõ nét mặt một cách tự nhiên. Không hoán đổi, trộn hoặc nhân đôi người.',
    'Restore the family photograph. Match each person separately by position. Keep the headcount, order, distances and gestures. Repair fading and gently recover facial details. Do not swap, blend or duplicate people.'],
    label:'Bối cảnh',options:[['Giữ không gian và kỷ vật gốc','Preserve the setting and family mementos'],['Làm dịu chi tiết nền gây rối','Soften distracting background details']]},
  {name:'Chân dung',instruction:['Tạo chân dung chân thực, giữ kết cấu da, tóc con và ánh phản chiếu tự nhiên trong mắt. Tách chủ thể nhẹ nhàng, không tạo quầng quanh tóc.','Create a realistic portrait with natural skin texture, fine hair and eye reflections. Separate the subject gently without halos around hair.'],
    label:'Bố cục',options:[['Cận mặt và vai','Head and shoulders'],['Bán thân','Waist-up portrait'],['Toàn thân','Full-length portrait']]},
  {name:'Ảnh thẻ',ratio:'3:4',instruction:['Dựng ảnh thẻ chính diện, máy ngang tầm mắt. Căn giữa đầu và vai, chừa khoảng trên tóc. Không làm thon mặt, làm trắng da hoặc chỉnh khác đặc điểm nhân thân.','Make a front-facing ID-style portrait at eye level. Center the head and shoulders and leave space above the hair. Do not reshape the face, lighten skin or alter identifying features.'],
    label:'Phông nền',options:[['Nền trắng đều','Even white background'],['Nền xanh nhạt','Light blue background'],['Nền xám sáng','Light gray background']]},
  {name:'Ảnh kỷ yếu',ratio:'16:9',instruction:['Tạo ảnh kỷ yếu lớp học. Giữ đủ thành viên, đúng vị trí, đồng phục và phù hiệu. Lấy nét đồng đều cả hàng trước và hàng sau. Không che mặt, thêm người hoặc lặp khuôn mặt.','Create a class yearbook photo. Retain every member, their positions, uniforms and badges. Keep front and back rows equally sharp. Do not obscure faces, add people or repeat faces.'],
    label:'Địa điểm',options:[['Sân trường','School courtyard'],['Thư viện','School library'],['Lớp học','Classroom']]},
  {name:'Thay trang phục',instruction:['Chỉ thay vùng trang phục. Khớp cổ áo, đường vai, nếp vải và bóng đổ với ảnh gốc. Bảo toàn tay, tóc, phụ kiện cá nhân và bối cảnh.','Replace only the clothing. Match the collar, shoulder seams, fabric folds and shadows to the source. Preserve hands, hair, personal accessories and surroundings.'],
    label:'Trang phục',options:[['Sơ mi trắng','White dress shirt'],['Áo dài truyền thống','Traditional Vietnamese áo dài'],['Vest xanh đậm','Navy business suit'],['Theo ảnh trang phục đính kèm','Match the clothing reference']]},
  {name:'Thay phông nền',instruction:['Chỉ thay hậu cảnh. Giữ tóc tơ và đường viền chủ thể sạch, đồng bộ hướng sáng, phối cảnh, nhiệt độ màu và bóng tiếp xúc. Không đổi người hoặc quần áo.','Replace only the background. Retain flyaway hair and clean subject edges. Match light direction, perspective, color temperature and contact shadows. Keep people and clothing unchanged.'],
    label:'Bối cảnh mới',options:[['Phòng chụp tối giản','Minimal photography studio'],['Khuôn viên trường học','School grounds'],['Văn phòng hiện đại','Modern office'],['Theo ảnh nền đính kèm','Match the background reference']]},
  {name:'Mô phỏng độ tuổi',age:true,instruction:['Mô phỏng diện mạo ở khoảng {age} tuổi như một minh họa giả định. Chỉ điều chỉnh các dấu hiệu tuổi ở da và tóc một cách vừa phải. Không coi kết quả là dự đoán chính xác.','Illustrate a hypothetical appearance at approximately age {age}. Adjust only age-related skin and hair cues conservatively. Treat the result as an illustration, not a factual prediction.']},
  {name:'Sự kiện trường học',ratio:'16:9',event:true,instruction:['Phối cảnh trang trí sự kiện trường học trên ảnh địa điểm. Giữ kiến trúc, tỷ lệ sân khấu, lối đi và lối thoát thông thoáng. Bố trí hoa, phông, ánh sáng, chừa khoảng trống đặt tiêu đề sau, không tự bịa chữ trên biển.','Visualize school event decorations in the venue photo. Respect the architecture and stage proportions. Keep aisles and exits clear. Arrange flowers, a backdrop and lighting. Leave a blank title area and do not invent signage.'],
    label:'Sự kiện',options:[['Lễ khai giảng','Opening of the school year'],['Lễ tổng kết','End-of-year ceremony'],['Tri ân thầy cô 20/11','Vietnamese Teachers’ Day on November 20'],['Ngày hội đọc sách','School reading festival']]}
];
const lookups={
  style:[['Chân thực tự nhiên','Natural photorealism'],['Phim cổ điển','Classic analog film'],['Chân dung studio','Studio photography'],['Phóng sự đời thường','Documentary photography'],['Trang nhã, tối giản','Understated minimalism']],
  light:[['Theo hướng sáng gốc','Match the source light direction'],['Ánh sáng mềm khuếch tán','Soft diffused light'],['Ánh sáng cửa sổ','Natural window light'],['Chiều vàng ấm','Warm late afternoon light']],
  role:[['Ảnh gốc','Source photo'],['Nhận dạng khuôn mặt','Facial identity'],['Vóc dáng và tư thế','Body proportions and pose'],['Trang phục','Clothing only'],['Phông nền','Background only'],['Màu sắc và ánh sáng','Color and lighting only'],['Địa điểm tổ chức','Venue and architecture']]
};
const preserved={face:['hình học khuôn mặt, mắt, mũi, môi và hàm','facial geometry, eyes, nose, lips and jawline'],body:['vóc dáng và tỷ lệ cơ thể','body shape and proportions'],expression:['biểu cảm và hướng nhìn','expression and gaze'],marks:['nốt ruồi, sẹo, đường chân tóc và dấu hiệu nhận dạng','moles, scars, hairline and distinguishing features']};

function composePhotoPrompt(lang,mode,refs){
  const lt=(vi,en)=>lang?en:vi;
  const scene=scenarios[mode];
  const lines=[scene.instruction[lang].replace('{age}',clamp(num('age'),1,100))];
  if(scene.options)lines.push(scene.options[num('detail')][lang]+'.');
  const locks=Object.keys(preserved).filter(k=>$(k).checked).map(k=>preserved[k][lang]);
  if(locks.length)lines.push(lt('Giữ nguyên ','Preserve ')+locks.join(', ')+'.');
  if(refs.length){
    lines.push(lt('Dùng ảnh tham chiếu đúng vai trò, theo thứ tự đính kèm.','Use references only for the roles below, in attachment order.'));
    refs.forEach((r,i)=>lines.push((i+1)+'. '+lookups.role[r.role][lang]+'.'));
  }
  const ratio=$('ratio').selectedIndex?val('ratio'):lt('theo ảnh gốc','as in the source');
  lines.push(lt('Phong cách: ','Style: ')+lookups.style[num('style')][lang]+'. '+lookups.light[num('light')][lang]+'. '+lt('Tỷ lệ: ','Aspect ratio: ')+ratio+'.');
  const note=val(lang?'extraEn':'extraVi').trim();
  if(note)lines.push(note);
  lines.push(lt('Xuất ảnh độ phân giải cao. Tránh da nhựa, viền giả, biến dạng giải phẫu, logo hoặc chữ ký tự thêm.','Output a high-resolution image. Avoid plastic skin, false edges, anatomical distortions, added logos or signatures.'));
  return lines.join('\n\n');
}
