import { NextResponse } from "next/server";
import { z } from "zod";
import {
  momoCreate,
  newOrderCode,
  orderRef,
  paymentConfig,
  payosCreate,
  vietQrImage,
  vnpayCreateUrl,
} from "@/lib/payment/gateways";
import { ascii, MAX_AMOUNT, METHOD_IDS, MIN_AMOUNT, MOMO_MAX, payItemById } from "@/lib/payment/items";
import { notifyPayment, vnd } from "@/lib/payment/notify";

/**
 * Starts a payment. The amount of a package is always taken from
 * lib/payment/items.ts; only "as quoted" payments use the typed amount.
 * Returns { redirect } for gateways, or { qr } for a static bank transfer.
 */
const schema = z.object({
  method: z.enum(METHOD_IDS as [string, ...string[]]),
  item: z.string().max(80).optional().or(z.literal("")),
  amount: z.number().int().min(MIN_AMOUNT).max(MAX_AMOUNT).optional(),
  quote: z.string().trim().max(60).optional().or(z.literal("")),
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().min(8).max(30),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  company: z.string().trim().max(200).optional().or(z.literal("")),
  taxCode: z.string().trim().max(20).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  locale: z.enum(["vi", "en"]),
});

const RESULT_PATH = { vi: "/vi/thanh-toan/ket-qua", en: "/en/payment/result" } as const;

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, error: "invalid_input" }, { status: 400 });
  const d = parsed.data;

  const cfg = paymentConfig();
  const method = d.method as (typeof METHOD_IDS)[number];
  if (!cfg.enabled[method]) return NextResponse.json({ ok: false, error: "method_off" }, { status: 400 });

  const item = d.item ? payItemById(d.item) : undefined;
  if (d.item && !item) return NextResponse.json({ ok: false, error: "invalid_item" }, { status: 400 });
  const amount = item ? item.amount : d.amount;
  if (!amount) return NextResponse.json({ ok: false, error: "invalid_amount" }, { status: 400 });
  if (method === "momo" && amount > MOMO_MAX) return NextResponse.json({ ok: false, error: "momo_limit" }, { status: 400 });

  const code = newOrderCode();
  const ref = orderRef(code);
  const what = item ? item.name.vi : `Bao gia ${d.quote || ""}`.trim();
  const info = ascii(`${ref} ${what}`).slice(0, 120);
  const origin = new URL(request.url).origin;
  const resultUrl = `${origin}${RESULT_PATH[d.locale]}`;
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "";

  const channel = {
    vietqr: cfg.hasPayos ? "Chuyển khoản VietQR (payOS, tự xác nhận)" : "Chuyển khoản VietQR (đối soát tay)",
    momo: "Ví MoMo",
    vnpay: "VNPay — thẻ ATM / app ngân hàng",
    card: "Thẻ quốc tế Visa / Mastercard / JCB (VNPay)",
  }[method];

  await notifyPayment(`[Thanh toán] ${ref} — ${vnd(amount)} — ${d.name} (chờ khách trả)`, [
    ["Mã đơn", ref],
    ["Khoản", item ? `${item.name.vi} (${item.covers.vi})` : `Theo báo giá ${d.quote || ""}`],
    ["Số tiền", vnd(amount)],
    ["Kênh", channel],
    ["Khách", d.name],
    ["Điện thoại / Zalo", d.phone],
    ["Email", d.email],
    ["Công ty", d.company],
    ["MST (hoá đơn VAT)", d.taxCode],
    ["Địa chỉ xuất hoá đơn", d.address],
    ["Trạng thái", "Khách vừa mở bước thanh toán — sẽ có email riêng khi cổng báo đã trả tiền"],
  ]);

  try {
    if (method === "vietqr") {
      if (cfg.hasPayos) {
        const redirect = await payosCreate(cfg, {
          code,
          amount,
          description: ref,
          returnUrl: `${resultUrl}?gw=payos`,
          cancelUrl: `${resultUrl}?gw=payos&cancel=1`,
          buyerName: d.name,
          buyerPhone: d.phone,
          buyerEmail: d.email || undefined,
        });
        return NextResponse.json({ ok: true, ref, redirect });
      }
      return NextResponse.json({
        ok: true,
        ref,
        qr: {
          image: vietQrImage(cfg, amount, ref),
          bank: cfg.vietqr.bank,
          account: cfg.vietqr.account,
          name: cfg.vietqr.name,
          amount,
          content: ref,
        },
      });
    }
    if (method === "momo") {
      const redirect = await momoCreate(cfg, {
        code,
        amount,
        info,
        redirectUrl: `${resultUrl}?gw=momo`,
        ipnUrl: `${origin}/api/payment/momo/ipn`,
        locale: d.locale,
      });
      return NextResponse.json({ ok: true, ref, redirect });
    }
    const redirect = await vnpayCreateUrl(cfg, {
      code,
      amount,
      info,
      returnUrl: `${resultUrl}?gw=vnpay`,
      ip,
      locale: d.locale,
      card: method === "card",
    });
    return NextResponse.json({ ok: true, ref, redirect });
  } catch (error) {
    console.error("[api/payment/create] gateway failed:", error);
    return NextResponse.json({ ok: false, error: "gateway_failed" }, { status: 502 });
  }
}
