#!/usr/bin/env bash
# Cắt ảnh khung cho bảng khung hình + màn Zalo. Ảnh KHÔNG đưa vào git (có người thật, chưa đủ đồng ý).
# Nguồn: khung đã trích ở D:/My Agents/Tools/video-studio/work/hero-trailer/pick (tên clip + giây: xem README.md)
set -e
P="D:/My Agents/Tools/video-studio/work/hero-trailer/pick"; D="$(cd "$(dirname "$0")" && pwd -W)"
f(){ ffmpeg -v error -y -i "$1" -vf "$2" -q:v 3 "$D/$3"; }
f "$P/ap_vao.jpg" "crop=810:1080:90:420,scale=720:-2" board/img/ap-vao.jpg
f "$P/kv_a.jpg" "crop=1080:1440:0:330,scale=720:-2" board/img/tu-van.jpg
f "$P/lamviec2.jpg" "crop=1060:795:860:20,scale=960:-2" board/img/lam-viec.jpg
# làm mờ 2 biển số
ffmpeg -v error -y -i "$P/ap_mt.jpg" -filter_complex "[0]split=3[a][b][c];[b]crop=110:44:175:1118,boxblur=lr=12:lp=3:cr=8:cp=3[p];[c]crop=84:52:764:1102,boxblur=lr=12:lp=3:cr=8:cp=3[q];[a][p]overlay=175:1118[t];[t][q]overlay=764:1102,crop=1080:1240:0:110,scale=960:-2" -q:v 3 "$D/board/img/ap-mat-tien.jpg"
f "$P/duc_cuoi.jpg" "crop=900:1200:60:520,scale=720:-2" board/img/duc.jpg
f "$P/duc_cuoi.jpg" "crop=520:620:240:660,scale=480:-2" zalo/img/duc.jpg
cp "$D/zalo/img/duc.jpg" "$D/board/img/duc-the.jpg"
cp "$D/../../public/brand/zalo-qr.svg" "$D/zalo/img/qr.svg"; cp "$D/../../public/brand/zalo-qr.svg" "$D/board/img/qr.svg"
cp "$D/../../public/brand/logo-full.svg" "$D/board/img/logo.svg"
