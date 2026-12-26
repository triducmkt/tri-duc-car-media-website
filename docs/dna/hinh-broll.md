# DNA: hình & B-roll (B)

## Quy tắc

| Mã | Quy tắc | Ngày |
|---|---|---|
| B1 | **Đổi góc máy liên tục.** Đang cận cảnh (macro) điện thoại thì tích tắc cắt sang toàn cảnh văn phòng. Mỗi góc 0,7–1,5 giây, cỡ cảnh phải nhảy ít nhất hai bậc. | 26/12/2026 |
| B2 | Cảnh minh họa phải đúng nội dung từ khóa và đúng bối cảnh lời đọc, không chỉ "có liên quan". | 26/12/2026 |
| B3 | Độ phân giải cao, sắc nét: từ Full HD, ưu tiên 4K để còn cắt khung dọc. | 26/12/2026 |
| B4 | Không rõ mặt là tốt nhất. Nếu rõ mặt, bắt buộc là người Việt Nam hoặc ít nhất người châu Á. | 26/12/2026 |
| B5 | Tự soi từng giây bằng mắt trước khi đề xuất, vì clip có thể lộ mặt hoặc chữ tiếng Anh ở giữa. | 26/12/2026 |
| B6 | Đo sáng mọi cảnh; thiếu sáng, cháy sáng hoặc ám màu thì cân lại **trước khi dựng**. | 26/12/2026 |
| B7 | Tư liệu thật của anh Đức và khách luôn đứng trước clip mua hoặc clip miễn phí. | 26/12/2026 |
| B8 | Cảnh tư vấn: anh Đức và chủ tiệm cùng đứng ngoài xưởng, quay từ sau lưng. | 26/12/2026 |
| B9 | Làm mờ biển số xe. Có mặt khách thì phải có đồng ý. | 26/12/2026 |
| B10 | Không dùng ảnh hoặc clip AI thay cho tiệm và người thật. | 26/12/2026 |

## Cách tìm B-roll cắt cảnh

1. **Viết ý cảnh thành một câu.** Ví dụ: "ông chủ đang ở văn phòng thì điện thoại reo".
2. **Tách từ khóa tiếng Anh.** Chính: người + hành động (`businessman on the phone`). Phụ: vật, nơi chốn, cỡ cảnh (`phone ringing desk`, `wide shot office`, `conference room`).
3. **Dò theo câu mô tả của Pexels.** Mở một clip gần đúng, chép câu mô tả tiếng Anh của nó rồi tìm lại bằng cả câu. Câu anh Đức đã dùng: `A businessman uses a smartphone and laptop at a modern remote workspace.`
4. **Đi theo bộ.** Clip đúng ý thường nằm trong một loạt cùng tác giả, cùng bối cảnh; lấy cả cận lẫn toàn để nối.
5. **Soi từng giây** theo phiếu dưới đây, ghi đoạn dùng được (giây bắt đầu, giây kết thúc).
6. **Lưu** link, tác giả, giấy phép. Hỏi anh Đức trước khi tải.

### Phiếu soi hình

| Câu hỏi | Loại nếu |
|---|---|
| Đúng hành động trong lời đọc? | Phải giải thích mới hiểu |
| Có rõ mặt? | Rõ mặt mà không phải người châu Á |
| Có chữ, logo, tên gọi nước ngoài? | Không cắt hoặc che được |
| Nét ở khung dọc 9:16? | Cắt dọc còn dưới 1080px ngang |
| Sáng có cứu được? | Vùng cháy trên 5% ngay chủ thể |
| Có cặp góc khác để nối? | Chỉ một góc, không cắt nhịp được |

## Ngưỡng cân sáng

Đo độ sáng 0–255 trên khung giữa đoạn dùng.

| Chỉ số | Đích | Xử lý |
|---|---|---|
| Trung vị, cảnh ban ngày | 130–150 | kéo gamma |
| Trung vị, cảnh tối có chủ đích | 50–95 | giữ tông, chỉ mở vùng tối |
| Vùng đen (dưới 16) | dưới 8% | nâng vùng tối cục bộ |
| Vùng cháy (trên 245) | dưới 1,5% | nén vùng sáng |
| Ám màu | R, G, B lệch nhau dưới 6 (cảnh trung tính) | khử một phần, giữ màu da |

Công cụ: `design/hero-trailer/tools/grade.py`.

## Clip đã duyệt

| Clip | Đoạn dùng | Ghi chú |
|---|---|---|
| [Pexels 5740989](https://www.pexels.com/video/man-picking-up-his-phone-5740989/) | giây 0–2,5 | Điện thoại reo. Từ giây 7 lộ mặt người phương Tây, không dùng |
| [Pexels 7821643](https://www.pexels.com/video/notification-on-a-phone-7821643/) | giây 4–6 | Màn hình sáng lên. Thay thông báo tiếng Anh bằng tin của tiệm |
| [Pexels 7643841](https://www.pexels.com/video/businessman-talking-on-the-phone-in-the-conference-room-while-using-his-laptop-7643841/) | giây 5,5–6,8 | Toàn cảnh văn phòng, diễn viên châu Á vừa nghe máy vừa chỉnh kính |
| `IMG_8113.mov` (Khang Vũ, 11/7/2026) | giây 12–16 | Anh Đức và chị chủ đứng ngoài xưởng, quay từ sau lưng |
