/**
 * What a customer can pay for on /thanh-toan. Shared by the page (client) and
 * /api/payment/create (server). The server always recomputes the amount from
 * here, so a tampered client cannot change the price of a package.
 * Prices come from lib/servicesCatalog.ts (before VAT).
 */
import { COMBOS, SERVICES, type Locale } from "@/lib/servicesCatalog";

/** Payment plans of a monthly service (anh Đức 15/12): deposit ≥ 50% of month one,
 *  later months paid in full at the start of each month, or prepaid 6 / 12 months
 *  (6 months 15% off, 12 months 25% off; only the discounted total is shown). */
export type PlanId = "deposit" | "month" | "6m" | "12m";
export const PLAN_IDS: PlanId[] = ["deposit", "month", "6m", "12m"];
const PLAN_FACTOR: Record<PlanId, number> = { deposit: 0.5, month: 1, "6m": 6 * 0.85, "12m": 12 * 0.75 };
const PLAN_COVERS: Record<PlanId, { vi: string; en: string }> = {
  deposit: { vi: "cọc 50% tháng đầu", en: "50% first-month deposit" },
  month: { vi: "phí 1 tháng", en: "one month" },
  "6m": { vi: "trọn gói 6 tháng", en: "6 months prepaid" },
  "12m": { vi: "trọn gói 12 tháng", en: "12 months prepaid" },
};
/** Round to the nearest 100,000 VND so totals read cleanly. */
const round100k = (n: number) => Math.round(n / 100_000) * 100_000;

export type PayItem = {
  id: string; // "svc:<slug>" | "svc:<slug>:<plan>" | "combo:<key>"
  /** Card the item belongs to: "svc:<slug>" or "combo:<key>". */
  group: string;
  plan?: PlanId;
  /** Monthly list price, for the card ("28.000.000đ / tháng"). */
  monthly?: number;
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
  ...SERVICES.flatMap<PayItem>((s) =>
    s.price.unit === "month"
      ? PLAN_IDS.map((plan) => ({
          id: `svc:${s.slug}:${plan}`,
          group: `svc:${s.slug}`,
          plan,
          monthly: s.price.amount,
          kind: "service" as const,
          name: s.short,
          amount: round100k(s.price.amount * PLAN_FACTOR[plan]),
          covers: PLAN_COVERS[plan],
        }))
      : [
          {
            id: `svc:${s.slug}`,
            group: `svc:${s.slug}`,
            kind: "service" as const,
            name: s.short,
            amount: s.price.amount,
            covers: s.price.plus ? { vi: "phí triển khai", en: "setup fee" } : { vi: "trọn gói", en: "one-off" },
          },
        ],
  ),
  ...COMBOS.filter((c) => c.price !== null).map<PayItem>((c) => ({
    id: `combo:${c.key}`,
    group: `combo:${c.key}`,
    kind: "combo",
    name: c.name,
    amount: c.price as number,
    covers: { vi: `combo ${c.duration.vi}`, en: `combo ${c.duration.en}` },
  })),
];

/** Exact id, or the first plan of a card id ("svc:<slug>" → its deposit plan). */
export const payItemById = (id: string) => PAY_ITEMS.find((i) => i.id === id) ?? PAY_ITEMS.find((i) => i.group === id);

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
