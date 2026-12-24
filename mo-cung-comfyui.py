"""Mở bộ công cụ trong trình duyệt và nối với ComfyUI đang chạy trên cùng máy.

Trang mở bằng file:// không được ComfyUI cho phép gọi. Tệp này phục vụ thư mục công cụ ở
http://127.0.0.1:8770 và chuyển tiếp /comfy/ tới ComfyUI. Chỉ nghe trên máy này, từ chối
yêu cầu đến từ trang web khác. Không cài đặt, không tải gì, không sửa ComfyUI.

    python mo-cung-comfyui.py [--comfy http://127.0.0.1:8188] [--port 8770] [--khong-mo]
"""
import argparse
import http.client
import select
import socket
import sys
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
HOP = {'connection', 'keep-alive', 'transfer-encoding', 'te', 'trailer', 'upgrade', 'proxy-authorization', 'proxy-authenticate', 'host', 'origin', 'referer', 'cookie'}
# Chỉ những đường dẫn trang cần. Không mở phần quản trị hoặc cài đặt của ComfyUI.
ALLOWED = ('/system_stats', '/queue', '/prompt', '/interrupt', '/history/', '/view', '/upload/image', '/models', '/ws')


class Bridge(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    comfy = ('127.0.0.1', 8188)

    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ROOT), **k)

    def log_message(self, *a):
        pass

    def refuse(self, code, text):
        body = text.encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Connection', 'close')
        self.end_headers()
        self.wfile.write(body)
        self.close_connection = True

    def trusted(self):
        """Chặn trang web lạ và tên miền trỏ về máy này (DNS rebinding)."""
        port = self.server.server_address[1]
        hosts = {f'127.0.0.1:{port}', f'localhost:{port}'}
        origin = self.headers.get('Origin')
        return (self.headers.get('Host') in hosts and (origin is None or urlsplit(origin).netloc in hosts and origin.startswith('http://'))
                and self.headers.get('Sec-Fetch-Site', 'none') in ('same-origin', 'none'))

    def do_GET(self):
        if self.headers.get('Host') not in {f'127.0.0.1:{self.server.server_address[1]}', f'localhost:{self.server.server_address[1]}'}:
            return self.refuse(403, 'Sai địa chỉ.')
        if self.path.startswith('/comfy/'):
            return self.forward()
        if any(p.startswith('.') for p in urlsplit(self.path).path.split('/') if p):
            return self.refuse(404, 'Không có tệp này.')
        super().do_GET()

    def do_POST(self):
        if self.path.startswith('/comfy/'):
            return self.forward()
        self.refuse(404, 'Không có đường dẫn này.')

    def list_directory(self, path):
        self.refuse(404, 'Không có trang này.')

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def forward(self):
        path = self.path[6:]
        route = urlsplit(path).path
        if not self.trusted():
            return self.refuse(403, 'Yêu cầu không đến từ bộ công cụ này.')
        if '..' in route or not any(route == p or (p.endswith('/') or p == '/models') and route.startswith(p) for p in ALLOWED):
            return self.refuse(404, 'Đường dẫn ComfyUI này không được mở.')
        if self.headers.get('Upgrade', '').lower() == 'websocket':
            return self.tunnel(path)
        try:
            size = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            return self.refuse(400, 'Độ dài không hợp lệ.')
        if size > 200 * 1024 * 1024:
            return self.refuse(413, 'Ảnh quá lớn.')
        body = self.rfile.read(size) if size else None
        headers = {k: v for k, v in self.headers.items() if k.lower() not in HOP and not k.lower().startswith('sec-')}
        link = http.client.HTTPConnection(*self.comfy, timeout=120)
        try:
            link.request(self.command, path, body, headers)
            reply = link.getresponse()
            data = reply.read()
        except OSError:
            return self.refuse(502, 'Chưa kết nối được ComfyUI. Hãy mở ComfyUI rồi thử lại.')
        finally:
            link.close()
        self.send_response(reply.status)
        self.send_header('Content-Type', reply.getheader('Content-Type') or 'application/octet-stream')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def tunnel(self, path):
        try:
            far = socket.create_connection(self.comfy, timeout=10)
        except OSError:
            return self.refuse(502, 'Chưa kết nối được ComfyUI.')
        keep = [f'{k}: {v}' for k, v in self.headers.items() if k.lower() in ('upgrade', 'connection') or k.lower().startswith('sec-websocket-')]
        far.sendall('\r\n'.join([f'GET {path} HTTP/1.1', f'Host: {self.comfy[0]}:{self.comfy[1]}', *keep, '', '']).encode('latin-1'))
        far.settimeout(None)
        near = self.connection
        self.close_connection = True
        try:
            while True:
                ready, _, _ = select.select([near, far], [], [], 300)
                if not ready:
                    break
                for s in ready:
                    data = s.recv(65536)
                    if not data:
                        return
                    (far if s is near else near).sendall(data)
        except OSError:
            pass
        finally:
            far.close()


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--comfy', default='http://127.0.0.1:8188')
    p.add_argument('--port', type=int, default=8770)
    p.add_argument('--khong-mo', action='store_true')
    a = p.parse_args()
    u = urlsplit(a.comfy)
    if u.scheme != 'http' or u.hostname not in ('127.0.0.1', 'localhost') or not 8770 <= a.port <= 8779:
        sys.exit('Chỉ nối với ComfyUI trên máy này. Cổng trang từ 8770 đến 8779.')
    Bridge.comfy = (u.hostname, u.port or 80)
    server = None
    for port in range(a.port, 8780):
        # Windows cho hai chương trình dùng chung cổng nếu bật SO_REUSEADDR, nên kiểm tra trước.
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', port)) == 0:
                continue
        server = ThreadingHTTPServer(('127.0.0.1', port), Bridge)
        break
    if not server:
        sys.exit('Các cổng 8770 đến 8779 đều đang bận.')
    server.daemon_threads = True
    url = f'http://127.0.0.1:{server.server_address[1]}/restore.html#ket-noi'
    print('Bộ công cụ đang mở tại', url)
    print('ComfyUI:', a.comfy, '| Đóng cửa sổ này để dừng.', flush=True)
    if not a.khong_mo:
        threading.Timer(.6, webbrowser.open, [url]).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    main()
