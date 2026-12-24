"""Đọc lại tệp do test-pro.cjs xuất bằng Pillow và zipfile, độc lập với mã của trang.

    python -X utf8 verify-pro.py ../work/pro-chrome ../work/pro-msedge
"""
import io
import json
import re
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

for folder in map(Path, sys.argv[1:]):
    p = Image.open(folder / 'trong-suot.png')
    a = np.asarray(p)[..., 3]
    assert p.mode == 'RGBA' and p.size == (354, 472) and round(p.info['dpi'][0]) == 300
    assert a[0].max() == 0 and a[240, 177] == 255 and ((a > 8) & (a < 247)).any()
    j = Image.open(folder / 'the.jpg')
    assert j.size == (354, 472) and j.info['dpi'] == (300, 300)
    # Mép tóc không còn viền màu nền cũ: vùng nền phải sát màu xanh đã chọn.
    assert np.abs(np.asarray(j.convert('RGB')).astype(int)[2:30, 2:40] - [47, 127, 208]).max() <= 6
    with zipfile.ZipFile(folder / 'nhan-vat.zip') as z:
        assert z.testzip() is None and len(z.namelist()) == 3 and all(n.isascii() is False for n in z.namelist())
        for n in z.namelist():
            assert Image.open(io.BytesIO(z.read(n))).size == (354, 472)
    pdf = (folder / 'in.pdf').read_bytes()
    boxes = re.findall(rb'/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]', pdf)
    assert boxes and all(abs(float(w) - 595.2756) < .01 and abs(float(h) - 841.8898) < .01 for w, h in boxes)
    pages = [Image.open(io.BytesIO(m)) for m in re.findall(rb'/DCTDecode /Length \d+ >>\nstream\n(.*?)\nendstream', pdf, re.S)]
    assert len(pages) == len(boxes) and all(q.size == (2480, 3508) for q in pages)
    # Đếm ảnh trên trang theo màu nền xanh: 24 ảnh 3 × 4 cm cho ba ảnh, mỗi ảnh 8 bản.
    blue = sum((np.abs(np.asarray(q.convert('RGB')).astype(int) - [47, 127, 208]).max(2) < 14).sum() for q in pages)
    one = (np.abs(np.asarray(j.convert('RGB')).astype(int) - [47, 127, 208]).max(2) < 14).sum()
    assert 20 < blue / one < 28, blue / one
    d = json.loads((folder / 'chan-dung.json').read_text('utf8'))
    assert d['format'] == 'cong-cu-anh/portrait' and len(d['images']) == 3
    r = json.loads((folder / 'restore-du-an.json').read_text('utf8'))
    assert r['project']['raw'] in {i['id'] for i in r['images']}
    print('PASS', folder.name, 'PNG alpha và 300 dpi, JPG, ZIP, PDF A4', len(pages), 'trang, dự án')
