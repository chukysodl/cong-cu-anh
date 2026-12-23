"""Generate synthetic fixtures, then verify the downloaded files independently."""
import io
import sys
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET
import cv2
import numpy as np
import pymupdf
from PIL import Image

corners=np.float32([[151,96],[938,152],[1009,677],[79,705]])
payloads=['Tủ hồ sơ 01','https://example.org/asset/02',
          'WIFI:T:WPA;S:Lop\\;4A;P:mat\\:khau\\,1;H:true;;',
          'BEGIN:VCARD\r\nVERSION:3.0\r\nN:Đỗ An;;;;\r\nFN:Đỗ An\r\nORG:Ban Mai\r\nTITLE:GV\r\nTEL;TYPE=CELL:0900000000\r\nEMAIL:an@example.org\r\nEND:VCARD',
          'tel:+84900000000','mailto:banmai@example.org']+[f'TB-{i:03}' for i in range(7,26)]


def fixtures(path):
    from openpyxl import Workbook
    path.mkdir(exist_ok=True,parents=True)
    wb=Workbook()
    s=wb.active
    s.title='Thời khóa biểu'
    s.append(['Lớp 4A'])
    s.append(['Buổi','Tiết','Thứ Hai','Thứ 3','T4','Thứ Năm','Thứ Sáu','Thứ Bảy'])
    s.append(['Sáng',1,'Toán','Tiếng Việt','Đọc sách','Toán','Toán','Ngoại khóa'])
    s.append([None,2,'Mỹ thuật',None,'Thể dục','Nhạc','Anh văn'])
    s.merge_cells('A3:A4')
    s.append(['Chiều',1,'Đạo đức','Tin học','Thể dục','Thể dục','Khoa học'])
    s=wb.create_sheet('Danh sách')
    s.append(['Mã HS','Họ và tên','Điểm','Ngày sinh'])
    for i in range(1,32):
        s.append([i,f'Đặng Thùy Dương {i}',i+40,'23/12'])
    s=wb.create_sheet('Dọc')
    s.append(['Thứ','Buổi','Tiết','Môn học'])
    s.append(['Thứ 2','Sáng','Tiết 1','Toán'])
    s.append(['Thứ 2','Chiều','Tiết 1','Tin'])
    s=wb.create_sheet('Ngang')
    s.append(['Thứ','Buổi','Tiết 1','Tiết 2'])
    s.append(['Thứ Ba','Sáng','Tiếng Anh','Tiếng Việt'])
    s.append(['Thứ Ba','Chiều','Tin học','Toán'])
    wb.save(path/'school.xlsx')
    wb=Workbook()
    s=wb.active
    s.append(['Loại','Mã','Tiêu đề','Nội dung','Chú thích','SSID','Mật khẩu','Mạng ẩn','Họ tên','Đơn vị','Chức vụ','Điện thoại','Email'])
    for i,value in enumerate(payloads):
        typ=['Văn bản','URL','WiFi','Danh thiếp','Điện thoại','Email'][i] if i<6 else 'Tài sản'
        row=[typ,f'Mã-{i+1:03}','Tủ <A> & B' if i==0 else typ,value if i<2 or i>=6 else '',f'Khu {i}']
        if i==2:
            row+=['Lop;4A','mat:khau,1','Có']
        if i==3:
            row+=[None]*3+['Đỗ An','Ban Mai','GV','0900000000','an@example.org']
        if i==4:
            row+=[None]*6+['+84 900 000 000']
        if i==5:
            row+=[None]*7+['banmai@example.org']
        s.append(row)
    wb.save(path/'qr.xlsx')
    # Known perspective transform, illumination gradient, ruled lines and registration marks.
    paper=np.zeros((540,856,3),np.uint8)
    paper[:]=np.linspace(159,250,856)[None,:,None]
    for y in [90,175,260,345,430]:
        cv2.line(paper,(120,y),(730,y),(20,20,20),6)
    for x,y,color in [(50,50,(10,20,238)),(806,490,(222,34,20))]:
        cv2.circle(paper,(x,y),23,color,-1)
    matrix=cv2.getPerspectiveTransform(np.float32([[0,0],[855,0],[855,539],[0,539]]),corners)
    front=cv2.warpPerspective(paper,matrix,(1100,820),borderValue=(52,44,43))
    cv2.imwrite(str(path/'front.png'),front)
    cv2.imwrite(str(path/'back.png'),cv2.flip(front,1))
    logo=np.full((80,80,3),255,np.uint8)
    cv2.circle(logo,(40,40),35,(45,95,239),-1)
    cv2.imwrite(str(path/'logo.png'),logo)
    print('PASS fixtures')


def pages(file,count,wide=False):
    with pymupdf.open(file) as doc:
        assert not doc.is_repaired and len(doc)==count,(file,len(doc))
        for p in doc:
            assert all(abs(x*25.4/72-y)<.01 for x,y in zip(p.rect[2:],(297,210) if wide else (210,297)))
            xref=p.get_images()[0][0]
            img=Image.open(io.BytesIO(doc.extract_image(xref)['image']))
            assert img.size==((3508,2480) if wide else (2480,3508))
            yield np.array(img)


def check_image(file,sz):
    with Image.open(file) as im:
        assert im.size==sz and abs(im.info['dpi'][0]-300)<1
        assert min(im.convert('L').getextrema())<90


def read_qr(rgb,expected):
    gray=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    detector=cv2.QRCodeDetector()
    for scale in [1,.75,1.5,.5]:
        value=detector.detectAndDecode(cv2.resize(gray,None,fx=scale,fy=scale,interpolation=cv2.INTER_NEAREST))[0]
        if value==expected:
            return
    raise AssertionError((value,expected))


def verify(path):
    files=list(path.glob('design-*.png'))
    assert len(files)==18
    for f in files:
        i=int(f.stem.split('-')[1])
        check_image(f,(3508,2480) if i in [0,1,3,4,5,10,13,17] else (2480,3508))
    check_image(path/'school.jpg',(3508,2480))
    for a in pages(path/'labels.pdf',4):
        assert a.std()>9
    print('PASS',path.name,'18 designs, 300 dpi, 31 pupils on 4 label pages')
    check_image(path/'flatten.png',(2480,3508))
    im=np.array(Image.open(path/'flatten.png').convert('RGB'))
    width,height=1011,638
    left=round((2480-width)/2)
    crop=im[round(877-height/2):round(877-height/2)+height,left:left+width]
    assert crop[59,59,0]>170 and crop[59,59,2]<90
    assert crop[-60,-60,2]>170 and crop[-60,-60,0]<90
    assert abs(int(crop[150,100,1])-int(crop[150,900,1]))<20
    for k in [90,175,260,345,430]:
        y=round(k*height/540)
        for x in [170,495,800]:
            assert np.min(crop[y-6:y+7,x])<90,(k,x)
    for a in pages(path/'scan.pdf',2):
        assert a.std()>5
    print('PASS',path.name,'paper correction, shadows, two faces and PDF')
    svg=ET.parse(path/'label.svg').getroot()
    assert 'Tủ <A> & B' in ''.join(svg.itertext())
    assert svg.find('.//{*}image').get('href').startswith('data:image/png;base64,')
    check_image(path/'label.png',(732,472))
    with ZipFile(path/'qr.zip') as z:
        assert len(z.namelist())==len(payloads) and z.testzip() is None
        for i,name in enumerate(z.namelist()):
            assert name==f'Mã-{i+1:03}.png'
            im=Image.open(io.BytesIO(z.read(name)))
            assert im.size==(732,472) and abs(im.info['dpi'][0]-300)<1
            read_qr(np.array(im.convert('RGB'))[:,:472],payloads[i])
    for page,a in enumerate(pages(path/'qr.pdf',2)):
        for j,value in enumerate(payloads[page*18:page*18+18]):
            x=118+(j%3)*756
            y=278+(j//3)*496
            read_qr(a[y:y+472,x:x+472],value)
    print('PASS',path.name,'OpenCV decoded 25 ZIP and 25 PDF codes with logo')
    for page,a in enumerate(pages(path/'hundred.pdf',6)):
        for j in range(min(18,100-18*page)):
            x=118+(j%3)*756
            y=278+(j//3)*496
            read_qr(a[y:y+472,x:x+472],f'Lớp 4A - {page*18+j+1}')
    print('PASS',path.name,'100 QR codes on six pages')


if __name__=='__main__':
    if sys.argv[1]=='fixtures':
        fixtures(Path(sys.argv[2]))
    else:
        for folder in sys.argv[1:]:
            verify(Path(folder))
