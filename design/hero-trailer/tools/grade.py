# Cân sáng theo số đo: kéo trung vị về đích, nâng vùng tối, giữ vùng sáng không cháy, khử ám màu nhẹ
import sys,numpy as np
from PIL import Image,ImageFilter
def grade(im,mid=138,black=.35,sat=1.06,wb=.5):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255
    m=a.reshape(-1,3).mean(0);a=a*(1+wb*(m.mean()/m-1))
    y=a@np.float32([.2126,.7152,.0722]);lo,hi=np.percentile(y,[.5,99.6]);a=(a-lo*.8)/(max(hi,.9)-lo*.8);a=np.clip(a,0,1.15)
    y=np.clip(a@np.float32([.2126,.7152,.0722]),1e-4,1);g=np.clip(np.log(mid/255)/np.log(np.median(y)),.62,1.15)
    # vùng tối cục bộ được nâng nhiều hơn (mặt nạ mờ), vùng sáng nén vai
    mask=np.asarray(Image.fromarray((y*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(max(im.size)//45))).astype(np.float32)/255
    ny=y**g;ny=ny+black*(1-mask)**2*ny*(1-ny);ny=np.where(ny>.82,.82+(ny-.82)*.72,ny)
    a=a*(ny/y)[...,None];l=ny[...,None];a=l+(a-l)*sat
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
if __name__=='__main__':
    for f in sys.argv[1:]: grade(Image.open(f)).save(f[:-4]+'_g.jpg',quality=92)
