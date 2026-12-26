@echo off
rem Render ban cuoi trailer hero tren may ROG. Bam dup file nay, de cua so chay toi khi hien XONG.
chcp 65001 >nul
cd /d "%~dp0"
where ffmpeg >nul 2>nul || (echo THIEU ffmpeg tren may nay & pause & exit /b 1)
if not exist py\Scripts\python.exe (
  py -3.12 -m venv py || (echo THIEU Python 3.12 & pause & exit /b 1)
  py\Scripts\python.exe -m pip install --no-cache-dir skia-python==144.1 uharfbuzz==0.57.0 "numpy==2.5.5" "opencv-python-headless==5.1.0.95" || (echo LOI cai thu vien & pause & exit /b 1)
)
set CINETIC=%~dp0cinetic
if not exist xuat mkdir xuat
for %%K in (h v) do (
  py\Scripts\python.exe -X utf8 render.py %%K 1 0 30 xuat\%%K.mp4 16 || (echo LOI render %%K & pause & exit /b 1)
  ffmpeg -v error -y -i xuat\%%K.mp4 -i voice\out\phim.wav -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart xuat\trailer-%%K.mp4 || (echo LOI ghep tieng & pause & exit /b 1)
)
echo XONG. File nam trong thu muc xuat
pause
