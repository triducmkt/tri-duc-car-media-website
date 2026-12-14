/**
 * Server-only payment gateway adapters. Every channel is switched on by its
 * env vars (Cloudflare Worker secrets / .env.local); a channel without them is
 * hidden on /thanh-toan. No card data ever touches this site: the customer
 * pays on the gateway's own page and comes back to /thanh-toan/ket-qua.
 *
 *  vietqr — bank transfer. payOS (PAYOS_*) = QR with automatic confirmation;
 *           otherwise a static VietQR image (VIETQR_*), confirmed by hand.
 *  momo   — MoMo wallet (MOMO_*), one payment ≤ 50 million VND.
 *  vnpay  — VNPay: domestic ATM card / banking app QR (VNPAY_*).
 *  card   — Visa / Mastercard / JCB through the same VNPay merchant (INTCARD).
 *
 * Guide + env list: hq/10-PAYMENT-SYSTEM.md
 */
import { hmacSha256, hmacSha512, safeEqual } from "./crypto";
import type { MethodId } from "./items";

const env = (k: string) => (process.env[k] || "").trim();

export function paymentConfig() {
  const payos = { clientId: env("PAYOS_CLIENT_ID"), apiKey: env("PAYOS_API_KEY"), checksumKey: env("PAYOS_CHECKSUM_KEY") };
  const vietqr = { bank: env("VIETQR_BANK_ID"), account: env("VIETQR_ACCOUNT_NO"), name: env("VIETQR_ACCOUNT_NAME") };
  const momo = {
    partnerCode: env("MOMO_PARTNER_CODE"),
    accessKey: env("MOMO_ACCESS_KEY"),
    secretKey: env("MOMO_SECRET_KEY"),
    endpoint: env("MOMO_ENDPOINT") || "https://payment.momo.vn",
  };
  const vnpay = {
    tmnCode: env("VNPAY_TMN_CODE"),
    hashSecret: env("VNPAY_HASH_SECRET"),
    url: env("VNPAY_URL") || "https://pay.vnpay.vn/vpcpay.html",
    // Off by default: the merchant contract must include international cards.
    card: env("VNPAY_CARD_ENABLED") === "1",
  };
  const hasPayos = !!(payos.clientId && payos.apiKey && payos.checksumKey);
  const hasStaticQr = !!(vietqr.bank && vietqr.account);
  const hasMomo = !!(momo.partnerCode && momo.accessKey && momo.secretKey);
  const hasVnpay = !!(vnpay.tmnCode && vnpay.hashSecret);
  const enabled: Record<MethodId, boolean> = {
    vietqr: hasPayos || hasStaticQr,
    momo: hasMomo,
    vnpay: hasVnpay,
    card: hasVnpay && vnpay.card,
  };
  return { payos, vietqr, momo, vnpay, hasPayos, hasStaticQr, enabled };
}
export type PaymentConfig = ReturnType<typeof paymentConfig>;

/** Numeric order code — payOS needs an integer; others use it as text. */
export function newOrderCode() {
  return Math.floor(Date.now() / 1000) * 100 + Math.floor(Math.random() * 100);
}
export const orderRef = (code: number | string) => `TDM${code}`;

// ───────────────────────── VNPay (API 2.1.0) ─────────────────────────

function vnpDate(d: Date) {
  const t = new Date(d.getTime() + 7 * 3600_000); // GMT+7
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}${p(t.getUTCHours())}${p(t.getUTCMinutes())}${p(t.getUTCSeconds())}`;
}

/** VNPay signs the sorted, form-encoded query (spaces as "+"). */
function vnpQuery(params: Record<string, string>) {
  return Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined)
    .sort()
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k]).replace(/%20/g, "+")}`)
    .join("&");
}

export async function vnpayCreateUrl(
  cfg: PaymentConfig,
  o: { code: number; amount: number; info: string; returnUrl: string; ip: string; locale: "vi" | "en"; card: boolean },
) {
  const now = new Date();
  const params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: cfg.vnpay.tmnCode,
    vnp_Amount: String(o.amount * 100),
    vnp_CurrCode: "VND",
    vnp_TxnRef: String(o.code),
    vnp_OrderInfo: o.info.slice(0, 255),
    vnp_OrderType: "other",
    vnp_Locale: o.locale === "vi" ? "vn" : "en",
    vnp_ReturnUrl: o.returnUrl,
    vnp_IpAddr: o.ip || "127.0.0.1",
    vnp_CreateDate: vnpDate(now),
    vnp_ExpireDate: vnpDate(new Date(now.getTime() + 15 * 60_000)),
    vnp_BankCode: o.card ? "INTCARD" : "VNBANK",
  };
  const query = vnpQuery(params);
  const hash = await hmacSha512(cfg.vnpay.hashSecret, query);
  return `${cfg.vnpay.url}?${query}&vnp_SecureHash=${hash}`;
}

/** Verifies a VNPay return / IPN query. */
export async function vnpayVerify(cfg: PaymentConfig, search: URLSearchParams) {
  const given = search.get("vnp_SecureHash") || "";
  const params: Record<string, string> = {};
  search.forEach((v, k) => {
    if (k.startsWith("vnp_") && k !== "vnp_SecureHash" && k !== "vnp_SecureHashType") params[k] = v;
  });
  const valid = !!given && !!cfg.vnpay.hashSecret && safeEqual(await hmacSha512(cfg.vnpay.hashSecret, vnpQuery(params)), given);
  const paid = params.vnp_ResponseCode === "00" && params.vnp_TransactionStatus === "00";
  return {
    valid,
    paid,
    code: params.vnp_TxnRef || "",
    amount: Number(params.vnp_Amount || 0) / 100,
    tmnCode: params.vnp_TmnCode || "",
    bank: params.vnp_BankCode || "",
    transId: params.vnp_TransactionNo || "",
    responseCode: params.vnp_ResponseCode || "",
  };
}

// ───────────────────────── MoMo (API v2, captureWallet) ─────────────────────────

export async function momoCreate(
  cfg: PaymentConfig,
  o: { code: number; amount: number; info: string; redirectUrl: string; ipnUrl: string; locale: "vi" | "en" },
) {
  const { partnerCode, accessKey, secretKey, endpoint } = cfg.momo;
  const orderId = orderRef(o.code);
  const requestId = `${orderId}-${Date.now()}`;
  const requestType = "captureWallet";
  const extraData = "";
  const raw =
    `accessKey=${accessKey}&amount=${o.amount}&extraData=${extraData}&ipnUrl=${o.ipnUrl}&orderId=${orderId}` +
    `&orderInfo=${o.info}&partnerCode=${partnerCode}&redirectUrl=${o.redirectUrl}&requestId=${requestId}&requestType=${requestType}`;
  const signature = await hmacSha256(secretKey, raw);
  const r = await fetch(`${endpoint.replace(/\/$/, "")}/v2/gateway/api/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      partnerCode,
      partnerName: "Tri Duc Media",
      requestId,
      amount: o.amount,
      orderId,
      orderInfo: o.info,
      redirectUrl: o.redirectUrl,
      ipnUrl: o.ipnUrl,
      lang: o.locale,
      requestType,
      autoCapture: true,
      extraData,
      signature,
    }),
  });
  const data = (await r.json().catch(() => ({}))) as { resultCode?: number; payUrl?: string; message?: string };
  if (data.resultCode !== 0 || !data.payUrl) throw new Error(`momo_${data.resultCode ?? r.status}: ${data.message ?? ""}`);
  return data.payUrl;
}

const MOMO_RESULT_KEYS = [
  "amount", "extraData", "message", "orderId", "orderInfo", "orderType", "partnerCode",
  "payType", "requestId", "responseTime", "resultCode", "transId",
] as const;

/** Verifies MoMo redirect query params or IPN JSON body. */
export async function momoVerify(cfg: PaymentConfig, p: Record<string, unknown>) {
  const get = (k: string) => (p[k] === undefined || p[k] === null ? "" : String(p[k]));
  const raw = `accessKey=${cfg.momo.accessKey}&` + MOMO_RESULT_KEYS.map((k) => `${k}=${get(k)}`).join("&");
  const given = get("signature");
  const valid = !!given && !!cfg.momo.secretKey && safeEqual(await hmacSha256(cfg.momo.secretKey, raw), given);
  return {
    valid: valid && get("partnerCode") === cfg.momo.partnerCode,
    paid: get("resultCode") === "0",
    code: get("orderId").replace(/^TDM/, ""),
    amount: Number(get("amount") || 0),
    transId: get("transId"),
    message: get("message"),
  };
}

// ───────────────────────── payOS (VietQR with auto confirmation) ─────────────────────────

const PAYOS_API = "https://api-merchant.payos.vn/v2/payment-requests";

export async function payosCreate(
  cfg: PaymentConfig,
  o: { code: number; amount: number; description: string; returnUrl: string; cancelUrl: string; buyerName?: string; buyerPhone?: string; buyerEmail?: string },
) {
  const description = o.description.slice(0, 25);
  const raw = `amount=${o.amount}&cancelUrl=${o.cancelUrl}&description=${description}&orderCode=${o.code}&returnUrl=${o.returnUrl}`;
  const signature = await hmacSha256(cfg.payos.checksumKey, raw);
  const r = await fetch(PAYOS_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-client-id": cfg.payos.clientId, "x-api-key": cfg.payos.apiKey },
    body: JSON.stringify({
      orderCode: o.code,
      amount: o.amount,
      description,
      returnUrl: o.returnUrl,
      cancelUrl: o.cancelUrl,
      buyerName: o.buyerName || undefined,
      buyerPhone: o.buyerPhone || undefined,
      buyerEmail: o.buyerEmail || undefined,
      expiredAt: Math.floor(Date.now() / 1000) + 30 * 60,
      signature,
    }),
  });
  const data = (await r.json().catch(() => ({}))) as { code?: string; desc?: string; data?: { checkoutUrl?: string } };
  if (data.code !== "00" || !data.data?.checkoutUrl) throw new Error(`payos_${data.code ?? r.status}: ${data.desc ?? ""}`);
  return data.data.checkoutUrl;
}

/** Asks payOS for the real status (never trust the return URL alone). */
export async function payosStatus(cfg: PaymentConfig, code: string) {
  if (!/^\d{1,16}$/.test(code)) return null;
  const r = await fetch(`${PAYOS_API}/${code}`, {
    headers: { "x-client-id": cfg.payos.clientId, "x-api-key": cfg.payos.apiKey },
  });
  const data = (await r.json().catch(() => ({}))) as { code?: string; data?: { status?: string; amount?: number; amountPaid?: number } };
  if (data.code !== "00" || !data.data) return null;
  return { paid: data.data.status === "PAID", status: data.data.status || "", amount: data.data.amountPaid || data.data.amount || 0 };
}

/** payOS webhook: HMAC-SHA256 over the sorted `data` object. */
export async function payosVerifyWebhook(cfg: PaymentConfig, data: Record<string, unknown>, signature: string) {
  const raw = Object.keys(data)
    .sort()
    .map((k) => {
      const v = data[k];
      const s = v === null || v === undefined || v === "null" || v === "undefined" ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
      return `${k}=${s}`;
    })
    .join("&");
  return !!signature && !!cfg.payos.checksumKey && safeEqual(await hmacSha256(cfg.payos.checksumKey, raw), signature);
}

// ───────────────────────── static VietQR ─────────────────────────

export function vietQrImage(cfg: PaymentConfig, amount: number, content: string) {
  const { bank, account, name } = cfg.vietqr;
  const q = new URLSearchParams({ amount: String(amount), addInfo: content });
  if (name) q.set("accountName", name);
  return `https://img.vietqr.io/image/${encodeURIComponent(bank)}-${encodeURIComponent(account)}-compact2.png?${q}`;
}
