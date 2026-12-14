import { NextResponse } from "next/server";
import { momoVerify, paymentConfig } from "@/lib/payment/gateways";
import { notifyPayment, vnd } from "@/lib/payment/notify";

/** MoMo server-to-server callback (ipnUrl sent with each payment). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return new NextResponse(null, { status: 400 });
  const cfg = paymentConfig();
  const r = await momoVerify(cfg, body);
  if (!r.valid) return new NextResponse(null, { status: 400 });
  await notifyPayment(`[Thanh toán] TDM${r.code} — ${r.paid ? "ĐÃ TRẢ" : "KHÔNG THÀNH CÔNG"} qua MoMo — ${vnd(r.amount)}`, [
    ["Mã đơn", `TDM${r.code}`],
    ["Kết quả", r.paid ? "Thành công" : r.message],
    ["Số tiền", vnd(r.amount)],
    ["Mã giao dịch MoMo", r.transId],
  ]);
  return new NextResponse(null, { status: 204 });
}
