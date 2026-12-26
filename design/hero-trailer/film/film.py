# Trailer "30 ngày vắng chủ" — dựng bằng Cinetic (Skia). Toạ độ theo khung thiết kế 1920x1080 (h) và 1080x1920 (v)
import sys,math,functools,numpy as np,cv2,skia as sk,re
CIN=__import__('os').environ.get('CINETIC','D:/My Agents/Tools/cinetic/skills/cinetic-studio/scripts');sys.path.insert(0,CIN)
from lettering import shape
FPS=30;DUR=30.0
INK=0xff0b1220;MUT=0xff4b5568;B5=0xff4285f4;B6=0xff2f6fe0;B8=0xff015ce0;LEAF=0xff17a85a;OKC=0xff0f7a40;WHITE=0xffffffff
F=lambda n:f'fonts/{n}.ttf'
SER,BLK,SCR,S5,S6,S7,S8=F('Playfair-700'),F('PlayfairDisplay-Black'),F('GreatVibes-Regular'),*(F(f'Commissioner-{w}') for w in(500,600,700,800))
def cl(x): return 0. if x<0 else 1. if x>1 else float(x)
def ph(t,a,d): return cl((t-a)/d)
def out(p,k=4): return 1-(1-cl(p))**k
def io(p): p=cl(p);return p*p*p*(p*(p*6-15)+10)
def back(p,s=1.5): p=cl(p)-1;return 1+(s+1)*p**3+s*p*p
def mix(a,b,p): return a+(b-a)*p
def P(c=INK,a=1.,**k):
    p=sk.Paint(AntiAlias=True,Color=c,**k);p.setAlphaf(sk.Color4f(c).fA*cl(a));return p
def ln(c,f,s,size,x,y,col=INK,al=0.,a=1.,tr=0.,paint=None,mid=False):
    """một dòng chữ; x,y: chân chữ; al 0 trái .5 giữa 1 phải"""
    q=shape(f,s,tracking=tr).place(size,x,y,align=al,center_ink=mid);c.drawPath(q.path,paint or P(col,a));return q
def rise(c,f,s,size,x,y,t,t0,col=INK,al=0.,tr=0.,step=.07,d=.5,shadow=False):
    """câu hiện theo từng chữ: trượt lên trong khe, nét ngay khi tới"""
    L=shape(f,s,tracking=tr);X=x-al*L.width(size);w=0
    for k,m in enumerate(re.finditer(r'\S+',s)):
        q=out(ph(t,t0+k*step,d),4)
        if q<=0: continue
        off=L.width(size) and shape(f,s[:m.start()]+'.',tracking=tr).width(size)-shape(f,'.',tracking=tr).width(size)
        g=shape(f,m[0],tracking=tr).place(size,X+off,y+(1-q)*size*.42).path
        if shadow: c.drawPath(g,P(0xff000000,.5*q,MaskFilter=sk.MaskFilter.MakeBlur(sk.kNormal_BlurStyle,size*.16)))
        c.drawPath(g,P(col,min(1,q*1.6)))
def grad(p0,p1,cs,pos=None): return sk.GradientShader.MakeLinear([sk.Point(*p0),sk.Point(*p1)],cs,pos)
def rr(x,y,w,h,r): return sk.RRect.MakeRectXY(sk.Rect.MakeXYWH(x,y,w,h),r,r)
def shadow(c,R,dy,blur,a,col=INK):
    r=sk.RRect.MakeRectXY(R.rect().makeOffset(0,dy),R.radii(sk.RRect.kUpperLeft_Corner).x(),R.radii(sk.RRect.kUpperLeft_Corner).y());c.drawRRect(r,P(col,a,MaskFilter=sk.MaskFilter.MakeBlur(sk.kNormal_BlurStyle,blur)))
def chat_icon():
    p=sk.Path();p.moveTo(7.9,20);p.arcTo(9,9,0,sk.Path.ArcSize.kLarge_ArcSize,sk.PathDirection.kCCW,4,16.1);p.lineTo(2,22);p.close();return p
def layer(c,a): c.saveLayerAlpha(None,int(round(255*cl(a))))
SM=sk.SamplingOptions(sk.FilterMode.kLinear,sk.MipmapMode.kLinear)
class Clip:
    def __init__(s,n,scale=1.): s.c=cv2.VideoCapture(f'clean/{n}.mp4');s.n=int(s.c.get(7));s.i=-1;s.im=None;s.k=scale
    def at(s,t):
        i=min(max(int(t*30+1e-6),0),s.n-1)
        if i<s.i or i>s.i+40: s.c.set(1,i);s.i=i-1
        while s.i<i:
            ok,f=s.c.read()
            if not ok: break
            s.i+=1;s.raw=f;s.im=None
        if s.im is None:
            f=s.raw
            if s.k<1: f=cv2.resize(f,None,fx=s.k,fy=s.k,interpolation=cv2.INTER_AREA)
            s.im=sk.Image.fromarray(cv2.cvtColor(f,cv2.COLOR_BGR2RGBA),colorType=sk.kRGBA_8888_ColorType)
        return s.im
def cover(c,im,x,y,w,h,z=1.,fx=.5,fy=.5,a=1.):
    iw,ih=im.width(),im.height();s=max(w/iw,h/ih)*z;sw,sh=w/s,h/s;c.drawImageRect(im,sk.Rect.MakeXYWH((iw-sw)*fx,(ih-sh)*fy,sw,sh),sk.Rect.MakeXYWH(x,y,w,h),SM,P(WHITE,a))
def png(f): 
    a=cv2.imread(f,-1);return sk.Image.fromarray(cv2.cvtColor(a,cv2.COLOR_BGRA2RGBA),colorType=sk.kRGBA_8888_ColorType).withDefaultMipmaps()
class Film:
    def __init__(s,kind='h',k=1.):
        s.v=kind=='v';s.W,s.H=(1080,1920) if s.v else (1920,1080);s.k=k;s.w,s.h=round(s.W*k)//2*2,round(s.H*k)//2*2;s.surf=sk.Surface(s.w,s.h)
        q=min(1.,k*1.25);S='_v' if s.v else '_h';s.cl={n:Clip(n+(S if n[:2]=='c1' else ''),q) for n in('c1a','c1b','c1c','c2a','c2k','c3a','c3b','c3c','c5a','c5s')}
        s.vest=png('assets/duc-vest.png');s.svg={n:sk.SVGDOM.MakeFromStream(sk.MemoryStream(open(f'assets/{n}.svg','rb').read())) for n in('logo','qr')};s.bg=s._bg()
    def _bg(s):
        o=sk.Surface(s.w,s.h);c=o.getCanvas();c.scale(s.k,s.k);c.clear(WHITE)
        for x,y,rx,ry,col in((.12,.18,.42,.55,0xffe6eeff),(.88,.14,.38,.5,0xffeee8ff),(.78,.88,.40,.5,0xfffdeaf2),(.22,.92,.35,.45,0xffeaf1fe)):
            c.save();c.translate(x*s.W,y*s.H);c.scale(rx*s.W,ry*s.H);c.drawCircle(0,0,1,sk.Paint(Shader=sk.GradientShader.MakeRadial(sk.Point(0,0),1,[col,col&0xffffff],[0,.72]),Dither=True));c.restore()
        return o.makeImageSnapshot()
    def ground(s,c): c.save();c.resetMatrix();c.drawImage(s.bg,0,0);c.restore()
    def draw_svg(s,c,n,x,y,w,h,vw,vh,a=1.):
        layer(c,cl(a)) if a<1 else c.save();c.translate(x,y);d=s.svg[n];d.setContainerSize(sk.Size(w,h));d.render(c);c.restore()
    def card(s,c,im,x,y,w,h,rot=0.,z=1.,fx=.5,fy=.5,sc=1.):
        """ảnh trong khung thẻ trắng"""
        pd=9 if not s.v else 12;r=40 if not s.v else 54;c.save();c.translate(x+w/2,y+h/2);c.rotate(rot);c.scale(sc,sc);c.translate(-w/2,-h/2);R=rr(0,0,w,h,r);shadow(c,R,30,34,.20);shadow(c,R,3,4,.07);c.drawRRect(R,P(WHITE))
        c.clipRRect(rr(pd,pd,w-2*pd,h-2*pd,r-pd),True);cover(c,im,pd,pd,w-2*pd,h-2*pd,z,fx,fy);c.restore()
    def bubw(s,txt,size,ok=False): 
        return shape(S6,txt).width(size)+(size*1.0+shape(S6,'Đã xử lý').width(size)+size*1.3 if ok else 0)
    def bub(s,c,txt,x,y,t,t0,size,tone=INK,okp=0.,okw=False,shake=0.,a=1.,sc=1.,out_=None):
        """tin nhắn bật ra; okp: tiến độ 'Đã xử lý'"""
        q=back(ph(t,t0,.34),1.7)
        if ph(t,t0,.34)<=0 or a<=0: return
        px,py=size*.9,size*.62;w=s.bubw(txt,size)+2*px+(io(okp)*(s.bubw(txt,size,True)-s.bubw(txt,size)) if okw else 0);h=size*1.3+2*py;c.save();c.translate(x+shake,y);k=mix(.6,1,q)*sc;c.scale(k,k);R=sk.RRect();r=size*1.0
        R.setRectRadii(sk.Rect.MakeWH(w,h),[sk.Point(r*.32,r*.32)]+[sk.Point(r,r)]*3);aa=min(1,ph(t,t0,.12)*1.)*a
        layer(c,aa) if aa<1 else c.save();shadow(c,R,size*.5,size*.55,.2);c.drawRRect(R,P(WHITE));base=py+size*1.0;ln(c,S6,txt,size,px,base,tone)
        if okw and okp>0:
            X=px+s.bubw(txt,size)+size*.55;kx=back(ph(okp,.35,.65),2.2);yy=h/2;c.save();c.translate(X+size*.45,yy);c.scale(max(kx,.001),max(kx,.001));p=sk.Path();p.moveTo(-size*.36,size*.02);p.lineTo(-size*.1,size*.28);p.lineTo(size*.4,-size*.3);c.drawPath(p,P(OKC,1,Style=sk.Paint.kStroke_Style,StrokeWidth=size*.15,StrokeCap=sk.Paint.kRound_Cap,StrokeJoin=sk.Paint.kRound_Join));c.restore()
            ln(c,S6,'Đã xử lý',size,X+size*1.25,base,OKC,a=ph(okp,.45,.4))
        c.restore();c.restore()
    # ---------- các cảnh ----------
    MSG=('Sếp ơi, khách hỏi giảm giá','Sếp ơi, hết hàng rồi','Sếp ơi, khách đợi lâu quá')
    SH=('Khách hỏi giảm giá','Hết hàng','Khách đợi lâu')
    def bpos(s): return [(1375,640),(1455,772),(1330,904)] if not s.v else [(86,1100),(330,1250),(130,1400)]
    def s1(s,c,t):
        n,t0,z=('c1a',0,1.) if t<1.3 else('c1b',1.3,1.) if t<2.7 else('c1c',2.7,1.)
        lt=t-t0;off={'c1a':0,'c1b':.12,'c1c':.15}[n];buz=0
        if n=='c1a': buz=math.sin(t*2*math.pi*13)*(2.4 if (t%.65)<.42 else 0)
        im=s.cl[n].at(lt+off);z=1.02+{'c1a':.05*lt,'c1b':.06*lt,'c1c':.10*(1-out(lt/1.3,3))+.015}[n];c.save();c.translate(buz,0);cover(c,im,0,0,s.W,s.H,z);c.restore()
        # lớp tối dưới chữ
        if n!='c1c': g=grad((0,s.H),(s.W*.62,s.H*.25),[0xe60b1220,0x590b1220,0x000b1220],[0,.55,1]) if not s.v else grad((0,0),(0,s.H*.5),[0xc80b1220,0x000b1220])
        else: g=grad((0,s.H),(s.W*.5,s.H*.2),[0xeb0b1220,0x730b1220,0x000b1220],[0,.5,1]) if not s.v else grad((0,0),(0,s.H*.46),[0xd90b1220,0x000b1220])
        c.drawPaint(sk.Paint(Shader=g,Dither=True))
        if not s.v: A=((110,740),(110,868),108,0)
        else: A=((540,330),(540,462),112,.5)
        rise(c,SER,'Vắng bạn,',A[2],*A[0],t,.42,WHITE,A[3],step=.12,shadow=True);rise(c,SER,'tiệm còn chạy?',A[2],*A[1],t,1.62,WHITE,A[3],step=.13,shadow=True)
        z=34 if not s.v else 46
        for i,((x,y),q) in enumerate(zip(s.bpos(),(.22,1.5,2.78))):
            sh=math.sin((t-q)*80)*7*math.exp(-(t-q)*9) if t>q else 0;s.bub(c,s.MSG[i],x,y,t,q,z,shake=sh)
    def s2(s,c,t):
        s.ground(c);t-=4;u=out(ph(t,0,.5),5);u2=out(ph(t,1.55,.55),5);ex=io(ph(t,4.55,.45))
        a=s.cl['c2a'].at(t*.98);k=s.cl['c2k'].at(max(0,t-1.2)*1.05+.35)
        if not s.v:
            # thẻ 1 mở lớn rồi nhường chỗ
            w=mix(660,365,u2);h=w*1.33 if u2<1 else 486;x=mix(1090,770,u2);y=mix(100,184+90,u2)
            s.card(c,a,x,y+(1-u)*1000+ex*950,w,w*1.333,mix(2,-3,u2),1+.012*t);x2=1172
            if u2>0: s.card(c,k,x2+(1-u2)*900-ex*0,108,652,866,mix(6,1.5,u2),1.02+.012*t,sc=1)
            rise(c,SER,'Bắt đầu từ',104,115,430,t,.3);rise(c,SER,'chính tiệm',104,115,556,t,.75);rise(c,SER,'của bạn',104,115,682,t,1.15)
            q=ph(t,.1,.4);ln(c,S6,'Tăng Trí Đức',37,118,790+(1-out(q))*20,MUT,a=q)
        else:
            w=mix(800,430,u2);x=mix(140,46,u2);y=mix(560,500,u2);s.card(c,a,x-ex*620,y+(1-u)*1500,w,w*1.333,mix(2,-4,u2),1+.012*t)
            if u2>0: s.card(c,k,306+(1-u2)*950,720,726,966,mix(6,1.5,u2),1.02+.012*t)
            rise(c,SER,'Bắt đầu từ',116,540,262,t,.3,al=.5);rise(c,SER,'chính tiệm của bạn',100,540,392,t,.75,al=.5);q=ph(t,.1,.4)
    ROLE=(('Marketing','Kéo khách tới'),('Sales','Chốt khách'),('CSKH','Khách quay lại'))
    T3=(9.2,11.2,12.95)
    def s3(s,c,t):
        s.ground(c);n=0 if t<11.1 else 1 if t<12.85 else 2 if t<14.75 else 3;o=io(ph(t,16.55,.45))
        nm,t0,off,z,fx,fy=(('c3a',9,1.5,1.12,.6,.45),('c3b',11.1,.1,1.42,.35,.95),('c3c',12.85,1.15,1.42,.8,.75),('c3a',14.75,0,1.,.5,.5))[n];im=s.cl[nm].at(t-t0+off)
        e=out(ph(t,9,.5),5);kz=z+.02*(t-t0)+.07*(1-out((t-t0)/.4,3))
        if not s.v: B=(96,150,860,780)
        else: B=(65,420,950,690)
        s.card(c,im,B[0]-o*1100,B[1]+(1-e)*0,B[2],B[3],mix(-1.2,0,out(ph(t,9,.8))),kz,fx,fy,mix(.94,1,e))
        for i,(a,b) in enumerate(s.ROLE):
            T=s.T3[i]
            if not s.v: x,y,w,h=1040,176+i*0+[0,188,376][i],760,164
            else: x,y,w,h=65,[1180,1366,1552][i],950,162
            # tin nhắn của cảnh 1 bay vào rồi mở thành thẻ
            u=out(ph(t,T-.28,.42),5)
            if u<=0: continue
            g=io(ph(t,16.45+i*.06,.42));lit=1-ph(t,(s.T3+(14.7,))[i+1]-.1,.35) if i<3 else 0;lit=max(lit,ph(t,14.75,.3)) 
            sx=(1-u)*(700 if i%2==0 else 500);yy=mix(y+(1-u)*260,s.H/2-h/2,g);ww=w
            c.save();c.translate(x+sx,yy);c.translate(w/2,h/2);r=(1-u)*9;c.rotate(r);kk=mix(.55,1,u)*mix(1,.35,g);c.scale(kk,kk);c.translate(-w/2,-h/2);aa=min(1,u*2)*(1-ph(g,.55,.45));layer(c,aa) if aa<1 else c.save()
            R=rr(0,0,ww,h,36);shadow(c,R,22,26,.10+.10*lit,B8 if lit>.5 else INK);c.drawRRect(R,P(WHITE));c.save();c.clipRRect(R,True);c.drawRect(sk.Rect.MakeWH(9,h),P(B5,.35+.65*lit));c.restore()
            ln(c,S7,a,56,48,h/2+20,B8);bw=shape(S7,a).width(56)
            ln(c,S6,b,38 if not s.v else 47,w-44,h/2+(13 if not s.v else 16),INK,al=1.,a=out(ph(t,T+.12,.35)));c.restore();c.restore()
        if not s.v:
            rise(c,SER,'Có quy trình,',80,1040,838-g_(t)*0,t,14.8);rise(c,SER,'có người làm',80,1040,936,t,15.65)
        else: rise(c,SER,'Có quy trình,',104,540,220,t,14.8,al=.5);rise(c,SER,'có người làm',104,540,346,t,15.65,al=.5)
    def big(s,c,n,x,y,size,frac=0.,col=INK,a=1.,al=.5):
        ln(c,S8,str(n),size,x,y,col,al,a,-.02)
    def s4(s,c,t):
        s.ground(c);u=t-17
        # đếm 1..30, giây 20,4 dừng hẳn
        p=ph(u,.15,3.2);n=1+int(29*(p**1.0)*.9999+1e-6) if p<1 else 30;fr=(29*p)%1 if p<1 else 0;hit=math.exp(-max(0,u-3.35)*9) if p>=1 else 0
        X,Y,Z=(500,720,500) if not s.v else (540,930,520);f=S8
        c.save();c.translate(X,Y-Z*.36);k=1+.05*hit+.015*(1-fr)*(p<1);c.scale(k,k);c.translate(-X,-(Y-Z*.36));cw=Z*.62;c.save();hh=Z*.98;c.clipRect(sk.Rect.MakeLTRB(0,Y-Z*.86,s.W,Y+Z*.13),True)
        for d,(cur,nxt) in enumerate(((n//10,(n+1)//10),(n%10,(n+1)%10))):
            xx=X+(d-.5)*cw;e=io(ph(fr,.45,.55)) if p<1 else 0
            if n<10 and d==0: xx=X;continue
            if n<10: xx=X
            if cur==nxt: e=0
            q=ln(c,f,str(cur),Z,xx,Y-e*hh*.9,INK,.5)
            if e: ln(c,f,str(nxt),Z,xx,Y+(1-e)*hh*.9,INK,.5)
        c.restore();c.restore();e=out(ph(u,.05,.4))
        ln(c,SER,'Vắng',88 if not s.v else 112,X,Y-Z*.86-34+(1-e)*30,INK,.5,e);ln(c,SER,'ngày',88 if not s.v else 112,X,Y+Z*.13+(100 if not s.v else 112)+(1-e)*30,INK,.5,e)
        z=36 if not s.v else 46;pos=[(990,270),(990,450),(990,630)] if not s.v else [(150,1230),(150,1386),(150,1542)]
        for i,(x,y) in enumerate(pos):
            s.bub(c,s.SH[i],x,y,t,17.05+i*.12,z*1.18,okw=True,okp=ph(u,.9+i*.8,.45))
    def s5(s,c,t):
        s.ground(c);u=t-21;im=s.cl['c5a'].at(u) if u<2.35 else s.cl['c5s'].at(u-2.35);e=out(ph(u,0,.5),5);o=io(ph(u,4.4,.45));z=1.04+.02*u if u<2.35 else 1.30+.02*(u-2.35)+.08*(1-out((u-2.35)/.4,3));fx,fy=(.5,.2) if u<2.35 else(.62,1.)
        B=(96,97,830,886) if not s.v else (65,150,950,810);s.card(c,im,B[0]-o*1100,B[1],B[2],B[3],mix(-3,0,e),z,fx,fy,mix(.86,1,e))
        q=out(ph(u,.95,1.0),3);n=round(60*q);X,Y,Z,al=(1015,470,300,0.) if not s.v else (540,1290,330,.5);hit=math.exp(-max(0,u-1.95)*8) if q>=1 else 0
        if u>.9:
            L=shape(S8,'60%',tracking=-.02);W=L.width(Z);x0=X-al*W;c.save();c.translate(x0+W/2,Y-Z*.35);k=(1+.05*hit)*mix(.8,1,out(ph(u,.9,.35)));c.scale(k,k);c.translate(-x0-W/2,-Y+Z*.35);ln(c,S8,f'{n}%',Z,x0+W,Y,LEAF,1.,ph(u,.9,.15),-.02);c.restore()
        if not s.v: rise(c,SER,'doanh thu từ',80,1022,610,t,22.75);rise(c,SER,'khách quay lại',80,1022,710,t,23.25)
        else: rise(c,SER,'doanh thu từ',92,540,1440,t,22.75,al=.5);rise(c,SER,'khách quay lại',92,540,1552,t,23.25,al=.5)
        q=ph(u,.35,.4);X,Y,al=(1024,822,0.) if not s.v else(540,1660,.5);ln(c,S6,'AP Car Care, 8/2026',38 if not s.v else 46,X,Y,MUT,al,q)
    def face(s,c,x,y,w,h,r,top,z,fx,by,e=1.):
        """nền xanh bo góc, đầu và vai vượt lên trên mép"""
        R=rr(x,y,w,h,r);c.save();c.clipRRect(R,True);c.drawRect(sk.Rect.MakeXYWH(x,y,w,h),sk.Paint(Shader=grad((x,y),(x+w*.6,y+h),[0xff5e9bfa,B5,B8],[0,.45,1]),Dither=True));c.translate(x+w*.62,y+h*.26);c.scale(w*.9,h*.7);c.drawCircle(0,0,1,sk.Paint(Shader=sk.GradientShader.MakeRadial(sk.Point(0,0),1,[0xffa9c9ff,0x00a9c9ff],[0,.7])));c.restore()
        ih=(h+top)*z;iw=ih*s.vest.width()/s.vest.height();X=x+w*fx-iw*.52;Y=y+h+by-ih;c.save();p=sk.Path();p.addRect(sk.Rect.MakeLTRB(x if top>0 else x,y-top-60,x+w,y+h*.6));p2=sk.Path();p2.addRRect(R);p.addPath(p2);p.setFillType(sk.PathFillType.kWinding);c.clipPath(p,True);c.drawImageRect(s.vest,sk.Rect.MakeXYWH(X,Y,iw,ih),SM);c.restore()
    def lock(s,c,x,y,f,t,t0,two=False,a=1.):
        """lockup: thư pháp nhỏ, câu chính đậm"""
        e=out(ph(t,t0,.5));z=f*(.9285 if two else .348);ls=['KHÁCH VẪN','ĐÔNG.'] if two else ['KHÁCH VẪN ĐÔNG.'];ln(c,SCR,'chủ vắng,',z,x,y+(1-e)*16,INK,.5,e*a)
        for i,l in enumerate(ls):
            q=out(ph(t,t0+.38+i*.22,.45));ln(c,BLK,l,f,x,y+(f*1.42 if two else f*1.5)+i*f*1.2+(1-q)*f*.35,INK,.5,min(1,q*1.5)*a,.03)
    # khung chân dung ở cảnh 6a và vị trí của nó trên thẻ Zalo 6b
    def geo(s):
        if not s.v: return dict(a=(1075,86,730,908,46),b=(222,421,498,480,34),top=104,card=(202,401,1516,520,50))
        return dict(a=(97,150,886,1000,64),b=(74,558,932,460,54),top=112,card=(46,530,988,1270,76))
    def s6(s,c,t):
        s.ground(c);G=s.geo();u=t-26;m=io(ph(t,27.3,.65));e=out(ph(u,0,.5),5)
        A,B=G['a'],G['b'];x,y,w,h,r=[mix(p,q,m) for p,q in zip(A,B)]
        if m<1: s.lock(c,*( (560,430,106) if not s.v else (540,1360,150) ),t,26.0,True,1-ph(m,0,.35))
        if m>0: s.zalo(c,t,m,G)
        else: shadow(c,rr(x,y,w,h,r),40,44,.28,B8)
        c.save();c.translate(0,(1-e)*(260 if not s.v else 200));z=mix(1.0+.03*u,1.0,m);s.face(c,x,y,w,h,r,mix(0,G['top'],m),z*(1 if not s.v else mix(1.,1.28,m)),mix(.5,.5 if not s.v else .57,m),mix(0,46,m) if not s.v else mix(0,150,m));c.restore()
        if m>=.99: s.msg(c,t,B)
    def msg(s,c,t,B):
        q=back(ph(t,28.25,.4),1.6)
        if t<28.25: return
        z=23 if not s.v else 36;x,y,w,h,_=B;l=('Chào bạn, Đức đây.','Tiệm mình đang kẹt ở đâu?');W=max(shape(S5,i).width(z) for i in l)+z*1.9;Hh=z*4.1;c.save();c.translate(x+24,y+h-24);k=mix(.8,1,q);c.scale(k,k);layer(c,ph(t,28.25,.18));R=sk.RRect();R.setRectRadii(sk.Rect.MakeXYWH(0,-Hh,W,Hh),[sk.Point(26,26)]*3+[sk.Point(8,8)]);shadow(c,R,12,16,.3);c.drawRRect(R,P(WHITE,.95));[ln(c,S5,i,z,z*.95,-Hh+z*(1.62+1.45*j)) for j,i in enumerate(l)];c.restore();c.restore()
    def zalo(s,c,t,m,G):
        x,y,w,h,r=G['card'];q=io(ph(m,.2,.8));R=rr(x,y,w,h,r);layer(c,q);shadow(c,R,56,60,.26,B8);shadow(c,R,2,3,.06);c.drawRRect(R,P(WHITE,.86));c.drawRRect(R,sk.Paint(AntiAlias=True,Style=sk.Paint.kStroke_Style,StrokeWidth=2.,Shader=grad((x,y),(x+w,y+h),[0x8c4285f4,0x99ffffff,0x66015ce0],[0,.45,1])));c.restore()
        # vệt sáng chạy một vòng quanh viền
        l=ph(t,27.95,1.1)
        if 0<l<1:
            p=sk.Path();p.addRRect(R);M=sk.PathMeasure(p,False);L=M.getLength();d=io(l)*L*1.12
            for j in range(18):
                a,b=max(0,d-L*.16*(1-j/18)),min(d,L);g=sk.Path()
                if a<b and M.getSegment(a,b,g,True): c.drawPath(g,P(B5,.11,Style=sk.Paint.kStroke_Style,StrokeWidth=5,StrokeCap=sk.Paint.kRound_Cap))
        s.lock(c,s.W/2,138 if not s.v else 128,97 if not s.v else 92,t,27.62,s.v)
        e=lambda a,d=.45: out(ph(t,a,d))
        if not s.v: X,al,ny,nz=778,0.,500,74
        else: X,al,ny,nz=540,.5,1126,96
        ln(c,SER,'Tăng Trí Đức',nz,X,ny+(1-e(27.75))*18,INK,al,e(27.75));z=26 if not s.v else 36;W=shape(S6,'Founder & CEO').width(z);yy=ny+(46 if not s.v else 62);ln(c,S6,'Founder & CEO',z,X,yy,B8,al,e(27.85))
        def rule(x0,x1,rev): c.drawRect(sk.Rect.MakeLTRB(min(x0,x1),yy-z*.36,max(x0,x1),yy-z*.36+2),sk.Paint(Shader=grad((x0,0),(x1,0),[B5,B5&0xffffff]),Alphaf=e(27.85)))
        if not s.v: rule(X+W+20,X+W+104,0)
        else: rule(X+W/2+24,X+W/2+120,0);rule(X-W/2-24,X-W/2-120,0)
        LH=88 if not s.v else 112;LW=LH*357.05/123.57;s.draw_svg(c,'logo',(X-12 if not s.v else 540-LW/2),yy+(16 if not s.v else 22),LW,LH,0,0,e(27.95))
        # số 30 lăn thành số điện thoại
        z=84 if not s.v else 118;cw=z*.655;gap=z*.26;N='0769918685';tw=cw*10+gap*2;nx=X if not s.v else 540-tw/2;nyb=(752 if not s.v else 1462);t0=27.62;tw0=nx
        gl=.5-.5*math.cos((t-28.6)/1.4*math.pi) if t>28.6 else 0
        c.save();c.translate(nx+tw/2,nyb-z*.35);c.scale(tw*.56,z*1.0);c.drawCircle(0,0,1,sk.Paint(Shader=sk.GradientShader.MakeRadial(sk.Point(0,0),1,[0x574285f4,0x1f4285f4,0x004285f4],[0,.55,1]),Alphaf=.3*e(28)+.6*gl));c.restore()
        for i,d in enumerate(N):
            dl=abs(i-4.5)*.05;a=ph(t,t0+dl,.25);p=1-(1-ph(t,t0+dl,1.05))**4.;v=(20+int(d))*p+ (3 if i==4 else 0)*(1-p);k=int(v);f=v-k;xx=nx+cw*(i+.5)+gap*((i>3)+(i>6))
            if a<=0: continue
            c.save();c.clipRect(sk.Rect.MakeLTRB(xx-cw/2-2,nyb-z*.92,xx+cw/2+2,nyb+z*.2),True)
            ln(c,S7,str(k%10),z,xx,nyb-f*z*1.1,INK,.5,a)
            if f>.001: ln(c,S7,str((k+1)%10),z,xx,nyb+(1-f)*z*1.1,INK,.5,a)
            c.restore()
        # nút: dải màu + vệt sáng quét
        q=e(28.35);bw,bh=(396,82) if not s.v else (860,124);bx,by=(X,802) if not s.v else (110,1610);sc=back(ph(t,28.35,.45),1.6)
        if q>0:
            c.save();c.translate(bx+bw/2,by+bh/2);k=mix(.86,1,sc);c.scale(k,k);c.translate(-bx-bw/2,-by-bh/2);layer(c,q);R=rr(bx,by,bw,bh,bh/2);shadow(c,R,22,22,.42,B8);o=(t-28.35)/6*bw*2.2
            c.drawRRect(R,sk.Paint(AntiAlias=True,Shader=sk.GradientShader.MakeLinear([sk.Point(bx-o,by),sk.Point(bx-o+bw*2.2,by+bh)],[B8,B6,0xff3b7cec,B6,B8],[0,.25,.5,.75,1],sk.TileMode.kRepeat)));sw=ph(t,28.85,.75)
            if 0<sw<1: c.save();c.clipRRect(R,True);sx=mix(bx-bw*.5,bx+bw*1.2,io(sw));c.skew(-.32,0);sx+=.32*by;c.drawRect(sk.Rect.MakeXYWH(sx,by-20,bw*.34,bh+40),sk.Paint(Shader=grad((sx,0),(sx+bw*.34,0),[0x00ffffff,0x8cffffff,0x00ffffff])));c.restore()
            z=28 if not s.v else 46;tx='Chat Zalo với Đức';W=shape(S7,tx).width(z);ic=z*1.2;x0=bx+(bw-W-ic-z*.5)/2;c.save();c.translate(x0,by+bh/2-ic/2);c.scale(ic/24,ic/24);c.drawPath(chat_icon(),P(WHITE,1,Style=sk.Paint.kStroke_Style,StrokeWidth=2.2,StrokeJoin=sk.Paint.kRound_Join,StrokeCap=sk.Paint.kRound_Cap));c.restore();ln(c,S7,tx,z,x0+ic+z*.5,by+bh/2+z*.35,WHITE);c.restore();c.restore()
        if not s.v:
            q=e(28.0);qx,qy,qs=1476,520,198;layer(c,q);R=rr(qx,qy,qs,qs,30);shadow(c,R,18,20,.2,B8);c.drawRRect(R,P(WHITE));s.draw_svg(c,'qr',qx+14,qy+14,qs-28,qs-28,27,27);ln(c,S5,'Quét bằng điện thoại',21,qx+qs/2,qy+qs+38,MUT,.5);c.restore()
    CUT=(4,9,17,21,26)
    def raw(s,t):
        c=s.surf.getCanvas();c.save();c.scale(s.k,s.k);(s.s1 if t<4 else s.s2 if t<9 else s.s3 if t<17 else s.s4 if t<21 else s.s5 if t<26 else s.s6)(c,t);c.restore();return s.surf.toarray(colorType=sk.kRGB_888x_ColorType)[...,:3]
def g_(t): return 0
if __name__=='__main__':
    import time;kind,k,ts=sys.argv[1],float(sys.argv[2]),[float(x) for x in sys.argv[3].split(',')];f=Film(kind,k);T=time.time();A=[f.raw(t).copy() for t in ts];print('s/khung',round((time.time()-T)/len(ts),3))
    col=int(sys.argv[5]) if len(sys.argv)>5 else 3;h,w=A[0].shape[:2];S=np.full((h*((len(A)+col-1)//col)+0,w*col,3),255,np.uint8)
    for i,a in enumerate(A): S[(i//col)*h:(i//col+1)*h,(i%col)*w:(i%col+1)*w]=a
    cv2.imwrite(sys.argv[4],S[...,::-1],[1,88])
