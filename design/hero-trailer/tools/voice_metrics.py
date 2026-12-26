import numpy as np,scipy.io.wavfile as W,scipy.signal as S,json
L=['Vắng bạn một ngày, tiệm còn chạy không?','Tôi là Đức. Tôi bắt đầu từ chính tiệm của bạn.','Marketing kéo khách tới.','Sales chốt khách.','Chăm sóc để khách quay lại.','Có quy trình, có người làm.','Để bạn vắng ba mươi ngày, việc vẫn chạy.','Như AP Car Care: hơn sáu mươi phần trăm…','Chủ vắng, khách vẫn đông.','Nhắn Zalo cho Đức.']
R={1:[(.7,4),(4.95,7.45),(12.5,14.35),(14.45,15.95),(16,17.75),(17.95,20.5),(20.9,25),(27.2,32.2),(35.2,37.3),(41.4,42.9)],
2:[(1.5,4.2),(10.7,13.2),(17.1,18.75),(18.85,20.3),(20.6,22.2),(22.25,24.3),(26.9,30.3),(32.5,36.4),(38.2,40.2),(42,43.9)],
3:[(1,4.4),(5.7,8.3),(11.1,12.85),(12.85,14.1),(14.4,16.05),(16.2,18.2),(21.2,24.4),(25.9,29.9),(33.1,35.2),(37.6,39.3)]}
A={};
for t in R:
    r,x=W.read(f't{t}.48.wav');A[t]=x.astype(np.float32)/32768
def f0(x):
    y=S.decimate(x,6);n=400;o=[]
    for i in range(0,len(y)-n*2,160):
        f=y[i:i+n*2]*np.hanning(n*2)
        if np.sqrt((f**2).mean())<.012: continue
        c=np.correlate(f,f,'full')[n*2-1:];lo,hi=8000//320,8000//75;k=lo+np.argmax(c[lo:hi])
        if c[k]>.45*c[0]:o.append(8000/k)
    return np.array(o or [0])
out={}
for i,l in enumerate(L):
    print(l)
    for t in R:
        a,b=R[t][i];x=A[t][int(a*48000):int(b*48000)]
        f=x[:len(x)//480*480].reshape(-1,480);db=20*np.log10(np.sqrt((f**2).mean(1))+1e-7);th=db.max()-30;on=np.where(db>th)[0];s,e=a+on[0]*.01,a+(on[-1]+1)*.01
        v=x[on[0]*480:(on[-1]+1)*480];P=np.abs(np.fft.rfft(v*np.hanning(len(v))))**2;fr=np.fft.rfftfreq(len(v),1/48000)
        pr=10*np.log10(P[(fr>2000)&(fr<5000)].sum()/P[(fr>100)&(fr<1000)].sum());nz=np.percentile(db,5);p=f0(v);d=db[on[0]:on[-1]+1]
        syl=len(l.split());m=dict(s=round(s,2),e=round(e,2),dai=round(e-s,2),tocdo=round(syl/(e-s),1),luc=round(float(np.percentile(d,85)),1),dinh=round(float(20*np.log10(np.abs(v).max())),1),duoi=round(float(d[-25:].mean()-d.max()),1),ro=round(float(pr),1),snr=round(float(np.percentile(d,85)-nz)),f0=int(np.median(p)),ngudieu=round(float(12*np.log2(np.percentile(p,90)/max(np.percentile(p,10),1))),1) if p[0] else 0)
        out[f'{t}-{i}']=m;print('  luot',t,m)
json.dump(out,open('met.json','w'))
