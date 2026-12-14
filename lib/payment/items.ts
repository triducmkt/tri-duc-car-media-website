/**
 * What a customer can pay for on /thanh-toan. Shared by the page (client) and
 * /api/payment/create (server). The server always recomputes the amount from
 * here, so a tampered client cannot change the price of a package.
 * Prices come from lib/servicesCatalog.ts (before VAT).
 */
import { COMBOS, SERVICES, type Locale } from "@/lib/servicesCatalog";

export type PayItem = {
  id: string; // "svc:<slug>" | "combo:<key>"
  kind: "service" | "combo";
  name: { vi: string; en: string };
  amount: number; // VND charged now
  /** What the amount covers, e.g. "tháng đầu" / "trọn gói". */
  covers: { vi: string; en: string };
};

export const MIN_AMOUNT = 10_000;
export const MAX_AMOUNT = 2_000_000_000;
/** MoMo wallet (captureWallet) caps one payment at 50 million VND. */
export const MOMO_MAX = 50_000_000;

export const PAY_ITEMS: PayItem[] = [
  ...SERVICES.map<PayItem>((s) => ({
    id: `svc:${s.slug}`,
    kind: "service",
    name: s.short,
    amount: s.price.amount,
    covers:
      s.price.unit === "month"
        ? { vi: "phí tháng đầu", en: "first month" }
        : s.price.plus
          ? { vi: "phí triển khai", en: "setup fee" }
          : { vi: "trọn gói", en: "one-off" },
  })),
  ...COMBOS.filter((c) => c.price !== null).map<PayItem>((c) => ({
    id: `combo:${c.key}`,
    kind: "combo",
    name: c.name,
    amount: c.price as number,
    covers: { vi: `combo ${c.duration.vi}`, en: `combo ${c.duration.en}` },
  })),
];

export const payItemById = (id: string) => PAY_ITEMS.find((i) => i.id === id);

/** Accepts "he-thong-marketing-sales-cskh", "svc:…" or "combo:…" from ?goi=. */
export function payItemFromQuery(q: string | undefined | null) {
  if (!q) return undefined;
  return payItemById(q) ?? payItemById(`svc:${q}`) ?? payItemById(`combo:${q}`);
}

export type MethodId = "vietqr" | "momo" | "vnpay" | "card";
export const METHOD_IDS: MethodId[] = ["vietqr", "momo", "vnpay", "card"];

/** Strip Vietnamese marks; gateways (VNPay, bank transfer notes) want ASCII. */
export function ascii(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^A-Za-z0-9 .,:\-_/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function itemLabel(id: string | undefined, locale: Locale) {
  const it = id ? payItemById(id) : undefined;
  return it ? it.name[locale] : locale === "vi" ? "Theo báo giá" : "As quoted";
}
