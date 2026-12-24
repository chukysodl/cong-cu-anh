"""IMG-20. Đóng gói bản ngoại tuyến. Không tải gì từ mạng, không xuất bản.

    python -X utf8 dong-goi.py [thư mục đích]

Gói gồm mọi trang, mã, bộ kiểu và thư viện trong thư mục này, trừ bộ thử và ghi chú phát triển.
Dừng lại nếu trang nào trỏ tới tệp không có trong gói.
"""
import hashlib
import re
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
NAME = 'cong-cu-anh-ngoai-tuyen'
KEEP = {'.html', '.js', '.css', '.bat', '.md', '.txt'}
README = '''CÔNG CỤ ẢNH - BẢN NGOẠI TUYẾN

1. Giải nén TOÀN BỘ tệp ZIP vào một thư mục. Đừng mở trực tiếp trong ZIP.
2. Mở index.html bằng Chrome hoặc Edge.
3. Gõ việc cần làm vào ô tìm kiếm, hoặc bấm "Hướng dẫn và ví dụ".

KHÔNG CẦN MẠNG
Phục chế ảnh, Phục chế nâng cao, Studio chân dung, Studio sáng tạo, Poster, Mẫu, Excel,
Giáo dục, Tem QR, Tài liệu, Hàng loạt, Chú thích, Sơ đồ, Ảnh thẻ hàng loạt, Soạn yêu cầu.

CẦN MẠNG LẦN ĐẦU
Bốn trang tao_anh_the.html, chinh_anh_ngoai_troi.html, phuc_hoi_anh_cu.html và
tach_chu_ky_con_dau.html có phần AI phải tải thư viện và mô hình từ mạng, có thể vài trăm MB.
Gói này không kèm các mô hình đó.

DÙNG AI CỦA RIÊNG BẠN (TÙY CHỌN)
Mở ComfyUI, rồi chạy mo-cung-comfyui.bat. Cần có Python 3. Gói không kèm và không tải mô hình.

RIÊNG TƯ
Ảnh xử lý trên máy bạn. Tệp dự án JSON có chứa ảnh, hãy giữ như giữ ảnh gốc.
'''


def main():
    out = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT.parent)
    try:
        listed = subprocess.run(['git', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], cwd=ROOT, capture_output=True, check=True).stdout.decode().split('\0')
    except (OSError, subprocess.CalledProcessError):
        listed = [p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*') if p.is_file()]
    files = sorted(f for f in set(listed) if f and (ROOT / f).is_file()
                   and (Path(f).suffix in KEEP or f == 'mo-cung-comfyui.py')
                   and not re.match(r'(test-|verify-|HOT_|\.)', Path(f).name) and Path(f).parts[0] in {f, 'vendor'})
    missing = []
    for f in files:
        if not f.endswith('.html'):
            continue
        text = re.sub(r'<script(?![^>]*\bsrc=)[^>]*>.*?</script>', '', (ROOT / f).read_text('utf8'), flags=re.S)
        for link in re.findall(r'\b(?:src|href)="([^"]+)"', text):
            if re.match(r'(?:[a-z]+:|#|//)', link):
                continue
            if link.split('#')[0].split('?')[0] not in files:
                missing.append(f'{f} -> {link}')
    if missing:
        sys.exit('Thiếu tệp:\n' + '\n'.join(missing))
    sums, target = [], out / (NAME + '.zip')
    stamp = (2026, 12, 24, 0, 0, 0)
    with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        def put(name, data):
            info = zipfile.ZipInfo(NAME + '/' + name, stamp)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, data)
        for f in files:
            data = (ROOT / f).read_bytes()
            put(f, data)
            sums.append(hashlib.sha256(data).hexdigest() + '  ' + f)
        put('DOC-TRUOC.txt', b'\xef\xbb\xbf' + README.replace('\n', '\r\n').encode())
        put('SHA256.txt', ('\n'.join(sums) + '\n').encode())
    with zipfile.ZipFile(target) as z:
        if z.testzip():
            sys.exit('ZIP hỏng.')
    print(f'{target}\n{len(files)} tệp, {target.stat().st_size / 1048576:.2f} MB, SHA-256 {hashlib.sha256(target.read_bytes()).hexdigest()}')


if __name__ == '__main__':
    main()
