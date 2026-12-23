"""Create synthetic .xlsx source sheets and verify actual downloaded files."""
import csv
import datetime
import io
import json
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile

import pymupdf
from PIL import Image


def fixtures(folder):
    from openpyxl import Workbook
    folder.mkdir(exist_ok=True, parents=True)
    wb = Workbook()
    ws = wb.active
    ws.title = 'Chọn trang'
    ws.append(['Họ tên', 'Mã HS'])
    ws.append(['Bạn mẫu', 'HS02'])
    ws = wb.create_sheet('Nhân sự')
    ws.append(['Mã nhân viên', 'Đơn vị', 'HỌ VÀ TÊN', 'Chức vụ', 'Ngày cấp'])
    ws.append([7, 'Đơn vị mẫu', 'Nguyễn Trần Lê Thị Hoàng Minh Ánh Dương', 'Khách mời',
               datetime.date(2026, 12, 23)])
    ws['A2'].number_format = '0000'
    ws.append(['NV08', None, 'Đỗ Bình', 'Đại biểu'])
    ws.append(['NV09', None, None, 'Đại biểu'])
    wb.save(folder / 'staff.xlsx')
    # Also exercise shared strings and sparse rows, as written by Excel.
    with ZipFile(folder / 'staff.xlsx') as source, ZipFile(folder / 'shared.xlsx', 'w') as out:
        for f in source.namelist():
            b = source.read(f)
            if f.endswith('sheet1.xml'):
                b = b.replace(b't="inlineStr"><is><t>HS02</t></is>', b't="s"><v>0</v>')
                assert b't="s"' in b
            out.writestr(f, b)
        out.writestr('xl/sharedStrings.xml', '<sst><si><r><t>HS</t></r><r><t>02</t></r></si></sst>')
    print('PASS .xlsx fixtures')


def check_pdf(path, n, mm, px):
    with pymupdf.open(path) as doc:
        assert len(doc) == n
        for page in doc:
            assert all(abs(a*25.4/72-b) < .01 for a,b in zip(page.rect[2:], mm))
            images = page.get_images()
            assert len(images)==1 and images[0][2:4] == px
            assert page.get_pixmap(matrix=pymupdf.Matrix(.25,.25)).is_unicolor is False


def verify(folder):
    text=(folder/'prompts.txt').read_text('utf-8-sig')
    assert 'Tiếng Việt' in text and 'English' in text and text.count('72') == 2
    for ext in ('jpg','png'):
        with Image.open(folder/('edited.'+ext)) as im:
            assert im.size==(480,480) and abs(im.info['dpi'][0]-300)<1
            assert im.getextrema()[1][1]>150
    layers=json.loads((folder/'map.json').read_text('utf8'))['items']
    assert layers[0]['locked'] and layers[0]['type']=='background'
    assert any(o['type']=='gate' for o in layers)
    svg=ET.parse(folder/'map.svg').getroot()
    assert svg.attrib['width']=='297mm' and not svg.findall('.//{*}pattern')
    assert svg.find('.//{*}image').get('href').startswith('data:image/png;base64,')
    assert 'CỔNG CHÍNH' in ''.join(svg.itertext())
    assert any('Q ' in o.get('d','') for o in svg.findall('.//{*}path'))
    with Image.open(folder/'map.png') as im:
        assert im.size==(3508,2480) and abs(im.info['dpi'][0]-300)<1
        assert im.convert('RGB').getpixel((1754,350))[1]>150
        assert im.convert('RGB').getpixel((1754,350))[0]<220
    check_pdf(folder/'A4.pdf',1,(297,210),(3508,2480))
    check_pdf(folder/'A3.pdf',1,(420,297),(4961,3508))
    print('PASS',folder.name,'TXT, PNG, JPG, SVG, JSON and A3/A4 PDF')
    with (folder/'sample.csv').open(encoding='utf-8-sig',newline='') as src:
        rows=list(csv.reader(src))[1:]
    assert len(rows)==100 and len({r[0] for r in rows})==100
    check_pdf(folder/'cards.pdf',100,(86,54),(1016,638))
    check_pdf(folder/'packed.pdf',10,(210,297),(2480,3508))
    with pymupdf.open(folder/'packed.pdf') as doc:
        for page in doc:
            data = doc.extract_image(page.get_images()[0][0])['image']
            with Image.open(io.BytesIO(data)) as sheet:
                for i in range(10):
                    rgb=sheet.getpixel((212+i%2*1040+32,111+i//2*662+32))
                    assert rgb[0]<60 and rgb[1]>65, rgb
    with ZipFile(folder/'cards.zip') as z, pymupdf.open(folder/'cards.pdf') as doc:
        assert z.testzip() is None and len(z.namelist())==100
        for row,page,name in zip(rows,doc,z.namelist()):
            assert name==row[0]+' - '+row[1]+'.jpg'
            jpg=z.read(name)
            assert doc.extract_image(page.get_images()[0][0])['image']==jpg
            with Image.open(io.BytesIO(jpg)) as im:
                assert im.size==(1016,638) and im.info['dpi']==(300,300)
                im.load()
    with ZipFile(folder/'staff.zip') as z:
        assert z.testzip() is None and len(z.namelist())==2
        assert z.namelist()[0].startswith('0007 - Nguyễn')
        with Image.open(io.BytesIO(z.read(z.namelist()[0]))) as im:
            assert im.size==(1063,1417)
            assert im.getpixel((460,590))[1]>160
    print('PASS',folder.name,'100 CSV rows, all 100 PDF pages match ZIP, mapped employee photos')


if __name__=='__main__':
    if sys.argv[1]=='fixtures':
        fixtures(Path(sys.argv[2]))
    else:
        for arg in sys.argv[1:]:
            verify(Path(arg))
