# Trailer hero "30 ngày vắng chủ": bước duyệt hình (26/12/2026)

- Bảng khung hình: https://claude.ai/artifact/KhL6A91puxsG2y8yh9Nzqo (`board/`)
- Bản mẫu động màn Zalo: https://claude.ai/artifact/UnxFA8MjLFFFb1wn9926Fy (`zalo/`)
- Kế hoạch: `hq/PLAN-HERO-TRAILER-TRIDUCCAR-20261226.md`

Hai trang này chưa gắn vào website. Ảnh và âm thanh có người thật nên không đưa vào git (`img/`, `audio/`).
Yêu cầu của anh Đức cho phần này: `docs/dna/`.

## Nguồn khung hình (vòng 2)

| Cảnh | Nguồn | Đoạn dùng |
|---|---|---|
| 1 | Pexels 5740989 → 7821643 → 7643841 | giây 0–1,3 → 4–5,4 → 5,5–6,8. Đã tải đủ cả ba (`dl/`) |
| 2 | `20250912_152244.mp4`, `IMG_8113.mov` | giây 6–9; giây 12–16 (dự phòng `IMG_8114`, `IMG_8122`) |
| 3 | `20250912_141814.mp4` | phút 6:40 |
| 4 | đồ họa | |
| 5 | `20250912_152431.mp4` | giây 1–3,5, phải làm mờ biển số xe |
| 6 | ảnh vest `Avatar-anh-Tri-Duc.jpg`, tách nền | `tools/portrait.py` |

Không dùng `hinh anh AP q7.png` (trông như ảnh đã qua AI) và `public/video/consult-reel` (ảnh AI).

## Công cụ (`tools/`)

Chạy trong thư mục làm việc `D:\My Agents\Tools\video-studio\work\hero-trailer\`.

- `grade.py`: cân sáng theo số đo. `frames.py`: cắt khung, cân sáng, xóa chữ tiếng Anh trên màn hình điện thoại.
- `portrait.py`: tách nền ảnh vest.
- `voice_metrics.py`, `voice_build.py`: đo từng câu của ba lượt thu, lọc ồn, ghép bản đọc 30 giây và trộn nhạc.

## Phim (`film/`, dựng bằng Cinetic + Skia)

Chạy trong thư mục làm việc ở trên, bằng Python của Cinetic (`D:\My Agents\Tools\cinetic\.venv`).

- `prep.py <đoạn>`: `seg/` → `clean/`: cân sáng cố định theo đoạn, mờ biển số bám theo xe, xóa chữ tiếng Anh, thay tin nhắn trên điện thoại.
- `film.py`: 6 cảnh, hai bố cục `h` (1920×1080) và `v` (1080×1920). Mốc giây nằm ngay trong từng hàm `s1`…`s6`.
- `render.py h|v <tỉ lệ> <từ giây> <tới giây> <file>`: render một đoạn. Nháp dùng tỉ lệ 0.5, bản cuối 1.
- `sfx.py`: tạo tiếng động bằng công thức, trộn với bản đọc đã duyệt ra `voice/out/phim.wav`.
- `mkfont.py`: ghép font của website thành ttf đủ dấu. `donggoi.sh` + `RENDER.bat`: gói cho máy ROG render bản cuối.

## Chờ anh Đức

Bản cuối 1080p đã render trên Vivo (26/12/2026, anh Đức cho ngoại lệ, không qua ROG). File ở `D:/My Agents/Tools/video-studio/outputs/hero-trailer/`. Chờ anh Đức xem và quyết định việc gắn lên trang chủ.
