"""Check files produced offline by test-creative.cjs with Pillow and PyMuPDF."""
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

import pymupdf
from PIL import Image


def check_image(file, kind, size, dpi=True):
    with Image.open(file) as im:
        im.load()
        assert im.format == kind and im.size == size, (file, im.size, im.format)
        if dpi:
            assert all(abs(v - 300) < 0.01 for v in im.info["dpi"]), file
        return im.convert("RGB")


def gps(file):
    with Image.open(file) as im:
        return im.getexif().get_ifd(34853)


def check_pdf(file, count, width, height):
    with pymupdf.open(file) as pdf:
        assert not pdf.is_repaired and len(pdf) == count
        assert not pdf.embfile_count()
        for page in pdf:
            assert abs(page.rect.width - width * 72 / 25.4) < 0.14
            assert abs(page.rect.height - height * 72 / 25.4) < 0.14
            assert len(page.get_images()) == 1 and not page.get_text()
            assert not list(page.annots())
            assert page.get_pixmap(dpi=50).width > 300
        data = pdf.extract_image(pdf[0].get_images()[0][0])
        assert data["ext"] == "jpeg"
        return check_image(io.BytesIO(data["image"]), "JPEG",
                           (round(width * 300 / 25.4), round(height * 300 / 25.4)))


def check_mask(im, center):
    # The entire fictional magenta secret, including its edges, must be replaced.
    for i in range(-120, 121, 5):
        for j in range(-100, 101, 5):
            rgb = im.getpixel((center[0] + i, center[1] + j))
            assert max(abs(a-b) for a, b in zip(rgb, (22, 27, 42))) <= 4, rgb


def run(root):
    formats = {"A": (2480, 3508), "B": (3508, 2480), "S": (2400, 2400),
               "W": (3200, 1200), "F": (2460, 936), "Y": (2560, 1440)}
    sizes = "AASBASBSBBASSAWWBAFFYY"
    fingerprints = set()
    for i, code in enumerate(sizes):
        im = check_image(root / f"template-{i}.png", "PNG", formats[code])
        fingerprints.add(im.resize((32, 32)).tobytes())
    assert len(fingerprints) == 22
    check_pdf(root / "certificate.pdf", 1, 297, 210)
    project = json.loads((root / "design.json").read_text(encoding="utf-8"))
    assert any(o.get("value") == "Đặng Thùy Dương" for o in project["doc"]["layers"])
    assert len(project["images"]) == 1
    assert (root / "before.jpg").read_bytes() == (root / "after.jpg").read_bytes()
    poster = check_image(root / "after.jpg", "JPEG", formats["B"])
    rgb = poster.getpixel((2100, 1400))
    assert max(rgb) - min(rgb) < 3
    print("PASS", root.name, "22 posters, A4 certificate, project")

    with ZipFile(root / "batch.zip") as z:
        assert z.testzip() is None
        assert z.namelist() == ["Lớp Bốn_009.jpg", "Lớp Bốn_010.jpg"]
        for entry, dims in zip(z.infolist(), [(640, 475), (640, 427)]):
            assert entry.file_size <= 55 * 1024
            check_image(z.open(entry), "JPEG", dims)
            assert not gps(z.open(entry))
    assert gps(root / "kept.jpg") == gps(root / "source.jpg") != {}
    assert not gps(root / "removed.jpg")
    with ZipFile(root / "stamp.zip") as z:
        assert z.testzip() is None and len(z.namelist()) == 2
        for name in z.namelist():
            im = check_image(z.open(name), "PNG", (600, 300))
            assert im.getpixel((55, 55)) == (255, 112, 0)
    check_image(root / "tile.webp", "WEBP", (600, 300), dpi=False)
    assert (root / "tiny.jpg").stat().st_size <= 1024
    with ZipFile(root / "large.zip") as z:
        assert z.testzip() is None and z.namelist() == [
            "Ảnh lớn.webp", "Ảnh lớn (2).webp", "Ảnh lớn (3).webp"]
        for name in z.namelist():
            check_image(z.open(name), "WEBP", (600, 400), dpi=False)
    print("PASS ZIP, KB caps, cm, metadata, watermark, WebP, 24 MP sources")

    for suffix, kind in [("png", "PNG"), ("jpg", "JPEG")]:
        im = check_image(root / ("redacted." + suffix), kind, (1200, 800))
        check_mask(im, (600, 400))
        for y in (520, 608):
            assert im.getpixel((1000, y))[0] > 120
    im = check_image(root / "guide.jpg", "JPEG", (2480, 5205))
    check_mask(im, (1240, 1264))
    im = check_pdf(root / "guide.pdf", 2, 210, 297)
    check_mask(im, (1240, 1232))
    check_pdf(root / "guide-three.pdf", 1, 210, 297)
    print("PASS opaque masks, single, stitched and A4 one/two-page PDF")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: python verify-creative.py <creative-chrome> [creative-msedge]")
    for directory in sys.argv[1:]:
        run(Path(directory))
