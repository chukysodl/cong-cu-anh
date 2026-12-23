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
