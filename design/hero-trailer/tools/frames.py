import sys;sys.path.insert(0,'.')
from grade import grade
from PIL import Image,ImageFilter
import numpy as np
O='D:/My Agents/Projects/Website Tri Duc Car Media/design/hero-trailer/board/img/'
def st(im): 
    y=np.asarray(im.convert('L')).astype(float);return '%d tb, toi %.1f, chay %.1f'%(y.mean(),(y<16).mean()*100,(y>245).mean()*100)
B={'c1a':[(960,575,1380,668)]}
def go(src,n,box,w,**k):
    im=Image.open(f'g/{src}.jpg');g=grade(im,**k)
    for q in B.get(src,[]):
        for z in (im,g): z.paste(z.crop(q).filter(ImageFilter.GaussianBlur(14)),q[:2])
    print(n,st(im),'->',st(g))
    b=Image.blend
    im.crop(box).resize((w//2,(box[3]-box[1])*(w//2)//(box[2]-box[0]))).save(O+n+'-goc.jpg',quality=80)
    c=g.crop(box);c.resize((w,(box[3]-box[1])*w//(box[2]-box[0])),Image.LANCZOS).save(O+n+'.jpg',quality=86);return g
# cáº£nh 1 giá»¯ tÃ´ng tá»i cÃ³ chá»§ ÄÃ­ch, chá» má» vÃ¹ng tá»i vá»«a Äá»§ tháº¥y chi tiáº¿t
go('c1a','dt-reo',(120,60,1720,960),1100,mid=92,black=.2,wb=.4)
go('c1b','dt-sang',(520,250,1500,801),1100,mid=56,black=.22,wb=.3,sat=.92)
go('c1c','vp-rong',(80,40,2560,1436),1600,mid=165,black=.2,wb=.55,sat=1.1)
go('c2k3','tu-van',(0,430,1080,1870),810,mid=142)
go('c2a','ap-vao',(90,420,900,1500),720,mid=140)
go('c3','lam-viec',(860,20,1920,815),960,mid=135)
# thay tin nhắn ngân hàng tiếng Anh trên màn hình bằng tin của tiệm (dựng thật: bám theo khung máy)
from PIL import ImageDraw,ImageFont
f=O+'dt-sang.jpg';im=Image.open(f).convert('RGB')
m=Image.new('L',im.size,255);ImageDraw.Draw(m).polygon([(178,430),(690,22),(775,26),(956,235),(954,290),(470,617),(285,617)],fill=0);im=Image.composite(im.filter(ImageFilter.GaussianBlur(9)),im,m.filter(ImageFilter.GaussianBlur(3)))
k=4;W,H=322,112
c=Image.new('RGBA',(W*k,H*k),(0,0,0,0));d=ImageDraw.Draw(c);d.rounded_rectangle((0,0,W*k-1,H*k-1),18*k,fill=(232,228,232,255))
F=lambda n,s:ImageFont.truetype('C:/Windows/Fonts/'+n,s*k)
d.rounded_rectangle((14*k,13*k,34*k,33*k),5*k,fill=(1,92,224,255));d.text((42*k,11*k),'Nhân viên tiệm',font=F('segoeuib.ttf',16),fill=(40,44,56,255));d.text((W*k-50*k,12*k),'4:03',font=F('segoeui.ttf',15),fill=(110,112,122,255))
d.text((14*k,37*k),'Sếp ơi, khách hỏi',font=F('segoeui.ttf',24),fill=(20,24,34,255));d.text((14*k,67*k),'giảm giá, em báo sao?',font=F('segoeui.ttf',24),fill=(20,24,34,255))
r=c.rotate(-48.5,expand=True,resample=Image.BICUBIC);r=r.resize((r.width//k,r.height//k),Image.LANCZOS)
im.paste(r,(649-r.width//2,285-r.height//2),r);im.save(f,quality=88)
