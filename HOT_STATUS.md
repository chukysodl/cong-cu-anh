# IMG-17, IMG-18, IMG-19, IMG-20 · 24/12/2026

Nhánh `feat/hot-img17-pro-restore-portrait` kế thừa `feat/hot-img13-photo-creative-studio` tại `d9ab4f1`. Không merge main, không xuất bản. Các trang và bộ thử IMG-01 đến IMG-16 giữ nguyên chức năng. Bốn công cụ độc lập (`tao_anh_the.html`, `chinh_anh_ngoai_troi.html`, `phuc_hoi_anh_cu.html`, `tach_chu_ky_con_dau.html`) không sửa.

## Dùng thử

`python -X utf8 dong-goi.py <thư mục đích>` tạo `cong-cu-anh-ngoai-tuyen.zip`. Giải nén toàn bộ, mở `index.html`, gõ việc cần làm vào ô tìm kiếm.

### IMG-17 · Phục chế nâng cao (`restore.html#nang-cao`, `restore-advanced.js`, `restore-plus.js`)

- Mỗi thao tác tạo một phiên bản mới, hoàn tác được. Ảnh gốc không đổi. Có thể giữ khuôn mặt đã khoanh theo bản đang xem.
- Khử nhiễu tự đo mức nhiễu. Khử mờ có kiểu lệch nét và rung tay. Cân trắng tự động hoặc chấm điểm xám.
- Ảnh chụp lại: nắn bốn góc, chọn tỷ lệ, làm đều ánh sáng. Ảnh chụp ban đầu nằm trong dự án, nguyên từng byte.
- Giảm lóa, vá theo mặt nạ bằng cọ, bầu dục, vẽ tự do hoặc nạp mặt nạ PNG. So trước, sau, khác biệt theo từng vùng hoặc chín ô.
- `viet-font.js` thay phông thiếu dấu (Georgia, Segoe Print, Arial 800–900…) bằng phông đủ chữ có sẵn trên máy khi vẽ. Không tải phông.

### IMG-18 · AI chạy trên máy (`comfy-flow.js`, `ai-adapters.js`, `mo-cung-comfyui.py`)

- ComfyUI: đọc danh sách checkpoint, bộ nhớ, hàng đợi. Có sẵn quy trình sửa cả ảnh và sửa trong mặt nạ, vẫn nạp được workflow riêng. Trang ghép lại nên ngoài mặt nạ giữ nguyên điểm ảnh đã gửi.
- Tiến trình từng bước qua WebSocket, vị trí hàng đợi, lỗi thật từ máy chủ. Nút Dừng chỉ hủy đúng việc của trang, không gửi lệnh ngắt chung.
- ComfyUI chặn trang mở từ tệp. `mo-cung-comfyui.bat` mở trang tại 127.0.0.1:8770 và chuyển tiếp một số đường dẫn cần thiết. Chỉ nghe trên máy này, từ chối trang lạ. Cần Python 3.
- Không tải mô hình, không có khóa API trong mã.

**Đã thử với ComfyUI 0.49.0 thật** (RTX 3060 12 GB, `DreamShaperXL_Turbo_v2_1`), không phải máy chủ giả, bằng `test-comfy-real.cjs` trên Chrome và Edge: danh sách mô hình, tiến trình 8 bước, sửa cả ảnh, sửa trong mặt nạ (ngoài vùng đổi 0/255), báo lỗi 400 và hủy khi đang chạy đều đạt. Hủy khi đang xếp sau một việc khác cũng đạt trên Chrome, việc kia không bị ngắt. Mỗi ảnh khoảng 10 giây khi mô hình đã nạp, lần nạp đầu gần 3 phút. Chưa thử SDXL gốc, SD 1.5 và workflow tự nạp chạy ra ảnh. Sửa cả ảnh ở mức 40 có làm đổi nét mặt (thêm má hồng), nên cần so lại khuôn mặt.

### IMG-19 · Studio chân dung (`portrait.html`, `portrait-engine.js`)

- Bốn mốc mắt, đỉnh đầu, cằm. Vị trí chỉ gồm xoay, dời và một hệ số phóng chung nên không bóp mặt, không kéo người. Không có bước sửa nét mặt.
- Ánh sáng, bù sáng trái phải, màu da chỉ tác động vùng có màu da. Tách nền ngoại tuyến theo màu, cọ giữ và bỏ, nền màu, chuyển màu, ảnh hoặc trong suốt.
- Cỡ 2×3, 3×4, 3,5×4,5, 4×6, 5×5, 10×15 cm ở 300 dpi. PDF in 10×15, 13×18, A4. Nhiều ảnh một nhân vật, ZIP, lưu và mở dự án.

### IMG-20 · Hoàn thiện (`catalog.js`, `help.html`, `handoff.js`, `dong-goi.py`)

- Tìm 31 chức năng, có dấu hoặc không dấu. Mỗi chức năng có các bước. 12 ví dụ trước sau tính trực tiếp bằng bộ xử lý thật từ ảnh vẽ mẫu.
- **Mở dự án** ở trang chủ tự nhận năm loại tệp. **Nhớ dự án trên trình duyệt này** tắt sẵn, lưu trong IndexedDB, xóa được.

## Kiểm thử

```sh
python -X utf8 dong-goi.py ../work
node test-pro.cjs chrome ../work
node test-pro.cjs msedge ../work
python -X utf8 verify-pro.py ../work/pro-chrome ../work/pro-msedge
node test-comfy-real.cjs chrome ../work http://127.0.0.1:8188
```

- `test-pro.cjs` đạt trên Chrome 159.0.8154.113 và Edge 159.0.4402.78, chạy cả trên bản ZIP đã giải nén (phần trang chủ và mở trang, Chrome). Không yêu cầu mạng ra ngoài. 15 trang không tràn ngang từ 320 đến 1390 px, 14 phông ở bốn độ đậm đủ dấu.
- Sai lệch so với đáp án trên ảnh tổng hợp, trước → sau: nhiễu 14,2 → 5,4, mờ 10,7 → 8,3, lóa không cháy 20,3 → 4,3, vết rách 27,5 → 0,5.
- Lóa giả lập trên bốn ảnh chụp mẫu của scikit-image, 12 trường hợp: trung bình 4,3 → 2,7, một trường hợp xấu đi nhẹ. Cân trắng tự động đúng với hai ảnh, sai với ảnh nhiều tông ấm, nên mặc định chỉ áp 60%.
- Năm bộ thử IMG-01 đến IMG-16 và năm bước đối chiếu tệp chạy lại, đều đạt trên hai trình duyệt.
- Giới hạn: khử mờ chỉ cải thiện vừa phải. Tách nền theo màu cần tô cọ khi nền rối. Khuôn mặt do người dùng khoanh hoặc đặt mốc, trang chưa tự dò.
- Chưa thử: ảnh cũ thật, điện thoại thật, Safari, Firefox, máy in thật. WebUI và máy chủ `/v1/images/edits` chỉ thử với máy chủ giả.

# IMG-13, IMG-14, IMG-15, IMG-16 · 24/12/2026

Nhánh `feat/hot-img13-photo-creative-studio` kế thừa `feat/hot-img10-school-scan-qr` tại `1b74ecc`. Không merge main, không xuất bản. IMG-01 đến IMG-12 giữ nguyên trang và mã xử lý. Tệp cũ được sửa chỉ gồm `index.html` (thêm nhóm liên kết), `studio.css` (thêm nhóm thẻ `.ateliers`) và báo cáo này.

## Dùng thử

Tải ZIP nhánh, giải nén toàn bộ, mở `index.html` trong Chrome hoặc Edge, chọn nhóm **AI Photo Creative Studio**. Không cần cài đặt. Ảnh chỉ nằm trong trang đang mở. Bấm **Lưu dự án** trước khi đóng. Tệp dự án JSON chứa cả ảnh, chỉ chia sẻ khi muốn gửi ảnh.

### IMG-13 · Studio phục chế ảnh (`restore.html`)

- Ảnh gốc giữ nguyên byte, tải lại được ở **Tải lại nguyên bản**. Mỗi phiên bản chỉ lưu ảnh nền và tham số, bản xuất luôn có tên mới. Có hoàn tác, làm lại, đổi tên, so với phiên bản bất kỳ.
- Vạch kéo trước/sau, phóng to bằng lăn chuột, chụm hai ngón hoặc nút, nút riêng cho từng khuôn mặt đã khoanh.
- Xóa bụi xước, giảm hạt, sửa phai màu, làm nét, ấm lạnh, độ đậm màu, sáng, tương phản, đen trắng, nâu cổ. Ba mức Nhẹ, Vừa, Mạnh.
- Bốn loại vùng: chỉnh riêng, vá vết hỏng nhỏ, giữ theo ảnh gốc, đánh dấu cho AI. Khoanh chữ nhật, bầu dục hoặc vẽ tự do, có độ mềm viền.
- Đây là phép lọc ảnh, không sinh chi tiết. Xước nhạt trên nền sáng có thể còn. Chỗ vết cắt ngang đường viền vật thể sẽ hơi mềm sau khi vá. Bản làm việc giới hạn cạnh dài 4096 px. Vết hỏng lớn vẫn dùng `phuc_hoi_anh_cu.html`.

### IMG-14 · Nhân vật (`restore.html#nhan-vat`)

- Mỗi người có khung mặt, nhiều ảnh tham chiếu, ghi chú và lựa chọn bảo toàn khuôn mặt, vóc dáng, mái tóc, tư thế, biểu cảm. Các lựa chọn đi vào yêu cầu AI theo từng người. Tên gợi nhớ không đưa vào yêu cầu.
- **Giữ mặt theo ảnh gốc** ghép lại điểm ảnh gốc trong khung mặt. Với ảnh AI có thể khớp màu. Chỉ khớp khi kết quả giữ nguyên bố cục, trang cảnh báo khi khác tỷ lệ.
- Hàng so sánh gồm ảnh gốc, bản đang chỉnh, bản đồ khác biệt và ảnh tham chiếu. Chỉ số đo điểm ảnh, không nhận dạng người, không bảo đảm giữ nhận dạng. Khung mặt do người dùng khoanh, chưa tự dò.

### IMG-15 · Studio sáng tạo (`avatar.html`)

- 12 mẫu, 7 khung: ảnh đại diện tròn, vuông, 4:5, 9:16, bìa Facebook, bìa YouTube, 16:9. Khung an toàn chỉ để tham khảo, cần xem lại trên nền tảng vì kích thước có thể thay đổi.
- Chữ thẳng, cong vòm, vòng tròn trên và dưới, lượn sóng, theo nét vẽ tay. Chuyển ba màu, bóng, hai lớp viền, hào quang, khối nổi, chín kiểu có sẵn. Kéo chữ, đổi cỡ, xoay ngay trên ảnh.
- Trang tự kiểm phông thiếu dấu tiếng Việt và báo. Có thể nạp phông TTF, OTF, WOFF. Phông nạp không lưu trong dự án.
- PNG trong suốt ngoài vòng tròn, bỏ nền hoặc chỉ giữ chữ. JPG nền trắng. Cỡ chuẩn, 2K, 4K, 8K tính theo cạnh dài. Trang thử cấp phát bộ nhớ trước, báo lỗi nếu máy không đủ. Chữ và hình vẽ dựng lại sắc nét, ảnh chụp không tăng chi tiết thật.

### IMG-16 · Kết nối AI (`restore.html#ket-noi`, `ai-adapters.js`)

- Danh sách `aiAdapters`, mỗi dịch vụ một đối tượng độc lập. `kind:'export'` có `format()` và `steps`. `kind:'local'` có `probe()` và `generate(req,ctx,signal)` trả Blob ảnh thật. Thêm dịch vụ bằng cách thêm một đối tượng.
- ChatGPT, Gemini, công cụ khác: chỉ đóng gói ZIP gồm yêu cầu Việt và Anh, ảnh đánh số, mặt nạ, JSON mô tả. Người dùng tự gửi, sau đó nhập kết quả thành phiên bản mới để chỉnh tiếp. Ảnh trong gói được mã hóa lại nên không còn EXIF hoặc vị trí chụp.
- Cục bộ: Stable Diffusion WebUI, ComfyUI (workflow API có ô `%prompt%`, `%image%`…), máy chủ kiểu `/v1/images/edits`. Mã chặn địa chỉ khác localhost và 127.0.0.1, CSP của trang cũng chỉ cho hai địa chỉ đó. Cần bật CORS trên máy chủ. Trình duyệt có thể hỏi quyền truy cập mạng cục bộ.
- Kết quả đi qua `photoAdapter()` của IMG-07 để kiểm tra Blob giải mã được. Lỗi thì báo, không thay bằng ảnh giả. Không có khóa trong mã. Mã truy cập máy chủ cục bộ chỉ nằm trong ô nhập, không ghi vào dự án hoặc localStorage. Thư viện yêu cầu chỉ lưu chữ.

## Kiểm thử

```sh
python -X utf8 verify-atelier.py fixtures ../work
node test-atelier.cjs chrome ../work
node test-atelier.cjs msedge ../work
python -X utf8 verify-atelier.py ../work/atelier-chrome ../work/atelier-msedge
```

- Đạt trên Chrome 159.0.8154.113 và Edge 159.0.4402.78. Không lỗi JavaScript, không yêu cầu mạng ra ngoài máy. Chiều rộng 1390, 1024, 768, 390, 320 px không tràn ngang.
- Đo tệp xuất: tham số 0 trùng ảnh gốc (sai tối đa 1/255), ảnh gốc tải lại và lấy từ dự án trùng từng byte, vùng giữ mặt trùng ảnh gốc, chỉnh vùng không lan ra ngoài. Sai lệch vết xước thử giảm 71,9 → 9,5 và đốm 89,8 → 5,9 trên ảnh tổng hợp.
- PNG 4K 3840 × 3840, 8K 7680 × 7680 và 7680 × 4320 mở được, trong suốt đúng hình tròn. ZIP đúng CRC, thứ tự ảnh và mặt nạ.
- Đã chạy lại bốn bộ thử IMG-01 đến IMG-12 trên cả hai trình duyệt và các bước đối chiếu tệp xuất, đều đạt.
- Lỗi đã sửa trong lúc thử: xem trước lệch bản xuất do sai số cộng dồn 32 bit, vá lấn phần lành, phông Georgia và Segoe Print ghép sai dấu tiếng Việt, mẫu chữ chồng nhau.
- Chưa thử: ảnh cũ thật, điện thoại thật, Safari, máy ít RAM khi xuất 8K. Các adapter cục bộ mới chạy với máy chủ giả mô phỏng giao thức, chưa chạy với WebUI, ComfyUI hoặc mô hình thật. Chưa gửi gói tới ChatGPT, Gemini.
- Ghi nhận ở phần cũ, chưa sửa vì cần giữ nguyên: mẫu dùng phông Georgia (thiệp trong `studio.html`, một số poster) có thể hiện dấu “ầ” rời trên máy có bản Georgia thiếu chữ Việt.

# IMG-10, IMG-11, IMG-12 · 23/12/2026

Nhánh `feat/hot-img10-school-scan-qr` kế thừa `feat/hot-img07-photo-plan-merge` tại `bcb03a170a67e81e96caf6a99e596d7317f36960`. Đã đọc trạng thái cũ và đối chiếu cây mã nguồn `bdb130b04ad663c79ac11e74ba0da40d5b650473`. Thư mục cục bộ có lịch sử riêng do khởi tạo từ ZIP. Khi tiếp tục hãy lấy mốc từ nhánh GitHub. Không merge main, không xuất bản.

## Dùng thử ngoại tuyến

Tải ZIP nhánh, giải nén toàn bộ kể cả thư mục `vendor`, mở `index.html` trong Chrome hoặc Edge và chọn **Lớp học và văn phòng**. Cả ba trang mới mở trực tiếp từ ổ đĩa, chặn kết nối qua CSP, không gọi API, không lưu dữ liệu đầu vào vào bộ nhớ lâu dài của trang. Tải tệp kết quả trước khi đóng hoặc tải lại trang.

- Giữ các đường dẫn và mã xử lý của IMG-01 đến IMG-09 cùng bốn công cụ ban đầu. Chỉ thêm nhóm liên kết vào trang chủ và mở rộng bộ chọn giao diện thẻ trong `studio.css`. Tái dùng `art.js`, `files.js`, `creative.js`, `sheets.js` cho canvas, xếp trang, đọc XLSX/CSV, tải tệp, ghi 300 dpi, xuất PDF và ZIP. Các giới hạn đọc bảng của IMG-09 vẫn áp dụng.
- Chỉ dùng dữ liệu giả lập khi thử. Không gửi ảnh, danh sách hay nội dung QR ra ngoài. Tệp tải xuống có thể chứa dữ liệu cá nhân hoặc thông tin kết nối, cần kiểm tra trước khi chia sẻ.

### IMG-10 · Studio thiết kế giáo dục

Mở `school.html`. Chọn nhóm, sau đó chọn hình thu nhỏ. Nút **Dữ liệu mẫu** nạp lại lịch và danh sách mẫu. Có 18 bố cục được vẽ theo kích thước in.

| Nhóm | Bố cục |
| --- | --- |
| Thời khóa biểu | Tuần sắc màu, Nhật ký tuần, Từng ngày |
| Sơ đồ lớp | Bàn thẳng, Cụm học tập, Chữ U |
| Nhãn và tên | Nhãn vở, Nhãn sách, Bảng tên bàn, Thẻ đeo |
| Trực nhật | Lịch trực, Phân công nhóm |
| Thi đua | Sổ điểm, Đường đua |
| Phiếu khen | Vinh danh, Ngôi sao |
| Sinh nhật | Bánh kem, Bóng bay |

- Dùng **CSV lịch học** hoặc **CSV học sinh** để lấy mẫu. Nhập XLSX hoặc CSV UTF-8, chọn trang tính nếu có nhiều trang. Lịch nhận các dạng mỗi thứ một cột, mỗi tiết một cột hoặc mỗi dòng gồm Thứ, Buổi, Tiết, Môn học. Nên ghi rõ Sáng, Chiều. Nếu thiếu buổi, ứng dụng mặc định sáng và có thể suy ra chiều khi quay lại tiết 1. Xem lại các ô trùng hoặc bỏ qua. Khi trùng, giữ môn đầu tiên. Chạm ô lịch để sửa, đổi màu ở danh sách môn.
- Bảng học sinh dùng Họ và tên, có thể kèm Điểm, Ngày sinh và Nhận xét. Có thể nhập trực tiếp theo từng dòng dạng `Họ tên | Điểm | Ngày sinh | Nhận xét`. Xếp dãy, hàng, chỗ mỗi bàn, đảo ngẫu nhiên hoặc xếp theo tên. Chạm hai ghế để đổi chỗ, dùng dấu gạch ngang cho chỗ trống. Nếu vượt sức chứa, chuyển sang trang tiếp. Xếp chỗ thay đổi thứ tự danh sách trong phiên.
- Lịch trực chia năm ngày từ thứ Hai tới thứ Sáu, luân phiên theo tuần. Thi đua sắp điểm giảm dần. Mẫu nhãn, phiếu khen và thiệp có thể chọn riêng một người hoặc toàn lớp. Xuất PDF tất cả các trang, PNG/JPG trang hiện tại. A4 2480 × 3508 px hoặc 3508 × 2480 px, 300 dpi. Kiểm tra tên và môn dài khi khung chữ thu nhỏ.

### IMG-11 · Xử lý ảnh tài liệu

Mở `scan.html`, thử mẫu, chụp qua bộ chọn camera của thiết bị hoặc chọn/thả nhiều ảnh. Nút chụp có thể mở trình chọn tệp trên máy tính hoặc nếu trình duyệt không hỗ trợ camera. Không dùng dịch vụ bên ngoài.

- Ứng dụng ước lượng vùng giấy theo độ tương phản với viền, tìm tứ giác và lấy giao của các cạnh. Nền đồng màu với giấy, bóng mạnh, nhiều tờ trong một ảnh, mép cong hoặc góc khuất có thể làm sai kết quả. Kéo chấm xanh trên ảnh gốc để chỉnh, dùng **Lấy cả ảnh** nếu cần. Xoay bản nắn 90° khi giấy ngược hướng. Ảnh đầu ra được lấy mẫu bằng phép biến đổi phối cảnh.
- So sánh trước và sau, chọn màu, xám hoặc đen trắng, giảm bóng và chỉnh ngưỡng. Ước lượng độ sáng nền theo từng vùng. Không đảm bảo phục hồi vùng tối đã mất dữ liệu. Giữ mức trắng nền thấp nếu cần bảo toàn chữ mờ, màu dấu hoặc chi tiết ảnh. Tùy chọn áp dụng màu cho tất cả giữ bốn góc riêng của từng ảnh.
- Sắp mặt trước rồi mặt sau và chọn **Hai mặt chung trang**. Mỗi cặp nằm trên một tờ A4, mặt lẻ cuối có trang riêng. Vừa trang giữ tỷ lệ ước tính. Chọn thẻ 85,6 × 54 mm hoặc nhập chiều rộng và cao thực để ấn định tỷ lệ chính xác. Vùng tối đa 200 × 287 mm khi in một mặt, 200 × 140 mm mỗi mặt khi ghép cặp. Chọn in 100%, không tự co giãn theo máy in.
- Tải PDF nhiều trang hoặc PNG/JPG trang A4 hiện tại. PDF chứa ảnh phẳng, không có OCR. Cạnh dài ảnh nhập được giới hạn ở 3600 px. Số điểm ảnh in không làm tăng chi tiết thực của ảnh nguồn. Chia lô nếu máy có ít RAM.

### IMG-12 · Thiết kế tem QR

Mở `qr.html`. Chọn loại mã, điền thông tin hoặc nhập XLSX/CSV UTF-8. Có nút thử 12 tem và tải CSV mẫu. Mỗi dòng bảng là một tem, dùng Mã, Loại, Tiêu đề, Nội dung, Chú thích. Nếu thiếu nội dung văn bản, có thể dùng Mã. Giữ số điện thoại và mã trong ô định dạng văn bản để tránh mất số 0 ở đầu.

- Các loại gồm văn bản, URL HTTP(S), WiFi, danh thiếp vCard 3.0, số điện thoại, email. Với WiFi, dùng SSID, Mật khẩu, Bảo mật, Mạng ẩn. Với danh thiếp, dùng Họ tên, Điện thoại, Email, Đơn vị, Chức vụ. Nội dung WiFi có thể được đọc bởi bất kỳ ai có mã, kể cả khi ô nhập hiện dấu che.
- Chọn tem tài sản 62 × 40 mm, thiết bị 90 × 54 mm, hồ sơ 48 × 64 mm hoặc mã vuông 44 × 44 mm. Chèn logo chung, chỉnh cỡ và màu nhấn. Tải PNG hoặc SVG của tem hiện tại, ZIP từng PNG hoặc PDF xếp nhiều tem A4. Chế độ vuông chỉ in mã.
- Bộ tạo và bộ đọc tách biệt, chạy cục bộ. Xem [nguồn và giấy phép](vendor/README.md). Mỗi tem được dựng từ SVG, đọc lại bằng jsQR từ điểm ảnh và đối chiếu với chuỗi cần mã hóa. Nếu không khớp, ứng dụng báo dòng lỗi và khóa xuất cả lô. Khi tạo PDF, kiểm lại từng vùng QR sau khi mã hóa JPEG với cùng thiết lập in. Nếu mật độ quá cao, rút ngắn nội dung, giảm logo hoặc đổi khổ. Việc đọc lại không xác minh đích URL, quyền truy cập WiFi hoặc chất lượng máy in thực tế.

## Kiểm thử

Dùng Node với Playwright, Chrome và Edge, Python với openpyxl, Pillow, PyMuPDF, NumPy và OpenCV. Nếu Playwright nằm ngoài node_modules, đặt PW trỏ tới gói đó. Các thư viện kiểm thử không cần cài khi chỉ dùng trang web.

```sh
python -X utf8 verify-print.py fixtures ../work
node test-print.cjs chrome ../work
node test-print.cjs msedge ../work
python -X utf8 verify-print.py ../work/print-chrome ../work/print-msedge
git diff --check
git diff --cached --check
```

- Đạt ngoại tuyến trên Chrome 159.0.8154.113 và Edge 159.0.4402.78. Bộ thử mở trang chủ và ba trang mới, không ghi nhận yêu cầu HTTP(S) hoặc lỗi JavaScript. Kiểm tra 1390 × 940, các chiều rộng 1024, 768, 390 và 320 px, có mô phỏng thao tác cảm ứng.
- IMG-10 đã đọc lịch CSV và ba kiểu lịch trong XLSX, trang danh sách 31 học sinh, đổi màu, sửa tiết, đổi ghế, chọn người nhận, xuất đủ 18 PNG, JPG và PDF 4 trang nhãn. Đo kích thước và DPI tệp ảnh.
- IMG-11 dùng ảnh có bốn góc biết trước, đường kẻ, dấu màu và độ sáng thay đổi. Sai số mỗi góc dưới 5 px trên ảnh thử 1100 × 820. Đã kiểm tra vị trí đường kẻ sau nắn, mức giảm bóng, màu, xám, đen trắng, xoay, chỉnh tay, giới hạn mm và ghép 3 mặt lên PDF 2 trang.
- IMG-12 đã thử sáu loại nội dung, ký tự tiếng Việt và ký tự đặc biệt, logo, SVG, sửa dòng lỗi. Trên từng trình duyệt, OpenCV đối chiếu đủ 25 mã có logo trong ZIP và 25 mã trong PDF hai trang, cùng 100 mã khác trên PDF sáu trang. Kiểm tra CRC, tên tệp và độ phân giải.
- Đã chạy các lệnh kiểm thử IMG-01 đến IMG-09 ở mục kế tiếp trên hai trình duyệt. Trong một lượt song song, Edge cho hai JPG khác byte sau khi mở lại dự án poster IMG-04. Hai lượt chạy riêng sau đó đều đạt, chưa xác định nguyên nhân của lần sai khác. Không sửa mã poster. Các kiểm tra độc lập tệp xuất cũ đều đạt.
- Chưa thử camera, điện thoại, máy in và máy quét QR vật lý, chưa dùng tài liệu cá nhân. Nên kiểm tra thêm giấy có bóng gắt trên nền sáng, thiết bị ít RAM và độ đọc được của tem sau khi in thực tế. Trước lần sửa tiếp theo, đối chiếu HEAD và đọc báo cáo này.

# IMG-07, IMG-08, IMG-09 · 23/12/2026

Nhánh `feat/hot-img07-photo-plan-merge` kế thừa `feat/hot-img04-creative` tại `9df40bcf6d394461f33594da9dd825ce34c1658a`. Đã đọc trạng thái cũ và kiểm tra cây gốc `935927ff38904834659fd051f500338f9a07e181`. Bản làm việc cục bộ khởi tạo từ ZIP nên có lịch sử riêng. Dùng nhánh trên GitHub làm mốc cho lần tiếp theo. Không merge main, không xuất bản.

## Mở bản thử và kiểm kê

Tải ZIP của nhánh, giải nén đủ tệp, mở `index.html` trên Chrome hoặc Edge và chọn một trong ba thẻ ở **Ảnh, sơ đồ và dữ liệu**. Không cần cài thư viện, mở máy chủ hay kết nối Internet. Ba trang mới chặn kết nối mạng bằng CSP và chỉ đọc tệp bạn chọn. Tệp tải về, nội dung yêu thích và dữ liệu trong dự án có thể chứa thông tin cá nhân.

- Giữ IMG-01 tạo ảnh theo mẫu, IMG-02 soạn yêu cầu cơ bản và IMG-03 ảnh thẻ hàng loạt. Thêm đường dẫn sang trình soạn nâng cao từ IMG-02.
- Giữ IMG-04 với 22 mẫu poster, IMG-05 xử lý ảnh hàng loạt và IMG-06 chụp, chú thích. Tái sử dụng các hàm đọc ảnh, vẽ, co chữ, tạo PDF, ZIP, ghi DPI và ba bố cục từ IMG-04. Phần vẽ sơ đồ có riêng lớp đối tượng SVG để xuất đường cong và ký hiệu dạng vector.
- Giữ bốn công cụ độc lập gồm tạo ảnh thẻ, chỉnh ảnh ngoài trời, tách chữ ký/con dấu và phục hồi ảnh cũ. Công cụ cũ tải MediaPipe có thể cần mạng. Không đổi mã nguồn bốn trang này.

### IMG-07 · AI Photo Studio

Mở `photo.html`. Chọn phục chế ảnh cũ, ảnh gia đình, chân dung, ảnh thẻ, kỷ yếu, đổi trang phục, đổi nền, mô phỏng tuổi hoặc trang trí sự kiện trường học. Chọn chi tiết cần giữ, phong cách, tỷ lệ và ánh sáng. Thêm nhiều ảnh và chọn vai trò từng ảnh. Dùng đúng thứ tự đó khi đính kèm ảnh ở dịch vụ bên ngoài.

- Sao chép bản đang xem hoặc tải TXT gồm cả tiếng Việt và tiếng Anh. Ghi chú tự nhập tách riêng từng ngôn ngữ, không dịch tự động. Nếu sửa trực tiếp, bản chữ đó được giữ đến khi bấm **Soạn lại theo tùy chọn** để tạo lại hai bản.
- **Lưu yêu thích** chỉ lưu cặp văn bản trong localStorage của trình duyệt. Tải TXT nếu muốn mang sang máy khác. **Nhập ảnh kết quả** để cắt, xoay, thu phóng, chỉnh sáng, tương phản và tải PNG hoặc JPG. Ảnh nhập để chỉnh được giới hạn cạnh dài 4096 px.
- Chưa kết nối mô hình, không có nút sinh ảnh giả. `photoRequest()` tạo yêu cầu cùng danh sách File và vai trò. `photoAdapter(provider)` trong `photo-adapter.js` có thuộc tính `available` và phương thức `generate(request, signal)`. Mặc định từ chối tạo ảnh. Nếu tích hợp sau này, provider phải nhận yêu cầu cùng `{signal}` và trả về Blob PNG, JPG hoặc WebP giải mã được. Chỉ gửi khi người dùng chủ động đồng ý, cấu hình lại CSP theo dịch vụ và giữ khóa bí mật ngoài HTML.

### IMG-08 · Vẽ sơ đồ trên ảnh

Mở `plan.html`. Thử **Mẫu** có đường rìa cong nối tới hai trụ cổng hoặc chọn ảnh mặt bằng nền. Nền mặc định khóa, có thể mở khóa và chỉnh độ hiện rõ. Chọn công cụ, kéo từ đầu tới cuối đường hoặc chạm để đặt chữ. Thêm ký hiệu cổng, tường, hàng rào, bàn ghế, ghế, cây, nhà, xe, biển báo và camera.

- Chọn đối tượng trên bản vẽ hoặc danh sách lớp. Kéo chấm xanh để đổi đầu mút hoặc kích thước, chấm cam để uốn cong hoặc xoay. Có căn cạnh, căn giữa, nhân bản, thứ tự, khóa, lưới và bắt điểm. Giữ Alt để bỏ bắt điểm tạm thời. Dùng **Di chuyển** khi phóng to. Hỗ trợ Ctrl+Z, Ctrl+Y, Ctrl+D, Ctrl+S và Delete ngoài ô nhập.
- Nhãn kích thước nhập thủ công, chưa hiệu chuẩn tỷ lệ địa hình. Lưu và mở lại `.plan.json` có nhúng ảnh nền PNG, cạnh dài tối đa 4500 px. Khi mở giới hạn 160 MB. SVG có thể chứa cả ảnh nền gốc sau khi giảm kích thước, kể cả phần bị che. Không dùng làm công cụ ẩn dữ liệu nhạy cảm.
- A4 ngang 3508 × 2480 px, A3 ngang 4961 × 3508 px. PNG và PDF ở 300 dpi, PDF là ảnh phẳng. SVG giữ hình và chữ, nhúng ảnh nền. Lưới và nút điều khiển chỉ hiện trong trình chỉnh sửa.

### IMG-09 · Thiết kế hàng loạt từ Excel

Mở `merge.html`. **Thử 100 người** dùng tên giả lập, mã HS001 đến HS100 và bốn hình minh họa luân phiên. **Tải CSV mẫu** chỉ chứa bảng dữ liệu. Chọn giấy khen, giấy mời, thẻ học sinh, thẻ đại biểu, biển tên hoặc chứng nhận.

1. Nhập XLSX hoặc CSV UTF-8 với tiêu đề ở dòng dữ liệu đầu. CSV hỗ trợ dấu phẩy, chấm phẩy, tab và ô trong dấu nháy kép. Với XLSX, chọn trang tính trong **Ghép cột dữ liệu**. Kiểm tra các cột được nhận diện, đổi thủ công nếu cần. Không chạy công thức, chỉ đọc giá trị đã lưu. Giữ mã ở dạng văn bản để tránh mất số 0 đầu. Có hỗ trợ định dạng số như 0000 và một số định dạng ngày thông dụng.
2. Chọn **Ảnh theo mã** cho hai loại thẻ. Tên tệp trước phần mở rộng phải trùng mã, không phân biệt hoa thường. Mỗi mã dùng một ảnh. Khi đổi bảng hoặc trang tính, ứng dụng bỏ liên kết ảnh cũ. Lọc dòng thiếu tên, trùng mã, thiếu mã hoặc thiếu ảnh trên thẻ. Tệp ảnh được giải mã khi xem hoặc xuất. Thay ảnh lỗi bằng cách nhập lại tệp đúng mã.
3. Chỉnh dòng chữ trong mẫu, chèn các trường `{{ma}}`, `{{ten}}`, `{{lop}}`, `{{donvi}}`, `{{chucvu}}`, `{{noidung}}`, `{{ngay}}`. Tên dài được co vừa khung. Dùng nút trước/sau hoặc tìm trong danh sách. Có thể sửa riêng từng người trong phiên. Hãy kiểm tra cả nội dung tùy chọn và các dòng bị thu nhỏ trước khi in.
4. Sửa lỗi hoặc tích **Chỉ xuất người đủ dữ liệu** để bỏ qua dòng lỗi. Bộ lọc tìm kiếm không giới hạn lô xuất. ZIP chứa từng JPG 300 dpi theo mã và tên. PDF mặc định mỗi người một trang đúng khổ mẫu. Với thẻ và biển tên, tùy chọn ghép A4 xếp tối đa 10 thẻ học sinh, 4 thẻ đại biểu hoặc 3 biển tên mỗi tờ. In ở 100%.
5. Không hỗ trợ XLS nhị phân cũ, bảng mã hóa hoặc mọi định dạng Excel tùy chỉnh. Giới hạn 25 MB mỗi tệp danh sách, 16 MB mỗi phần XML sau giải nén, tối đa khoảng 10.000 dòng và 512 cột. Nên chia lô nhỏ hơn cho máy ít RAM, đặc biệt khi xuất giấy khen A4. PDF không có lớp chữ chọn được.

## Kiểm thử và kết quả

Chạy từ thư mục gốc với Node, Playwright, Chrome, Edge và Python có openpyxl, Pillow, PyMuPDF. Đặt PW trỏ tới gói Playwright nếu cài ngoài node_modules. Dữ liệu kiểm thử đều là giả lập và nằm ngoài kho.

```sh
python -X utf8 verify-work.py fixtures ../work
node test-work.cjs chrome ../work
node test-work.cjs msedge ../work
python -X utf8 verify-work.py ../work/work-chrome ../work/work-msedge
node test-creative.cjs chrome ../work
node test-creative.cjs msedge ../work
python -X utf8 verify-creative.py ../work/creative-chrome ../work/creative-msedge
node test-studio.cjs chrome ../work
node test-studio.cjs msedge ../work
python -X utf8 verify-exports.py ../work/studio-chrome ../work/studio-msedge
git diff --check
git diff --cached --check
```

- Chrome 159.0.8154.113 và Edge 159.0.4402.78, chế độ ngoại tuyến. Trên ba trang mới và trang chủ, không ghi nhận yêu cầu HTTP(S) hoặc lỗi JavaScript trong bộ thử. Kiểm tra giao diện 1390 × 940, 390 × 830 và 320 × 830, kể cả chạm kéo ký hiệu.
- IMG-07 đạt 9 chủ đề ở hai ngôn ngữ, nhiều ảnh tham chiếu, vai trò, tùy chọn nhận dạng, yêu thích sau khi tải lại, từ chối sinh ảnh khi thiếu dịch vụ, TXT và PNG/JPG 480 × 480 ở 300 dpi.
- IMG-08 đạt 10 ký hiệu, kéo, xoay, đổi cỡ, uốn đường, nối điểm, nhân bản, căn, khóa, hoàn tác/làm lại, nền, lưu và mở lại. Kiểm tra SVG bằng trình phân tích XML, kiểm điểm ảnh nền PNG, khổ và ảnh trong PDF A3/A4. Từ chối dự án chứa liên kết ảnh ngoài.
- IMG-09 đạt XLSX nhiều trang, chuỗi dùng chung và nội tuyến, mã 0007, ngày, tên có dấu dài, CSV có dấu nháy và xuống dòng, ghép ảnh không phân biệt hoa thường, mã trùng, dòng thiếu, tệp hỏng và sửa lỗi. Đối chiếu 100 mã và tên CSV, CRC và ảnh JPG trong ZIP với ảnh nhúng trên từng trang PDF. Kiểm đủ 100 vị trí trên PDF ghép 10 trang A4.
- Bộ kiểm thử IMG-01 đến IMG-06 và kiểm tra tệp xuất đều đạt trên hai trình duyệt. Mở lại bốn công cụ cũ, chưa kiểm thử sâu mô hình cũ. Chưa thử điện thoại thật, in giấy, quyền clipboard thực tế, máy ít RAM hoặc nhà cung cấp AI. Ưu tiên kiểm tra các điểm này trong phiên sau. Đọc trạng thái và đối chiếu nhánh trước khi sửa.

# IMG-04, IMG-05, IMG-06 · 23/12/2026

Nhánh `feat/hot-img04-creative` kế thừa `feat/hot-img01-studio` tại `a6e7fb14a6fcff7033d01187dd721de662e58d51`. Đã đọc báo cáo bên dưới và xác nhận cây gốc `da01e6a196086f3e7c62d0814d651a200304d6ff`. Bản làm việc trên máy có lịch sử riêng vì tạo từ ZIP. Khi tiếp tục, lấy nhánh mới trên GitHub và đối chiếu cây mã nguồn. Không merge main, không xuất bản.

## Mở và sử dụng

Tải ZIP của nhánh, giải nén đủ tệp rồi mở `index.html` bằng Chrome hoặc Edge. Chọn một trong ba thẻ dưới mục **Thiết kế và xử lý ảnh**. Không cần máy chủ, tài khoản, khóa API hoặc mạng cho ba công cụ này. Không tự lưu ảnh. Chỉ dùng dữ liệu giả lập trong kiểm thử.

### IMG-04 · Thiết kế poster

- Mở `poster.html`. Thư viện gồm 22 mẫu với các bố cục riêng, 4 mẫu trường học, 4 mẫu ngày lễ, 2 giấy khen/chứng nhận, 4 thư mời/thông báo, 2 banner hội nghị, 2 lịch học, 2 bìa Facebook và 2 thumbnail YouTube.
- Chọn lớp trên thiết kế hoặc danh sách. Kéo để di chuyển, kéo chấm góc để đổi cỡ. Thả ảnh vào khung để thay hoặc dùng nút thêm. Chỉnh chữ tiếng Việt, phông, độ cong, viền, bóng, ảnh và hiệu ứng. Có thể căn chỉnh, đổi thứ tự, nhân bản, ẩn, khóa, hoàn tác và làm lại. Ctrl+Z, Ctrl+Y, Ctrl+D, Ctrl+S và phím mũi tên hoạt động ngoài ô nhập.
- **Lưu dự án** tải JSON có các lớp và bản PNG ảnh đã nhập, kể cả ảnh trong lớp ẩn. Mở lại bằng **Mở dự án**. Tệp dự án có giới hạn 160 MB. Không dùng tệp này để chia sẻ ảnh đã che. Với dữ liệu nhạy cảm, dùng IMG-06 và chỉ chia sẻ bản xuất đã kiểm tra.
- PNG, JPG và PDF theo đúng tỷ lệ mẫu ở 300 dpi. A4 dọc 2480 × 3508, ngang 3508 × 2480. Mẫu vuông 2400 × 2400, hội nghị 3200 × 1200, bìa 2460 × 936, thumbnail 2560 × 1440. PDF dùng ảnh phẳng, chữ không chọn được. Với biển lớn, kiểm tra kích thước in cần thiết trước khi phóng.

### IMG-05 · Ảnh hàng loạt

- Mở `batch.html`, kéo thả hoặc chọn ảnh. Chọn pixel hoặc cm quy đổi ở 300 dpi. Điền một cạnh để tính cạnh kia. Khi điền hai cạnh, chọn vừa khung, cắt giữa hoặc thêm viền. Xuất JPG, PNG hoặc WebP. WebP dùng kích thước pixel đã quy đổi, không ghi DPI riêng.
- Điền giới hạn KB (1 KB = 1024 byte). JPG/WebP thử nhiều mức chất lượng. PNG giữ nén không mất dữ liệu. Chỉ thu nhỏ thêm khi được chọn, báo lỗi nếu vẫn vượt ngưỡng. Kiểm tra kích thước cuối khi cần in đúng số cm. Giới hạn đầu ra mỗi ảnh là 32 triệu điểm ảnh và tối đa 16.384 px mỗi cạnh.
- Tên chung tự thêm số, có thể đánh số cả tên gốc. Thêm chữ, logo hoặc cả hai, chọn góc, chính giữa hoặc lặp chéo. Có nút tải riêng và ZIP toàn bộ, tự phân biệt tên trùng. Xóa EXIF mặc định. Nếu bỏ chọn khi xuất JPG, ứng dụng cố gắng giữ khối EXIF của JPG đầu vào, có thể gồm GPS và thông tin máy ảnh. Các định dạng khác không sao chép EXIF.

### IMG-06 · Chụp và chú thích

- Mở `guide.html`. Dùng **Chụp màn hình** khi trình duyệt cho phép và chọn đúng cửa sổ. Ứng dụng lấy một khung hình rồi dừng luồng, không yêu cầu âm thanh. Nếu thiết bị không hỗ trợ, dùng Ctrl+V, Dán ảnh hoặc Thêm ảnh.
- Vẽ mũi tên, đường thẳng, nét cong tự do, khung, elip, số tự động trên từng ảnh hoặc chữ. Kéo **Che kín** phủ rộng hơn dữ liệu cần ẩn. Có thể hoàn tác trong phiên. Bản xuất ghi màu đặc vào điểm ảnh trước khi co giãn, không nhúng ảnh gốc bên dưới. Kiểm tra cả các bước khác trước khi chia sẻ.
- Sắp lại các bước, thêm tiêu đề và chú thích. Tải từng ảnh hoặc ảnh ghép dọc dạng PNG/JPG. Với hướng dẫn dài, chọn PDF A4 từ 1 đến 3 bước mỗi trang. IMG-04 và IMG-06 giảm ảnh nhập trên 4096 px cạnh dài để hạn chế bộ nhớ.

## Kiểm thử

Chạy từ thư mục gốc với Node và Playwright có Chrome/Edge, Python với Pillow và PyMuPDF. Nếu dùng Playwright bên ngoài node_modules, đặt PW trỏ đến gói đó. Các thư viện chỉ dùng cho kiểm thử.

```sh
node test-creative.cjs chrome ../work
node test-creative.cjs msedge ../work
python verify-creative.py ../work/creative-chrome ../work/creative-msedge
node test-studio.cjs chrome ../work
node test-studio.cjs msedge ../work
python verify-exports.py ../work/studio-chrome ../work/studio-msedge
git diff --check
git diff --cached --check
```

- Đạt ngoại tuyến trên Chrome 159.0.8154.113 và Edge 159.0.4402.78. Kiểm tra màn hình 320, 375, 768, 1024 và 1400 px, mô phỏng chạm ở 390 × 844. Không ghi nhận yêu cầu HTTP(S) trong luồng mới trên máy tính.
- Đã xuất và giải mã 22 PNG mỗi trình duyệt, đối chiếu kích thước và 300 dpi. Kiểm tra hiệu ứng, kéo thả, khóa, thứ tự, nhân bản, hoàn tác, làm lại, bỏ tệp dự án hỏng. Mở lại JSON cho JPG giống từng byte. Kiểm tra PDF giấy khen A4 ngang.
- Đã thử ZIP với tên tiếng Việt, CRC, đánh số từ 009, logo và chữ, GPS giả lập, giới hạn 55 KB, thêm trường hợp 1 KB cần thu nhỏ và lô 3 nguồn trùng tên 6000 × 4000. Kiểm tra cm 5,08 × 2,54 ra 600 × 300 px, đủ ba định dạng.
- Đã kiểm tra vùng tô đặc trên ảnh PNG/JPG, ảnh ghép và ảnh nhúng trong PDF, số trang và khổ A4. Xem trực tiếp bản dựng Poppler. Mô phỏng clipboard, luồng màn hình từ canvas và trường hợp trình duyệt từ chối. Luồng đã dừng sau khi chụp.
- Chạy lại IMG-01–03 trên hai trình duyệt, gồm ZIP 60 ảnh và đối chiếu 720 vị trí trên PDF 45 trang. Mở lại cả bốn công cụ cũ và giữ nguyên bốn tệp HTML. Ngoại lệ cũ về tải mô hình MediaPipe vẫn như báo cáo trước.

**Còn cần thử** trên thiết bị iOS/Android thật, quyền chia sẻ cửa sổ và clipboard thực, máy in giấy và máy ít RAM. Chưa thử sâu các mô hình AI của công cụ cũ. Không dùng dữ liệu cá nhân hay chụp màn hình người dùng trong bộ thử.

---

# IMG-01, IMG-02, IMG-03 · 22/12/2026

Nhánh `feat/hot-img01-studio` của `chukysodl/cong-cu-anh`. Mốc gốc `780c763f2dff34aff5779c6ffd20fd5780dab9ff` (bổ sung HOT_START.md). Bản ZIP của GitHub khớp mã này, cây gốc `4c85e3702f2db9b86187701ed43bafd60c817a49`. Git qua HTTPS bị chặn trong môi trường lệnh. Dùng GitHub để tạo commit trực tiếp trên mốc gốc và cập nhật riêng nhánh tính năng, kiểm tra SHA, không force. Không merge hoặc xuất bản.

## Cách mở

Tải ZIP từ nhánh trên, giải nén nguyên thư mục và mở `index.html` trong Chrome hoặc Edge. Không cần cài gói, máy chủ hoặc khóa API. Chọn **Bắt đầu thiết kế → Dùng ảnh mẫu** để thử ngay. Có thể mở thẳng `studio.html`, `studio.html#ai` hoặc `studio.html#lo`.

- **IMG-01** có thông báo trường học 1920 × 1080, thiệp 1600 × 1600, phụ lục A4 2480 × 3508 với 1–4 ảnh có số và chú thích. Kéo hoặc dùng thanh trượt để căn ảnh. Chỉnh chữ, màu, xem cảnh báo tràn. Tải PNG/JPG 300 dpi hoặc in. Nút Lưu mẫu chỉ ghi tiêu đề, lời mở đầu, nội dung và màu của từng bố cục vào localStorage. Không ghi ảnh, tên tệp, danh sách, tham chiếu hoặc lời nhắc. Khi mở trực tiếp từ tệp, khả năng lưu phụ thuộc quyền và đường dẫn trên trình duyệt.
- **IMG-02** soạn yêu cầu theo chủ đề, phong cách, tỷ lệ và mô tả ảnh tham chiếu. Chỉ sao chép chữ. Người dùng tự đính kèm ảnh nếu muốn trong dịch vụ bên ngoài. Nhập ảnh kết quả về để chỉnh tiếp. Chưa sinh ảnh trực tiếp, chưa cấu hình dịch vụ.
- **IMG-03** nhận đến 60 ảnh mỗi đợt. Dán tên theo dòng, kiểm tra ảnh và tên, đổi vị trí ảnh, chỉnh vùng cắt. Bốn cỡ từ 2 × 3 đến 4 × 6 cm, 1–12 bản mỗi người. Xuất ZIP từng người, ảnh trang hiện tại hoặc in tất cả trang A4 ở tỷ lệ 100%. Dùng lại phép đổi mm, xếp lưới và ghi JFIF của `tao_anh_the.html`. Không áp dụng bộ lọc mặt. Ảnh nguồn được thu nhỏ tối đa 1200 px cạnh dài cho ảnh thẻ và 3600 px cho mẫu nhằm hạn chế bộ nhớ.
- Giữ nguyên nội dung và URL của bốn công cụ cũ. Các tệp mới không dùng CDN, không gửi ảnh ra ngoài.

## Kiểm thử bằng dữ liệu giả lập

Trong môi trường phát triển cần Node với Playwright, Chrome và Edge. Có thể đặt biến PW trỏ đến gói Playwright cục bộ. Kiểm tra độc lập file xuất cần Python với Pillow và PyMuPDF. Chạy từ thư mục gốc, dùng thư mục kết quả riêng.

```sh
node test-studio.cjs chrome ../work
node test-studio.cjs msedge ../work
python -X utf8 verify-exports.py ../work/studio-chrome ../work/studio-msedge
git diff --check
git diff --cached --check
```

- Đạt trên Chrome 159.0.8154.112 và Edge 159.0.4402.72 trong chế độ ngoại tuyến. Màn hình 1320 × 920, 375 × 812, 320 × 700 và mô phỏng cảm ứng 390 × 844. Không thấy yêu cầu HTTP(S) từ trang chủ và ba công cụ mới. Thử ảnh 6000 × 4000 và 800 × 1300, ảnh hỏng, kéo cắt, đổi màu, chữ dài, dấu Việt, lưu và mở mẫu, ảnh tham chiếu và nhập kết quả. Kiểm tra sao chép bằng clipboard giả lập cả khi thành công và từ chối.
- Mỗi trình duyệt xuất 7 ảnh và 1 ZIP gồm 5 JPG 472 × 709. Đã giải mã, đo kích thước, kiểm thông tin 300 dpi, tên tiếng Việt trùng nhau và ký tự cấm, CRC ZIP. Đo đường kính ngang và dọc của hình tròn thử trên ảnh xuất để phát hiện méo. Bản in thử 60 ảnh 4 × 6 cm gồm 4 trang PDF khổ A4, mỗi trang có ảnh.
- Mở lại cả bốn đường dẫn cũ, kiểm tra tiêu đề và ô nhập ảnh. Chức năng cũ có yêu cầu tải MediaPipe khi mở, mạng đã bị ngắt. Chưa kiểm thử sâu các mô hình AI cũ. Kiểm tra khoảng trắng Git đạt.

## Bổ sung sau mốc 8119085

Đã đối chiếu nhánh trên GitHub với `8119085362b921697d6211fce17283f165d949e4` trước khi sửa. Mã cây của bản kiểm thử cục bộ trùng cây GitHub. Lịch sử cục bộ khởi tạo từ ZIP nên SHA commit trên máy có thể khác. Khi tiếp tục, lấy nhánh từ GitHub.

- **IMG-01 và IMG-03** có nút **Tải PDF A4**. Phụ lục xuất một trang, ảnh thẻ xuất mọi trang theo đúng thứ tự. Mỗi trang được ghi thành một ảnh JPEG 2480 × 3508 trong PDF, giữ dấu Việt và màu như bản xem trước. Chữ nằm trong ảnh nên không chọn để sao chép được. Khi in chọn A4, tỷ lệ 100%. Với lô lớn nên tải PDF trước vì trình duyệt có thể dùng nhiều bộ nhớ khi mở bản in trực tiếp.
- Giảm số lần dựng trang để kiểm tra tên quá dài. Thêm tiến độ và nút dừng khi chuẩn bị PDF hoặc bản in. Nếu một tệp ảnh thẻ không đọc được, chỉ hủy đợt nhập mới, hiển thị tên tệp lỗi, giữ nguyên các ảnh đã nhập và danh sách tên trước đó.
- Chạy lại các lệnh kiểm thử ở trên. Thử chọn 61 tệp với giới hạn 60, dừng rồi xuất lại, tệp lỗi ở giữa một đợt nhập và nhập lại sau khi sửa. Kiểm tra ZIP 60 JPG bằng CRC, tên, kích thước, DPI và màu của từng tệp. Thử 60 ảnh giả lập 400 × 600 khác màu, mỗi ảnh 12 bản 4 × 6 cm có tên. Mở PDF 45 trang và đối chiếu cả 720 vị trí theo mã màu. Kiểm tra kích thước A4, độ phân giải ảnh, mở PDF không cần sửa cấu trúc. Đã xem trang cuối và phụ lục qua Poppler.

## Còn cần thử

Thử trên iPhone/Safari và Android thật, quyền clipboard hệ điều hành, lô 60 ảnh chụp độ phân giải cao trên điện thoại ít RAM và in giấy ở 100% để đo mép cắt. Chưa dùng dữ liệu cá nhân. Nếu tiếp tục, đối chiếu HEAD của nhánh với lịch sử trước khi sửa. Chỉ cân nhắc tích hợp sinh ảnh trực tiếp sau khi có mô hình hoặc dịch vụ được cấu hình.
