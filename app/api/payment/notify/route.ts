import { NextResponse } from "next/server";
import { z } from "zod";
import { notifyPayment } from "@/lib/payment/notify";

/** Static VietQR only: the customer taps "Tôi đã chuyển khoản". The owner
 *  checks the bank account by hand (no automatic confirmation without payOS). */
const schema = z.object({ ref: z.string().regex(/^TDM\d{6,16}$/), name: z.string().trim().max(120).optional() });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  await notifyPayment(`[Thanh toán] ${parsed.data.ref} — khách báo ĐÃ CHUYỂN KHOẢN, cần đối soát`, [
    ["Mã đơn / nội dung CK", parsed.data.ref],
    ["Khách", parsed.data.name],
    ["Việc cần làm", "Mở app ngân hàng, tìm giao dịch có nội dung này, rồi xác nhận với khách qua Zalo"],
  ]);
  return NextResponse.json({ ok: true });
}
