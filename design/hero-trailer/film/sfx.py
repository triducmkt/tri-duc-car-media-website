# tiếng động tự tạo bằng công thức (không dùng mẫu của ai), trộn dưới bản đọc + nhạc đã duyệt
import numpy as np,subprocess as sp,wave
R=48000;N=30*R;x=np.zeros((N,2));rng=np.random.default_rng(3)
def put(t,s,g,pan=0.):
    i=int(t*R);s=s[:N-i];x[i:i+len(s),0]+=s*g*(1-max(pan,0));x[i:i+len(s),1]+=s*g*(1+min(pan,0))
tt=lambda d:np.arange(int(d*R))/R
def pop(f): t=tt(.16);return np.sin(2*np.pi*(f*t+f*.35*(1-np.exp(-t*40))/40))*np.exp(-t*34)*np.minimum(t*900,1)
def air(d):
    n=np.fft.rfft(rng.normal(size=int(d*R)));f=np.fft.rfftfreq(int(d*R),1/R);n*=np.exp(-((np.log(np.maximum(f,1)/900))**2)/.9);s=np.fft.irfft(n);s/=abs(s).max();u=np.linspace(0,1,len(s));return s*np.sin(np.pi*u**.7)**2
def tick(): t=tt(.03);return np.sin(2*np.pi*2100*t)*np.exp(-t*220)*np.minimum(t*3000,1)
def ding(f): t=tt(1.1);return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*d) for m,a,d in((1,1,5),(2.01,.35,8),(3.02,.12,12)))*np.minimum(t*500,1)/1.4
def buzz(d): t=tt(d);e=np.minimum(1,np.minimum(t,d-t)*60);return (np.sin(2*np.pi*158*t)+.45*np.sin(2*np.pi*316*t)+.2*np.sin(2*np.pi*474*t))*e*(.8+.2*np.sin(2*np.pi*26*t))/1.6
for t in(0,.65): put(t,buzz(.42),.16)
for t,f in((.22,620),(1.5,680),(2.78,740)): put(t,pop(f),.16,.25)
for t in(1.3,2.7): put(t-.06,air(.22),.06)
for t in(3.9,5.45,8.6,16.5,20.92,25.75,27.25): put(t,air(.5),.085)
for i,t in enumerate((9.0,11.0,12.75)): put(t,pop(480+60*i),.12,.3)
for d in range(1,30): put(17.15+3.2*d/29,tick(),.035)
for i in range(3): put(17+.9+i*.8+.28,pop(880+90*i),.10,.3)
put(22.95,ding(784),.075);put(28.25,pop(700),.12,-.2);put(28.6,ding(1047),.05)
w=wave.open('voice/out/sfx.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes());w.close()
sp.run(['ffmpeg','-v','error','-y','-i','voice/out/doc-nhac.wav','-i','voice/out/sfx.wav','-filter_complex','[0]aresample=48000[a];[a][1]amix=inputs=2:normalize=0,alimiter=limit=0.66:level=false,apad,atrim=0:30','-c:a','pcm_s16le','voice/out/phim.wav'],check=True)
print(sp.run(['ffmpeg','-hide_banner','-i','voice/out/phim.wav','-af','loudnorm=print_format=summary','-f','null','-'],capture_output=True,text=True).stderr[-620:])
