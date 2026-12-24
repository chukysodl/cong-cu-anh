"""Tạo ảnh thử tổng hợp cho IMG-13–16, sau đó đo độc lập các tệp đã xuất."""
import io
import json
import shutil
import sys
from pathlib import Path
from zipfile import ZipFile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RED = [[402, 300, 402, 560]]


def scene():
    rng = np.random.default_rng(5)
    y, x = np.mgrid[0:1100, 0:1500]
    base = np.stack([150 + 40 * np.sin(x / 190), 130 + 40 * np.cos(y / 160), 110 + 30 * np.sin((x + y) / 210)], -1)
    im = Image.fromarray(np.clip(base, 0, 255).astype('uint8'))
    d = ImageDraw.Draw(im)
    for cx in (300, 1050):
        d.ellipse([cx - 140, 230, cx + 140, 570], fill=(214, 168, 140))
        for e in (-55, 55):
            d.ellipse([cx + e - 14, 370, cx + e + 14, 390], fill=(40, 30, 28))
        d.arc([cx - 50, 430, cx + 50, 500], 20, 160, fill=(150, 60, 60), width=7)
    a = np.asarray(im).astype(float) + rng.normal(0, 5, (1100, 1500, 1))
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def damaged():
    im = scene()
    d = ImageDraw.Draw(im)
    d.line([402, 305, 402, 555], fill=(250, 245, 235), width=12)
    d.ellipse([1095, 195, 1125, 225], fill=(20, 18, 15))
    return im


def fixtures(root):
    root.mkdir(parents=True, exist_ok=True)
    damaged().save(root / 'atelier-source.jpg', quality=97, subsampling=0)
    scene().crop((160, 200, 460, 600)).save(root / 'atelier-ref1.png')
    scene().crop((900, 200, 1220, 620)).save(root / 'atelier-ref2.jpg')
    exif = Image.Exif()
    exif.get_ifd(0x8825)[1] = 'N'
    exif[0x010E] = 'VI-TRI-BI-MAT'
    scene().resize((700, 500)).save(root / 'atelier-gps.jpg', exif=exif)
    scene().resize((1024, 640)).filter(ImageFilter.GaussianBlur(1)).save(root / 'atelier-result.png')
    (root / 'atelier-broken.png').write_bytes(b'khong phai anh')
    for f in ('C:/Windows/Fonts/tahoma.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if Path(f).exists():
            shutil.copy(f, root / 'atelier-font.ttf')
            break
    print('PASS atelier fixtures')


def arr(p, mode='RGB'):
    with Image.open(p) as im:
        im.load()
        return np.asarray(im.convert(mode)).astype(int)


def check(out):
    source = arr(out.parent / 'atelier-source.jpg')
    assert np.abs(arr(out / 'neutral.png') - source).max() <= 1, 'tham số 0 làm đổi ảnh'
    clean = np.asarray(scene()).astype(int)
    healed = arr(out / 'healed.png')
    for box in [(396, 305, 409, 555), (1095, 195, 1125, 225)]:
        x0, y0, x1, y1 = box
        was = np.abs(source[y0:y1, x0:x1] - clean[y0:y1, x0:x1]).mean()
        now = np.abs(healed[y0:y1, x0:x1] - clean[y0:y1, x0:x1]).mean()
        print(f'  vá {box}: sai lệch {was:.1f} -> {now:.1f}')
        assert now < was * .14
    assert np.abs(healed[700:, :] - source[700:, :]).max() <= 1, 'vá lan ra ngoài vùng'
    region = arr(out / 'region.png')
    inside, outside = region[720:880, 200:400], region[:600]
    assert np.abs(inside[..., 0] - inside[..., 2]).max() <= 2
    assert np.abs(outside - source[:600]).max() <= 1
    with Image.open(out / 'region.jpg') as im:
        assert im.size == (1500, 1100) and round(im.info['dpi'][0]) == 300
    held = arr(out / 'held.png')
    face = np.abs(held[330:430, 260:340] - source[330:430, 260:340])
    assert face.max() <= 1, 'vùng giữ mặt không trùng ảnh gốc'
    assert np.abs(held[800:1000, 700:900] - source[800:1000, 700:900]).mean() > 2
    assert Image.open(out / 'result-held.png').size == (1024, 640)
    for name in ('chatgpt', 'gemini', 'other'):
        with ZipFile(out / f'{name}.zip') as z:
            assert z.testzip() is None
            names = z.namelist()
            images = [n for n in names if n.startswith('anh/') and n[4].isdigit()]
            assert [n[4:6] for n in images] == ['01', '02', '03', '04', '05'], images
            meta = json.loads(z.read('yeu-cau.json'))
            assert [m['file'] for m in meta['images']] == images and meta['mask'] == 'anh/mask.png'
            assert meta['size'] == [1500, 1100]
            for n in images:
                data = z.read(n)
                assert b'VI-TRI-BI-MAT' not in data and not Image.open(io.BytesIO(data)).getexif()
            mask = np.asarray(Image.open(io.BytesIO(z.read('anh/mask.png'))).convert('L'))
            assert mask.shape == (1100, 1500) and mask[550, 675] == 255 and mask[100, 100] == 0
            assert .015 < (mask > 0).mean() < .025
            text = z.read('prompt-english.txt').decode('utf-8-sig')
            assert 'Person 2' in text and 'Lan' not in text
    sizes = [(1080, 1080)] * 4 + [(1080, 1080), (1080, 1350), (1080, 1350), (1080, 1920), (1640, 624), (2560, 1440), (1080, 1080), (1080, 1080)]
    for i, size in enumerate(sizes):
        with Image.open(out / f'sample-{i}.png') as im:
            assert im.size == size and round(im.info['dpi'][0]) == 300, (i, im.size)
            a = np.asarray(im.convert('RGBA'))
            corner = a[2, 2, 3]
            assert corner == (0 if i < 4 or i == 10 else 255), (i, corner)
    Image.MAX_IMAGE_PIXELS = None
    small = None
    for name, side in [('avatar-4k.png', 3840), ('avatar-8k.png', 7680)]:
        with Image.open(out / name) as im:
            assert im.size == (side, side)
            alpha = np.asarray(im.getchannel('A'))
            assert alpha[5, 5] == 0 and alpha[side // 2, side // 2] == 255
            assert abs((alpha > 127).mean() - np.pi / 4) < .002
            a = np.asarray(im.convert('RGBA').resize((960, 960), Image.BOX)).astype(int)
            if small is not None:
                assert np.abs(a - small).mean() < 1.2, '8K khác bố cục 4K'
            small = a
            # Chữ phải được dựng lại ở độ phân giải mới, không phóng từ bản nhỏ.
            band = np.asarray(im.convert('L').crop((side * 30 // 100, 0, side * 70 // 100, side * 12 // 100))).astype(int)
            step = np.abs(np.diff(band, axis=1)).max()
            print(f'  {name}: bước cạnh chữ lớn nhất {step}')
            assert step > 100
    with Image.open(out / 'avatar-4k.jpg') as im:
        assert im.size == (3840, 3840) and im.convert('RGB').getpixel((5, 5)) == (255, 255, 255)
    assert np.asarray(Image.open(out / 'avatar-square.png').getchannel('A')).min() == 255
    art = np.asarray(Image.open(out / 'avatar-art.png').getchannel('A'))
    assert art[540, 540] == 0 and art.max() == 255
    poem = np.asarray(Image.open(out / 'poem-clear.png').getchannel('A'))
    assert poem[300, 100] == 0 and (poem > 200).mean() < .35
    with Image.open(out / 'cover-8k.png') as im:
        assert im.size == (7680, 4320)
    free = np.asarray(Image.open(out / 'free.png').getchannel('A')) > 60
    assert free[:, 100:350].any() and free[:, 700:].any()
    print('PASS', out.name)


if sys.argv[1] == 'fixtures':
    fixtures(Path(sys.argv[2]))
else:
    for p in sys.argv[1:]:
        check(Path(p))
