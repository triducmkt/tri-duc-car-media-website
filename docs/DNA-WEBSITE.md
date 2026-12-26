# DNA website Trí Đức Media

Mục lục gốc của mọi yêu cầu anh Đức đã chốt. Đọc file này trước, rồi chỉ mở file chi tiết của mảng đang làm.
Tra nhanh: `npm run dna -- <từ khóa>` (vd `npm run dna -- broll`). Kiểm: `npm run dna:check`.

## 1. Cốt lõi

- **Thương hiệu:** Trí Đức Media. Tên pháp lý: Công ty TNHH Trí Đức Car Media.
- **Người dẫn:** Tăng Trí Đức, Founder & CEO.
- **Khách:** chủ cơ sở dịch vụ 30–55 tuổi, bận, xem trên điện thoại, tin người làm thật.
- **Lời hứa:** chủ vắng 30 ngày, việc vẫn chạy. Câu chốt: *chủ vắng,* **KHÁCH VẪN ĐÔNG.**
- **Cảm giác:** tối giản, hiện đại, đáng tin, có chiều sâu kính mờ nhẹ. Đơn giản nhưng phải cao cấp và tinh tế, không sơ sài.
- **Bằng chứng số:** AP Car Care ghi **"60%"** doanh thu từ khách quay lại, không cần chữ "hơn" (anh Đức chốt lại 26/12/2026).

## 2. Bảng tra theo mảng

| Mã | Mảng | Điều phải nhớ | Chi tiết |
|---|---|---|---|
| R | Quy tắc bắt buộc | Đọc trước khi sửa; giọng chính 75%, phụ 25% | `docs/DESIGN-CORE-RULES.md` |
| P | Phong cách | Thẻ trắng bo 16–24px, bóng mềm, nền mesh pastel, nút `#4285F4` → `#015CE0` | `docs/DESIGN-BRIEF.md` |
| M | Màu | Xanh 30, đen 30, trắng 25, lá 10, khác 5; lá chỉ cho nghĩa tốt | `docs/color-system.md` |
| F | Font | Commissioner (thân, số), Playfair Display (tiêu đề), Great Vibes (thư pháp) | `docs/font-system.md` |
| L | Lockup | Nét cao nhất của thư pháp = 0,30 chữ in hoa | `docs/typography-lockup.md` |
| G | Logo | Chỉ đổi logo trên web khi anh Đức yêu cầu | `design/logo-tri-duc-media/BRAND-BRIEF.md` |
| U | Giao diện & chuyển động | Tên phân tầng, số chạm là chép, nút có vệt sáng | `docs/dna/giao-dien.md` |
| B | Hình & B-roll | Tìm theo câu mô tả, soi bằng mắt, cân sáng trước khi dựng | `docs/dna/hinh-broll.md` |
| A | Âm thanh | Chọn câu hay nhất từ nhiều lượt thu; nhạc có giấy phép | `docs/dna/am-thanh.md` |
| S | Bài viết & SEO | Viết cho chủ tiệm, đúng cấu trúc bài | `docs/seo-content-standard.md` |
| V | Việc còn dang dở | Bảng việc theo ưu tiên | `docs/brand-backlog.md` |
| Q | Lời anh Đức | Yêu cầu gốc theo ngày, trỏ về mã quy tắc | `docs/dna/so-yeu-cau.md` |

## 3. Làm việc gì thì mở gì

| Việc | Mở |
|---|---|
| Sửa trang, thêm khối | R, P, M, F, U |
| Chữ trên ảnh, video, thumbnail | R, L |
| Dựng trailer, reels, clip hero | L, B, A, U |
| Màn liên hệ, nút Zalo | U |
| Viết bài | S |

## 4. Quy tắc giữ file gọn

- Mỗi file DNA tối đa 15 KB. Vượt thì tách theo mảng và thêm một dòng vào bảng mục 2.
- Mỗi quy tắc một dòng, có mã. Không chép lại quy tắc đã có ở file khác, chỉ trỏ tới.
- Có yêu cầu mới của anh Đức: thêm một dòng ở `so-yeu-cau.md`, rồi thêm hoặc sửa quy tắc ở đúng mảng.
- Hai chỗ nói khác nhau: lấy ngày mới hơn, sửa chỗ cũ ngay.
