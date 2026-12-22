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


def verify(folder):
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
