# Ghép font của chính website (woff2 next/font đã tải) thành ttf tĩnh: latin + latin-ext + vietnamese
import sys,glob,re,os;sys.path.insert(0,'pylib')
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools.merge import Merger
R='D:/My Agents/Projects/Website Tri Duc Car Media/.next/dev/static/'
def subs(key):
    css=open(glob.glob(R+'chunks/*'+key+'*single.css')[0],encoding='utf8').read();o={}
    for b in css.split('@font-face')[1:]:
        if 'italic' in b: continue
        u=re.search(r'media/([^")]+woff2)',b);r=re.search(r'unicode-range:\s*([^;}]*)',b)
        if not u or not r: continue
        k='latin' if 'U+??' in r[1] or 'U+0000' in r[1] else 'vi' if 'U+102' in r[1] else 'ext' if 'U+100-2BA' in r[1] else None
        if k: o[k]=R+'media/'+u[1]
    return o
for key,name,ws in [('commissioner_89','Commissioner',(500,600,700,800)),('playfair','Playfair',(700,900))]:
    S=subs(key);print(name,list(S))
    for w in ws:
        fs=[]
        for k in ('latin','vi','ext'):
            f=TTFont(S[k]);f.flavor=None;ax={a.axisTag:(w if a.axisTag=='wght' else a.defaultValue) for a in f['fvar'].axes}
            f=inst(f,ax)
            for t in ('STAT','MVAR','HVAR','avar','DSIG'):
                if t in f: del f[t]
            p=f'fonts/_{k}.ttf';f.save(p);fs.append(p)
        m=Merger().merge(fs);m['OS/2'].usWeightClass=w;m.save(f'fonts/{name}-{w}.ttf')
        c=m.getBestCmap();miss=[x for x in 'Vắng bạn, tiệm còn chạy? Đức Sếp ơi hỏi giảm giá hết hàng rồi đợi lâu quá Marketing Chốt khách kéo tới quay lại ngày xử lý doanh thu từ KHÁCH VẪN ĐÔNG & 0123456789% Quét bằng điện thoại Tăng Trí đây kẹt đâu CSKH' if ord(x) not in c]
        print(w,len(c),'thieu',miss)
for f in glob.glob('fonts/_*.ttf'): os.remove(f)
