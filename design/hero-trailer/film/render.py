# python render.py <h|v> <tỉ lệ> <bắt đầu> <kết thúc> <file ra> [crf]: render một đoạn không tiếng
import sys,subprocess as sp,time
from film import Film,FPS
kind,k,a,b,o=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4]),sys.argv[5];crf=sys.argv[6] if len(sys.argv)>6 else '20'
f=Film(kind,k);T=time.time();n0,n1=round(a*FPS),round(b*FPS)
p=sp.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{f.w}x{f.h}','-r',str(FPS),'-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','medium' if k==1 else 'veryfast','-crf',crf,'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',o],stdin=sp.PIPE)
for i in range(n0,n1):
    p.stdin.write(f.raw(i/FPS).tobytes())
    if i%60==0: print(kind,i,round(time.time()-T),'s',flush=True)
p.stdin.close();r=p.wait();print('XONG',o,n1-n0,'khung',round(time.time()-T),'s');sys.exit(r)
