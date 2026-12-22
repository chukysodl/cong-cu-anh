"""Check artifacts produced by test-studio.cjs, using Pillow and PyMuPDF."""
import sys
from pathlib import Path
from zipfile import ZipFile

import pymupdf
from PIL import Image


def check_image(file, size):
    with Image.open(file) as image:
        assert image.size == size, (file, image.size)
        assert all(abs(d - 300) < 0.01 for d in image.info["dpi"])
        image.load()


def check_disk(file, box):
    # The input fixtures have a yellow circle in the middle. Check its aspect
    # after the crop, ignoring minor JPEG colour differences at the edge.
    with Image.open(file) as image:
        rgb = image.convert("RGB")
        x, y, w, h = box
        cx, cy = x + w // 2, y + h // 2

        def yellow(a, b):
            r, g, blue = rgb.getpixel((a, b))
            return r > 215 and g > 180 and blue < 60

        width = sum(yellow(a, cy) for a in range(x, x + w))
        height = sum(yellow(cx, b) for b in range(y, y + h))
        assert width > 50 and abs(width - height) <= 3, (width, height)


def assert_person(rgb, person):
    expected = (30 + 50 * (person % 5), 30 + 60 * ((person // 5) % 4),
                30 + 90 * (person // 20))
    assert all(abs(a - b) <= 8 for a, b in zip(rgb, expected)), (person, rgb, expected)


def verify_large_batch(folder):
    with ZipFile(folder / "class.zip") as archive:
        assert archive.testzip() is None
        assert archive.namelist() == [f"Học sinh {i+1}.jpg" for i in range(60)]
        for i, name in enumerate(archive.namelist()):
            with Image.open(archive.open(name)) as im:
                assert im.size == (472, 709)
                assert im.info["dpi"] == (300, 300)
                assert_person(im.getpixel((48, 48)), i)
    for name, count in [("appendix.pdf", 1), ("class.pdf", 45)]:
        with pymupdf.open(folder / name) as pdf:
            assert not pdf.is_repaired
            assert len(pdf) == count
            for page in pdf:
                assert abs(page.rect.width - 210 * 72 / 25.4) < 0.01
                assert abs(page.rect.height - 297 * 72 / 25.4) < 0.01
                images = page.get_images()
                assert len(images) == 1 and images[0][2:4] == (2480, 3508)
                if name == "class.pdf":
                    pix = page.get_pixmap(dpi=72)
                    for j in range(16):
                        x = round((8 + 42 * (j % 4) + 5) * 72 / 25.4)
                        y = round((8 + 68 * (j // 4) + 5) * 72 / 25.4)
                        person = (page.number * 16 + j) // 12
                        assert_person(pix.pixel(x, y), person)
    print("PASS", folder.name, "A4 appendix, 60 portraits, 720 positions on 45 pages")


def verify(folder):
    verify_large_batch(folder)
    for name, size in [
        ("poster.png", (1920, 1080)),
        ("landscape.jpg", (1920, 1080)),
        ("square.png", (1600, 1600)),
        ("appendix.png", (2480, 3508)),
        ("appendix.jpg", (2480, 3508)),
        ("mobile.jpg", (2480, 3508)),
        ("batch.jpg", (2480, 3508)),
    ]:
        check_image(folder / name, size)
    check_disk(folder / "landscape.jpg", (954, 56, 910, 968))
    check_disk(folder / "square.png", (206, 211, 1188, 832))
    with ZipFile(folder / "portraits.zip") as archive:
        assert archive.testzip() is None
        assert archive.namelist() == [
            "Đỗ Hà.jpg", "Đỗ Hà (2).jpg", "Mai_An.jpg",
            "Ánh sáng.jpg", "Nguyễn Hồng.jpg",
        ]
        for name in archive.namelist():
            check_image(archive.open(name), (472, 709))
            check_disk(archive.open(name), (0, 0, 472, 709))
    with pymupdf.open(folder / "print.pdf") as pdf:
        assert len(pdf) == 4
        for page in pdf:
            assert abs(page.rect.width - 595.28) < 1
            assert abs(page.rect.height - 841.89) < 1
            assert len(page.get_images()) == 1
    print("PASS", folder.name, "7 images, 5 ZIP entries, 4 A4 pages")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("Usage: python verify-exports.py <studio-chrome> [studio-msedge]")
    for directory in sys.argv[1:]:
        verify(Path(directory))
