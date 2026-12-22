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

## Còn cần thử

Thử trên iPhone/Safari và Android thật, quyền clipboard hệ điều hành, lô tối đa trên máy ít RAM và in giấy ở 100% để đo mép cắt. Chưa dùng dữ liệu cá nhân. Nếu tiếp tục, đối chiếu HEAD của nhánh với lịch sử trước khi sửa. Chỉ cân nhắc tích hợp sinh ảnh trực tiếp sau khi có mô hình hoặc dịch vụ được cấu hình.
