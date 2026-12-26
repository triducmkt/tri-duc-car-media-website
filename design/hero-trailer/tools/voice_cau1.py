# thay câu đầu bằng lượt thu 3 (anh Đức chốt 26/12), giữ nguyên phần còn lại; trộn nhạc y như build.py
import subprocess as sp
r=lambda *a:sp.run(['ffmpeg','-v','error','-y',*a],check=True)
r('-i','thu-cau1/s3.wav','-i','v1/doc.wav','-filter_complex',"[0]volume=3dB,adelay=500[a];[1]volume=0:enable='lt(t,4.15)'[b];[a][b]amix=2:normalize=0:duration=longest,atrim=0:30[v]",'-map','[v]','out/doc.wav')
s=open('build.py',encoding='utf8').read();s=s[s.index('vol="volume'):s.index("for f in ['doc'")];exec(s)
for f in('doc','doc-nhac'): r('-i',f'out/{f}.wav','-b:a','160k',f'out/{f}.mp3')
