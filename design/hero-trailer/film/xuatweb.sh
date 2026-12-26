# xuatweb.sh h|v : ghép các cảnh 1080p → file cho web (ngang/dọc)
cd "/d/My Agents/Tools/video-studio/work/hero-trailer"; O="/d/My Agents/Tools/video-studio/outputs/hero-trailer"; mkdir -p "$O"; k=$1; n=$([ $k = h ] && echo ngang || echo doc); lim=$([ $k = h ] && echo 1500k || echo 1000k)
for s in 00 04 09 17 21 26; do [ -f cuoi/$k-$s.mp4.xong ] || { echo THIEU $k-$s; exit 1; }; echo "file '$k-$s.mp4'"; done > cuoi/$k.txt
case $2 in
goc) ffmpeg -v error -y -f concat -safe 0 -i cuoi/$k.txt -i voice/out/phim.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart "$O/trailer-$n-goc.mp4";;
mp4) nice -n 10 ffmpeg -v error -y -f concat -safe 0 -i cuoi/$k.txt -i voice/out/phim.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$O/trailer-$n.mp4";;
webm) nice -n 10 ffmpeg -v error -y -f concat -safe 0 -i cuoi/$k.txt -i voice/out/phim.wav -map 0:v -map 1:a -c:v libvpx-vp9 -crf 34 -b:v 0 -row-mt 1 -cpu-used 4 -threads 4 -c:a libopus -b:a 112k "$O/trailer-$n.webm";;
bia) ffmpeg -v error -y -ss 28.9 -f concat -safe 0 -i cuoi/$k.txt -frames:v 1 -q:v 3 "$O/bia-$n.jpg";;
esac; ls -la "$O" | awk '{print $5,$NF}'
