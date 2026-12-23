# Thư viện QR dùng cục bộ

Trang `qr.html` đọc các tệp JavaScript trực tiếp từ thư mục này. Không cần cài npm hoặc tải từ CDN.

| Thành phần | Nguồn và tệp | Git blob gốc | Giấy phép |
| --- | --- | --- | --- |
| Tạo mã | [Kazuhiko Arase, qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), `js/dist/qrcode.js` | `df13f829bf41f36b82f0ed85751ed3b4c39cfeb8` | [MIT](LICENSE-qrcode.txt) |
| Đọc mã | [cozmo/jsQR](https://github.com/cozmo/jsQR), `dist/jsQR.js` | `99ea9df26907009e5553233ffe03c529c1521739` | [Apache 2.0](LICENSE-jsQR.txt) |

Hai bản JavaScript được giữ nguyên. Chỉ lược dòng trống cuối tệp giấy phép Apache. Khi thay phiên bản, cập nhật mã Git và chạy lại bộ kiểm thử xuất tem bằng cả hai trình duyệt. Giữ các tệp giấy phép khi phân phối.
