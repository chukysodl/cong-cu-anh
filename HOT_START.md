# IMG-01 · Tạo ảnh văn phòng và trường học

Kho chukysodl/cong-cu-anh · nhánh feat/hot-img01-studio · nền main
Trạng thái đã giao trong kế hoạch, chưa xác nhận triển khai.

## Lệnh cho phiên làm việc

Đọc quy định kho, kiểm tra git status, SHA và thay đổi mới. Dùng đúng nhánh được giao trong thư mục riêng. Thực hiện lần lượt các mục dưới đây, ưu tiên hoàn thành luồng dùng được trước. Tái sử dụng chức năng sẵn có. Tự viết mã, chạy thử, sửa lỗi, kiểm tra lại. Không dừng ở đề xuất. Không chờ các kho khác.

Nền main của cong-cu-anh. Đọc index.html và bốn công cụ hiện có. Giữ nguyên ảnh thẻ, chỉnh ảnh ngoài trời, tách chữ ký/con dấu và phục hồi ảnh cũ. Thêm mục “Tạo ảnh theo mẫu” vào trang chủ. Chỉ phát triển trên nhánh, không triển khai trang công khai.

1. Bản đầu tạo ảnh từ ảnh người dùng, tiêu đề và mẫu bố cục ngay trong trình duyệt. Ba mẫu có thể chỉnh sửa gồm ảnh thông báo trường học ngang 16:9, thiệp chúc mừng vuông, trang phụ lục ảnh A4 có tiêu đề, đánh số và chú thích. Có dữ liệu giả lập một nút thử. Không yêu cầu khóa API, không tải ảnh ra mạng.
2. Chọn ảnh, thay chữ tiếng Việt, chỉnh màu và vùng cắt, giữ tỉ lệ, cảnh báo chữ tràn. Hiện đúng kích thước đầu ra, xuất PNG/JPG và in A4. A4 ở 300 dpi tương ứng 2480 × 3508 pixel. Có thể lưu cấu hình mẫu cục bộ, không tự lưu ảnh cá nhân.
3. Thử trên Chrome/Edge và màn hình điện thoại, ảnh dọc/ngang, tên tiếng Việt, ảnh lớn, chữ dài. Kiểm kích thước file thực, dấu tiếng Việt, không kéo méo ảnh. Chạy thử khi ngắt mạng. Kiểm tra hồi quy bốn đường dẫn cũ.
4. Nếu còn giờ, IMG-02 thêm “Tạo ảnh bằng AI” dưới dạng soạn yêu cầu theo chủ đề, phong cách, tỷ lệ và ảnh tham chiếu, sao chép yêu cầu để dùng trong công cụ tạo ảnh, nhập kết quả về chỉnh tiếp. Ghi đúng đây là soạn yêu cầu, chưa phải sinh ảnh trực tiếp. Chỉ tích hợp bộ sinh ảnh thật khi có dịch vụ hoặc mô hình được cấu hình, không nhúng khóa vào HTML.
5. Tiếp theo IMG-03 xử lý hàng loạt ảnh thẻ, đặt tên theo danh sách và in nhiều ảnh, tái sử dụng tao_anh_the.html. Tránh thay đổi nét khuôn mặt khi người dùng chỉ cần cắt và bố trí.

## Kết thúc phiên

Chỉ dùng dữ liệu giả lập. Không ghi đè dữ liệu hay cài đè bản đang dùng. Chạy git diff --check và test liên quan. Cập nhật HOT_STATUS.md với mã việc, lệnh, kết quả thực tế, việc chưa thử, cách mở bản thử và bước tiếp theo. Commit và push nhánh riêng, không force push, không merge main. Thiếu môi trường thì tiếp tục phần độc lập và ghi rõ phần còn chờ. Nếu phiên sau tiếp tục, đọc HOT_STATUS.md và đối chiếu commit trước khi sửa.
