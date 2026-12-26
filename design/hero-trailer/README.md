# Trailer hero "30 ngày vắng chủ": bước duyệt hình (26/12/2026)

- Bảng khung hình: https://claude.ai/artifact/KhL6A91puxsG2y8yh9Nzqo (`board/`)
- Bản mẫu động màn Zalo: https://claude.ai/artifact/UnxFA8MjLFFFb1wn9926Fy (`zalo/`)
- Kế hoạch: `hq/PLAN-HERO-TRAILER-TRIDUCCAR-20261226.md`

Hai trang này chưa gắn vào website. Ảnh và âm thanh có người thật nên không đưa vào git (`img/`, `audio/`).
Yêu cầu của anh Đức cho phần này: `docs/dna/`.

## Nguồn khung hình (vòng 2)

| Cảnh | Nguồn | Đoạn dùng |
|---|---|---|
| 1 | Pexels 5740989 → 7821643 → 7643841 | giây 0–1,3 → 4–5,4 → 6–7,3. Clip thứ ba chờ anh Đức duyệt, chưa tải |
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

## Chờ anh Đức

Duyệt tải clip toàn cảnh 7643841; thu lại một câu AP Car Care có chữ "hơn"; nghe và duyệt bản đọc.
