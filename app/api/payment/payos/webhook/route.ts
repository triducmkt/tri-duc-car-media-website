import { NextResponse } from "next/server";
import { paymentConfig, payosVerifyWebhook } from "@/lib/payment/gateways";
import { notifyPayment, vnd } from "@/lib/payment/notify";

/** payOS webhook. Register in payOS → Kênh thanh toán → Webhook:
 *  https://triduccar.media/api/payment/payos/webhook */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { code?: string; success?: boolean; data?: Record<string, unknown>; signature?: string }
    | null;
  if (!body?.data) return NextResponse.json({ ok: false }, { status: 400 });
  const cfg = paymentConfig();
  if (!(await payosVerifyWebhook(cfg, body.data, body.signature || ""))) {
    return NextResponse.json({ ok: false, error: "invalid_signature" }, { status: 400 });
  }
  const d = body.data;
  const paid = body.code === "00" && d.code === "00";
  // payOS sends a test call (orderCode 123) when the webhook URL is saved.
  if (String(d.orderCode) !== "123") {
    await notifyPayment(`[Thanh toán] TDM${d.orderCode} — ${paid ? "ĐÃ TRẢ" : "KHÔNG THÀNH CÔNG"} qua chuyển khoản (payOS) — ${vnd(Number(d.amount) || 0)}`, [
      ["Mã đơn", `TDM${d.orderCode}`],
      ["Số tiền", vnd(Number(d.amount) || 0)],
      ["Nội dung CK", d.description],
      ["Mã tham chiếu NH", d.reference],
      ["Thời gian", d.transactionDateTime],
      ["Người chuyển", d.counterAccountName],
    ]);
  }
  return NextResponse.json({ ok: true });
}
