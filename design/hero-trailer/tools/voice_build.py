# Ghép bản đọc: python build.py  (PICK: lượt thu cho từng câu; mốc giây trên trailer 30s)
import json,subprocess as sp,os,sys
M=json.load(open('met.json'));PICK=json.loads(sys.argv[1]);AT=[.5,4.3,9.2,11.2,12.95,14.75,17.3,21.3,25.85,27.95]
os.makedirs('out',exist_ok=True)
CL='highpass=f=70,afftdn=nr=9:nf=-50:tn=1,equalizer=f=250:t=q:w=1:g=-1.5,equalizer=f=3400:t=q:w=1.1:g=2.5,acompressor=threshold=-24dB:ratio=2.6:attack=8:release=140:makeup=3dB'
P=[]
def one(i,t,src=False):
    m=M[f'{t}-{i}'];a=max(0,m['s']-.10);d=m['e']-m['s']+.28;o=f'out/{"goc" if src else "c"}{i}-{t}.wav'
    f=f'{CL},afade=t=in:d=0.04,afade=t=out:st={d-.14:.3f}:d=0.14' if not src else 'anull'
    # đo rồi cân từng câu cùng độ to
    r=sp.run(['ffmpeg','-hide_banner','-ss',str(a),'-t',f'{d:.3f}','-i',f't{t}.48.wav','-af',f+',ebur128=framelog=quiet','-f','null','-'],capture_output=True,text=True,errors='ignore').stderr
    I=float(r.split('I:')[-1].split('LUFS')[0]);g=-16-I if not src else 0
    sp.run(['ffmpeg','-v','error','-y','-ss',str(a),'-t',f'{d:.3f}','-i',f't{t}.48.wav','-af',f'{f},volume={g:.2f}dB,alimiter=limit=0.8:level=0','-ar','48000',o]);return o,d
sel=[one(i,t) for i,t in enumerate(PICK)]
inp=[];fc='';
for i,(o,d) in enumerate(sel): inp+=['-i',o];fc+=f'[{i}]adelay={int(AT[i]*1000)}[a{i}];'
n=len(sel);fc+=''.join(f'[a{i}]' for i in range(n))+f'amix={n}:normalize=0,apad=whole_dur=30,atrim=0:30[v]'
sp.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',fc,'-map','[v]','out/doc.wav'],check=True)
# nhạc: từ giây 12 của bài; rút dần ở cảnh 4, im nửa giây 20,5-21,0, mở lại ở 21; tự lùi khi có giọng
vol="volume='if(lt(t,4),0.8,if(lt(t,17),1,if(lt(t,20.45),1-0.75*(t-17)/3.45,if(lt(t,20.95),0,1))))*0.75':eval=frame"
sp.run(['ffmpeg','-v','error','-y','-i','out/doc.wav','-ss','12','-t','30','-i','../dl/house-vibes.mp3','-filter_complex',f'[1]aformat=sample_rates=48000:channel_layouts=stereo,{vol},afade=t=out:st=28.6:d=1.4[m];[0]aformat=channel_layouts=stereo,asplit[v][k];[m][k]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=260[d];[v][d]amix=2:normalize=0,alimiter=limit=0.84:level=0[o]','-map','[o]','out/doc-nhac.wav'],check=True)
for f in ['doc','doc-nhac']:
    r=sp.run(['ffmpeg','-hide_banner','-i',f'out/{f}.wav','-af','ebur128=peak=true:framelog=quiet','-f','null','-'],capture_output=True,text=True,errors='ignore').stderr;print(f,[x.strip() for x in r.splitlines() if 'I:' in x or 'Peak:' in x])
    sp.run(['ffmpeg','-v','error','-y','-i',f'out/{f}.wav','-b:a','160k',f'out/{f}.mp3'])
for i in range(1,n): 
    if AT[i-1]+sel[i-1][1]>AT[i]: print('CHONG',i)
print([round(d,2) for _,d in sel])
