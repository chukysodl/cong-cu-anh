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
