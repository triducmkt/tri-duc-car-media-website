# tách nền ảnh chân dung trên phông chuyển xám nhạt (không đổi khuôn mặt)
import numpy as np,cv2
a=cv2.imread('face/avatar.jpg').astype(np.float32);h,w=a.shape[:2]
L=np.median(a[:,5:60],1);R=np.median(a[:,-60:-5],1)
x=np.linspace(0,1,w)[None,:,None];bg=L[:,None]*(1-x)+R[:,None]*x
d=np.abs(a-bg).max(2)
sure=(d<9).astype(np.uint8);n,lab,st,_=cv2.connectedComponentsWithStats(sure,connectivity=4)
edge=set(np.unique(np.r_[lab[0],lab[:,0],lab[:,-1]]))-{0};out=np.isin(lab,list(edge))
near=cv2.dilate(out.astype(np.uint8),np.ones((9,9),np.uint8))>0
al=np.ones((h,w),np.float32);al[out]=0;band=near&~out;al[band]=np.clip((d[band]-6)/70,0,1)
al=cv2.GaussianBlur(al,(3,3),0)
A=np.maximum(al,1e-3)[...,None];fg=np.where(A>.02,(a-bg*(1-A))/A,a);fg=np.clip(fg,0,255)
o=np.dstack([fg,al*255]).astype(np.uint8)
ys,xs=np.where(al>.5);print(w,h,xs.min(),xs.max(),ys.min(),ys.max())
cut=o[max(ys.min()-6,0):,max(xs.min()-6,0):xs.max()+6]
cv2.imwrite('face/duc-vest.png',cut);print(cut.shape)
def on(c,s=700):
    k=cv2.resize(cut,None,fx=s/cut.shape[0],fy=s/cut.shape[0],interpolation=cv2.INTER_AREA).astype(np.float32);q=k[...,3:]/255;return (k[...,:3]*q+np.float32(c)*(1-q)).astype(np.uint8)
z=cut[0:760,500:1300].astype(np.float32);q=z[...,3:]/255
cv2.imwrite('sheets/cut.jpg',np.hstack([on((250,180,110)),on((255,255,255)),cv2.resize((z[...,:3]*q+np.float32((250,180,110))*(1-q)).astype(np.uint8),(737,700))]))
