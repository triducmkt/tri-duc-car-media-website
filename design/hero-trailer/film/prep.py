# Cân sáng cố định theo cả đoạn, làm mờ biển số bám theo xe, thay tin nhắn trên điện thoại. python prep.py <tên>
import cv2,numpy as np,subprocess as sp,sys
W3=np.float32([.0722,.7152,.2126]) # BGR
def rd(f):
    c=cv2.VideoCapture(f);o=[]
    while 1:
        k,x=c.read()
        if not k: return o
        o.append(x)
def params(im,mid,wb):
    a=cv2.resize(im,None,fx=.4,fy=.4,interpolation=cv2.INTER_AREA).astype(np.float32)/255
    m=a.reshape(-1,3).mean(0);G=(1+wb*(m.mean()/m-1)).astype(np.float32);y=(a*G)@W3;lo,hi=np.percentile(y,[.5,99.6]);hi=max(hi,.9)
    y=np.clip((y-lo*.8)/(hi-lo*.8),1e-4,1);return G,np.float32(lo*.8),np.float32(hi-lo*.8),float(np.clip(np.log(mid/255)/np.log(np.median(y)),.62,1.15))
def grade(im,P,black=.35,sat=1.06):
    G,lo,rg,g=P;a=np.clip((im.astype(np.float32)/255*G-lo)/rg,0,1.15);y=np.clip(a@W3,1e-4,1)
    s=cv2.resize(y,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA);m=cv2.resize(cv2.GaussianBlur(s,(0,0),max(im.shape)/45/8),(y.shape[1],y.shape[0]))
    n=cv2.pow(y,g);n=n+black*(1-m)**2*n*(1-n);n=np.where(n>.82,.82+(n-.82)*.72,n);a*=(n/y)[...,None];l=n[...,None]
    return (np.clip(l+(a-l)*sat,0,1)*255+.5).astype(np.uint8)
class Out:
    def __init__(s,n,w,h): s.s=(w,h);s.p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','13','-pix_fmt','yuv420p',f'clean/{n}.mp4'],stdin=sp.PIPE)
    def w(s,im): s.p.stdin.write((im if im.shape[1::-1]==s.s else cv2.resize(im,s.s,interpolation=cv2.INTER_AREA if im.shape[1]>s.s[0] else cv2.INTER_CUBIC)).tobytes())
    def end(s): s.p.stdin.close();s.p.wait()
def soft(im,mask,sig): # mask 0..1
    m=mask[...,None];return (im*(1-m)+cv2.GaussianBlur(im,(0,0),sig)*m).astype(np.uint8)
def track(F,ref,box,pad):
    """box (x0,y0,x1,y1) ở khung ref; trả về đa giác từng khung nhờ điểm đặc trưng quanh xe"""
    g=[cv2.cvtColor(x,cv2.COLOR_BGR2GRAY) for x in F];P={ref:np.float32([[box[0],box[1]],[box[2],box[1]],[box[2],box[3]],[box[0],box[3]]])};h,w=g[0].shape
    for d in (1,-1):
        i=ref
        while 0<=i+d<len(F):
            q=P[i];m=np.zeros((h,w),np.uint8);x0,y0=q.min(0)-pad;x1,y1=q.max(0)+pad;m[int(max(y0,0)):int(max(y1,0)),int(max(x0,0)):int(max(x1,0))]=255
            p=cv2.goodFeaturesToTrack(g[i],220,.01,6,mask=m);A=None
            if p is not None and len(p)>8:
                n,st,_=cv2.calcOpticalFlowPyrLK(g[i],g[i+d],p,None,winSize=(25,25),maxLevel=4);k=st[:,0]==1
                A,_=cv2.estimateAffinePartial2D(p[k],n[k],ransacReprojThreshold=1.5)
            P[i+d]=q if A is None else cv2.transform(q[None],A)[0].astype(np.float32);i+=d
    return P
def plate(im,q,grow=1.35):
    c=q.mean(0);q=c+(q-c)*grow;x0,y0=np.floor(q.min(0)-14).astype(int);x1,y1=np.ceil(q.max(0)+14).astype(int);h,w=im.shape[:2]
    x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,w),min(y1,h)
    if x1-x0<4 or y1-y0<4: return im
    r=im[y0:y1,x0:x1];m=np.zeros(r.shape[:2],np.float32);cv2.fillConvexPoly(m,(q-[x0,y0]).astype(np.int32),1.);m=cv2.GaussianBlur(m,(0,0),3)[...,None]
    k=max(6,(q[:,0].max()-q[:,0].min())*.12);im[y0:y1,x0:x1]=(r*(1-m)+cv2.GaussianBlur(r,(0,0),k)*m).astype(np.uint8);return im
def simple(n,mid,crop,size,ref=0,plates=(),**k):
    F=rd(f'seg/{n}.mp4');wb=k.pop('wb',.5);P=params(F[len(F)//2],mid,wb);T=[track(F,r,b,pd) for r,b,pd in plates];o=Out(n,*size);x0,y0,x1,y1=crop
    for i,f in enumerate(F):
        for t in T: f=plate(f,t[i])
        f=cv2.resize(f[y0:y1,x0:x1],size,interpolation=cv2.INTER_AREA);o.w(grade(f,P,**k))
    o.end();print(n,len(F))
def c1a():
    F=rd('seg/c1a.mp4');P=params(F[20],92,.4);h,w=F[0].shape[:2];m=np.zeros((h,w),np.float32);cv2.rectangle(m,(1835,1100),(2610,1262),1.,-1);m=cv2.GaussianBlur(m,(0,0),14)[1000:1360,1740:2700]
    a,b=Out('c1a_h',1920,1080),Out('c1a_v',1080,1920)
    for f in F:
        r=f[1000:1360,1740:2700];s=cv2.GaussianBlur(cv2.resize(r,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),12);s=cv2.resize(s,(960,360));f[1000:1360,1740:2700]=(r*(1-m[...,None])+s*m[...,None]).astype(np.uint8)
        r=f[540:720,1860:2560];q=np.zeros(r.shape[:2],np.float32);cv2.rectangle(q,(40,34),(650,150),1.,-1);q=cv2.GaussianBlur(q,(0,0),12)[...,None];s=cv2.resize(cv2.GaussianBlur(cv2.resize(cv2.medianBlur(cv2.resize(r,None,fx=.125,fy=.125,interpolation=cv2.INTER_AREA),9),None,fx=2,fy=2),(0,0),5),(700,180));f[540:720,1860:2560]=(r*(1-q)+s*q).astype(np.uint8)
        a.w(grade(cv2.resize(f[114:1820,227:3260],(1920,1080),interpolation=cv2.INTER_AREA),P,.2));b.w(grade(cv2.resize(f[114:1820,1803:2763],(1080,1920),interpolation=cv2.INTER_CUBIC),P,.2))
    a.end();b.end();print('c1a',len(F))
def c1b():
    from PIL import Image,ImageDraw,ImageFont
    F=rd('seg/c1b.mp4');R=cv2.imread('g/c1b.jpg');P=params(F[-1],56,.3);S=1100/980
    k=8;WW,HH=322,112;c=Image.new('RGBA',(WW*k,HH*k),(0,0,0,0));d=ImageDraw.Draw(c);d.rounded_rectangle((0,0,WW*k-1,HH*k-1),18*k,fill=(226,222,228,255))
    f_=lambda n,s:ImageFont.truetype('C:/Windows/Fonts/'+n,s*k)
    d.rounded_rectangle((14*k,13*k,34*k,33*k),5*k,fill=(1,92,224,255));d.text((42*k,11*k),'Nhân viên tiệm',font=f_('segoeuib.ttf',16),fill=(40,44,56,255));d.text((WW*k-50*k,12*k),'4:03',font=f_('segoeui.ttf',15),fill=(110,112,122,255))
    d.text((14*k,37*k),'Sếp ơi, khách hỏi',font=f_('segoeui.ttf',24),fill=(20,24,34,255));d.text((14*k,67*k),'giảm giá, em báo sao?',font=f_('segoeui.ttf',24),fill=(20,24,34,255))
    C=np.array(c)[...,[2,1,0,3]].astype(np.float32);C[...,:3]*=C[...,3:]/255
    th=np.deg2rad(-48.5);co,si=np.cos(th),np.sin(th);cx,cy=520+649/S,250+285/S  # xoay theo thông báo gốc trên máy
    s=1/(k*S);A=np.float64([[co*s,si*s,0],[-si*s,co*s,0],[0,0,1]]);u=A[:2,:2]@np.float64([WW*k/2,HH*k/2]);A[0,2]=cx-u[0];A[1,2]=cy-u[1]
    pol=np.float32([(178,430),(690,22),(775,26),(956,235),(954,290),(470,617),(285,617)])/S+[520,250];pol=pol.astype(np.float32)
    sf=cv2.SIFT_create(3000);G=lambda x:cv2.cvtColor(x,cv2.COLOR_BGR2GRAY);msk=np.full(R.shape[:2],255,np.uint8);cv2.fillConvexPoly(msk,pol.astype(np.int32),0)
    kr,dr=sf.detectAndCompute(G(R),msk);Hs=[]
    for f in F:
        q,dq=sf.detectAndCompute(G(f),None);mm=[a for a,b in cv2.BFMatcher().knnMatch(dr,dq,k=2) if a.distance<.7*b.distance]
        H,inl=cv2.findHomography(np.float32([kr[a.queryIdx].pt for a in mm]),np.float32([q[a.trainIdx].pt for a in mm]),cv2.RANSAC,2.);Hs.append(H/H[2,2])
    Hs=np.array(Hs);t=np.arange(len(F));Z=np.stack([np.polyval(np.polyfit(t,Hs[:,i,j],3),t) for i in range(3) for j in range(3)],1).reshape(-1,3,3)
    print('lech bam toi da px',max(np.abs(cv2.perspectiveTransform(pol[None],Z[i])-cv2.perspectiveTransform(pol[None],Hs[i])).max() for i in t))
    hh,ww=R.shape[:2];lum=[]
    for i,f in enumerate(F):
        p=cv2.perspectiveTransform(np.float32([[[1040,470],[1130,560]]]),Z[i])[0].astype(int);lum.append(G(f)[p[0,1]:p[1,1],p[0,0]:p[1,0]].mean())
    lum=np.array(lum);ramp=np.clip((lum-lum[0])/(lum[-1]-lum[0]),0,1);print(np.round(ramp[::4],2))
    a,b=Out('c1b_h',1920,1080),Out('c1b_v',1080,1920)
    for i,f in enumerate(F):
        m=np.ones((hh,ww),np.float32);cv2.fillConvexPoly(m,cv2.perspectiveTransform(pol[None],Z[i])[0].astype(np.int32),0.);f=soft(f,cv2.GaussianBlur(m,(0,0),3),9)
        for cx0,cy0,ll,ww_ in ((1156,453,110,21),(1181,315,42,17)): # xoá ngày tháng và tên nhà mạng tiếng Anh
            d1=np.float64([np.cos(np.deg2rad(48.5)),np.sin(np.deg2rad(48.5))]);d2=np.float64([-d1[1],d1[0]]);qq=np.float32([[cx0,cy0]+sx*d1*ll/2+sy*d2*ww_/2 for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))])
            qq=cv2.perspectiveTransform(qq[None],Z[i])[0];X0,Y0=(qq.min(0)-12).astype(int);X1,Y1=(qq.max(0)+12).astype(int);r=f[Y0:Y1,X0:X1].copy();mk=np.zeros(r.shape[:2],np.uint8);cv2.fillConvexPoly(mk,(qq-[X0,Y0]).astype(np.int32),255);f[Y0:Y1,X0:X1]=cv2.GaussianBlur(cv2.inpaint(r,mk,4,cv2.INPAINT_TELEA),(0,0),1.2)*(mk[...,None]>0)+r*(mk[...,None]==0)
        f=grade(f,P,.22,.92)
        for o,(x0,y0,x1,y1),(w,h) in ((a,(520,250,1500,801),(1920,1080)),(b,(720,0,1327,1080),(1080,1920))):
            K=np.float64([[w/(x1-x0),0,-x0*w/(x1-x0)],[0,h/(y1-y0),-y0*h/(y1-y0)],[0,0,1]]);im=cv2.warpPerspective(f,K,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
            M=K@Z[i]@A;e=cv2.warpPerspective(cv2.GaussianBlur(C,(0,0),1.6),M,(w,h),flags=cv2.INTER_AREA);al=e[...,3:]/255;q=min(1,ramp[i]*8);o.w((im*(1-al*q)+e[...,:3]*q*ramp[i]).clip(0,255).astype(np.uint8))
    a.end();b.end();print('c1b',len(F))
def c1c():
    F=rd('seg/c1c.mp4');P=params(F[25],165,.55);a,b=Out('c1c_h',1920,1080),Out('c1c_v',1080,1920)
    for f in F:
        a.w(grade(cv2.resize(f[40:1436,80:2561],(1920,1080),interpolation=cv2.INTER_AREA),P,.2,1.1));b.w(grade(cv2.resize(f[40:1436,955:1740],(1080,1920),interpolation=cv2.INTER_CUBIC),P,.2,1.1))
    a.end();b.end();print('c1c',len(F))
J={'c1a':c1a,'c1b':c1b,'c1c':c1c,'c2k':lambda:simple('c2k',142,(0,0,1000,1332),(1000,1332)),
 'c2a':lambda:simple('c2a',140,(90,420,900,1500),(810,1080),plates=[(63,(849,826,937,853),90)]),
 'c3a':lambda:simple('c3a',135,(0,0,1280,960),(1280,960)),'c3b':lambda:simple('c3b',135,(0,0,1280,960),(1280,960)),'c3c':lambda:simple('c3c',135,(0,0,1280,960),(1280,960)),
 'c5a':lambda:simple('c5a',138,(0,300,1440,1800),(1200,1250),plates=[(0,(435,1576,528,1601),90),(0,(1174,1537,1243,1577),90)]),
 'c5b':lambda:simple('c5b',138,(0,300,1440,1800),(1200,1250),plates=[(0,(-30,1456,58,1489),110),(0,(831,1411,905,1454),90)])}
for n in sys.argv[1:]: J[n]()
