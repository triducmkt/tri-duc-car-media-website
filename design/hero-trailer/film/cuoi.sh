# cuoi.sh h|v : render bản cuối 1080p từng cảnh, đoạn nào xong rồi thì bỏ qua
cd "/d/My Agents/Tools/video-studio/work/hero-trailer"
for r in "0 4" "4 9" "9 17" "17 21" "21 26" "26 30"; do set -- $1 $r; o=cuoi/$1-$(printf %02d $2).mp4; [ -f $o.xong ] && continue
nice -n 10 "/d/My Agents/Tools/cinetic/.venv/Scripts/python.exe" -X utf8 render.py $1 1 $2 $3 $o 16 > cuoi/$1.log 2>&1 && touch $o.xong || { echo LOI $o; tail -3 cuoi/$1.log; exit 1; }; done; echo XONG $1
