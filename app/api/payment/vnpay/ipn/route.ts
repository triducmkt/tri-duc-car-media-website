import { NextResponse } from "next/server";
import { paymentConfig, vnpayVerify } from "@/lib/payment/gateways";
import { notifyPayment, vnd } from "@/lib/payment/notify";

/** VNPay server-to-server callback (IPN). URL to register with VNPay:
 *  https://triduccar.media/api/payment/vnpay/ipn */
export async function GET(request: Request) {
  const cfg = paymentConfig();
  const r = await vnpayVerify(cfg, new URL(request.url).searchParams);
  if (!r.valid || r.tmnCode !== cfg.vnpay.tmnCode) {
    return NextResponse.json({ RspCode: "97", Message: "Invalid signature" });
  }
  await notifyPayment(`[Thanh toán] TDM${r.code} — ${r.paid ? "ĐÃ TRẢ" : "KHÔNG THÀNH CÔNG"} qua VNPay — ${vnd(r.amount)}`, [
    ["Mã đơn", `TDM${r.code}`],
    ["Kết quả", r.paid ? "Thành công" : `Không thành công (mã ${r.responseCode})`],
    ["Số tiền", vnd(r.amount)],
    ["Ngân hàng / loại thẻ", r.bank],
    ["Mã giao dịch VNPay", r.transId],
  ]);
  return NextResponse.json({ RspCode: "00", Message: "Confirm Success" });
}
