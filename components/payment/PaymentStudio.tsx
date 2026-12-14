"use client";

import { FormEvent, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Building2, Check, Copy, CreditCard, Landmark, Lock, MessageCircle, QrCode, Wallet } from "lucide-react";
import { Container } from "@/components/Container";
import { FormStatus } from "@/components/forms/FormStatus";
import { trackEvent } from "@/lib/tracking/grid";
import { formatVnd, type Locale } from "@/lib/servicesCatalog";
import { MIN_AMOUNT, MOMO_MAX, PAY_ITEMS, type MethodId, type PayItem } from "@/lib/payment/items";

/** /thanh-toan — pick an item (package or quoted amount), payer, channel.
 *  Channels shown = those configured on the server (lib/payment/gateways.ts).
 *  Copy: messages → payment. Tracking: pay_pick / pay_start / pay_qr_done. */

const ZALO_URL = "https://zalo.me/0769918685";
const ICONS: Record<MethodId, typeof QrCode> = { vietqr: QrCode, momo: Wallet, vnpay: Landmark, card: CreditCard };

type Qr = { image: string; bank: string; account: string; name: string; amount: number; content: string };

const input =
  "min-h-12 w-full rounded-xl border border-ink/10 bg-white px-4 text-[16px] text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/25";

export function PaymentStudio({ methods, autoConfirm, preset }: { methods: MethodId[]; autoConfirm: boolean; preset?: string }) {
  const t = useTranslations("payment");
  const locale = useLocale() as Locale;

  const [mode, setMode] = useState<"package" | "quote">("package");
  const [itemId, setItemId] = useState<string | undefined>(preset);
  const [typed, setTyped] = useState("");
  const [method, setMethod] = useState<MethodId | undefined>(methods[0]);
  const [invoice, setInvoice] = useState(false);
  // Arriving from a service page (?goi=) → show only that package; "Đổi gói" opens the list.
  const [collapsed, setCollapsed] = useState(!!preset);
  const [status, setStatus] = useState<"idle" | "sending" | "err">("idle");
  const [qr, setQr] = useState<{ ref: string; qr: Qr; name: string } | null>(null);
  const [qrDone, setQrDone] = useState(false);
  const [copied, setCopied] = useState("");

  const item = mode === "package" ? PAY_ITEMS.find((i) => i.id === itemId) : undefined;
  const typedAmount = Number(typed.replace(/\D/g, "")) || 0;
  const amount = mode === "package" ? (item?.amount ?? 0) : typedAmount;
  const amountOk = amount >= MIN_AMOUNT;
  const momoBlocked = amount > MOMO_MAX;
  const effectiveMethod = method === "momo" && momoBlocked ? undefined : method;
  const money = (n: number) => formatVnd(n, locale);

  // One card per service / combo; a monthly service's plans show under the list.
  const cards = (kind: PayItem["kind"]) => PAY_ITEMS.filter((i) => i.kind === kind && PAY_ITEMS.find((j) => j.group === i.group) === i);
  const services = useMemo(() => cards("service"), []);
  const combos = useMemo(() => cards("combo"), []);
  const plans = item?.plan ? PAY_ITEMS.filter((i) => i.group === item.group) : [];
  const pickCard = (card: PayItem) => {
    const same = PAY_ITEMS.find((i) => i.group === card.group && i.plan && i.plan === item?.plan);
    const next = same ?? card;
    setItemId(next.id);
    trackEvent("pay_pick", { item: next.id });
  };
  const planPicker = () => plans.length ? (
    <div className="flex flex-col gap-2.5">
      <p className="text-sm font-semibold text-ink-muted">{t("planLabel")}</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {plans.map((p) => {
          const on = p.id === itemId;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setItemId(p.id);
                trackEvent("pay_pick", { item: p.id });
              }}
              className={choice(on)}
            >
              <span className={radioDot(on)}>{on ? <Check size={12} strokeWidth={3} aria-hidden /> : null}</span>
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold leading-snug">{t(`plans.${p.plan}.label`)}</span>
                <span className="mt-1 font-display text-[15px] font-bold text-brand-700">{money(p.amount)}</span>
                <span className="mt-0.5 text-xs leading-snug text-ink-muted">{t(`plans.${p.plan}.detail`)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!amountOk || !effectiveMethod) return;
    const f = new FormData(e.currentTarget);
    const body = {
      method: effectiveMethod,
      item: mode === "package" ? itemId : "",
      amount: mode === "quote" ? typedAmount : undefined,
      quote: mode === "quote" ? String(f.get("quote") || "") : "",
      name: String(f.get("name") || ""),
      phone: String(f.get("phone") || ""),
      email: String(f.get("email") || ""),
      company: invoice ? String(f.get("company") || "") : "",
      taxCode: invoice ? String(f.get("taxCode") || "") : "",
      address: invoice ? String(f.get("address") || "") : "",
      locale,
    };
    setStatus("sending");
    trackEvent("pay_start", { method: effectiveMethod, mode, amount });
    try {
      const r = await fetch("/api/payment/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await r.json()) as { ok: boolean; ref?: string; redirect?: string; qr?: Qr };
      if (!data.ok) throw new Error("create_failed");
      if (data.redirect) {
        window.location.assign(data.redirect);
        return;
      }
      if (data.qr && data.ref) {
        setQr({ ref: data.ref, qr: data.qr, name: body.name });
        setStatus("idle");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      throw new Error("no_target");
    } catch {
      setStatus("err");
    }
  }

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(""), 1600);
    } catch {
      /* clipboard blocked — the value is still visible */
    }
  }

  async function confirmTransfer() {
    if (!qr) return;
    setQrDone(true);
    trackEvent("pay_qr_done", { ref: qr.ref });
    fetch("/api/payment/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: qr.ref, name: qr.name }),
    }).catch(() => {});
  }

  const choice = (on: boolean) =>
    `relative flex w-full items-start gap-3 rounded-2xl border bg-white p-4 text-left transition-all ${
      on
        ? "border-brand-500 shadow-[0_12px_28px_-14px_rgba(1,92,224,0.45)] ring-2 ring-brand-500/20"
        : "border-ink/10 hover:border-brand-500/50"
    }`;
  const radioDot = (on: boolean) =>
    `mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
      on ? "border-brand-600 bg-brand-600 text-white" : "border-ink/20"
    }`;

  // ── Static VietQR panel (no payOS): QR + bank details + "I have transferred".
  if (qr) {
    const rows: [string, string, string][] = [
      [t("qrBank"), qr.qr.bank, "bank"],
      [t("qrAccount"), qr.qr.account, "account"],
      [t("qrName"), qr.qr.name, "name"],
      [t("qrAmount"), money(qr.qr.amount), "amount"],
      [t("qrContent"), qr.qr.content, "content"],
    ];
    return (
      <section className="hero-mesh relative pb-20 pt-28 text-ink sm:pb-24 sm:pt-32">
        <Container className="max-w-3xl">
          <div className="card-premium is-static rounded-3xl p-6 sm:p-10">
            {qrDone ? (
              <div className="flex flex-col items-start gap-5">
                <FormStatus type="success" title={t("qrThanksTitle")} body={t("qrThanksBody")} />
                <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="btn-gradient inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white">
                  <MessageCircle size={16} aria-hidden /> {t("zalo")}
                </a>
              </div>
            ) : (
              <div className="grid items-start gap-8 sm:grid-cols-[240px_1fr]">
                <div className="flex flex-col items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qr.qr.image} alt={t("qrTitle")} width={240} height={240} className="h-60 w-60 rounded-2xl border border-ink/10 bg-white object-contain p-2" />
                  <span className="text-xs text-ink-muted">{qr.ref}</span>
                </div>
                <div className="flex flex-col gap-4">
                  <div>
                    <h1 className="font-serif text-2xl font-bold sm:text-3xl">{t("qrTitle")}</h1>
                    <p className="mt-1 text-ink-muted">{t("qrSub")}</p>
                  </div>
                  <dl className="divide-y divide-ink/5 rounded-2xl border border-ink/10">
                    {rows
                      .filter(([, v]) => v)
                      .map(([label, value, key]) => (
                        <div key={key} className="flex items-center justify-between gap-3 px-4 py-3">
                          <dt className="text-sm text-ink-muted">{label}</dt>
                          <dd className="flex items-center gap-2 text-right font-display font-semibold">
                            <span className={key === "content" ? "text-brand-700" : ""}>{value}</span>
                            {key === "account" || key === "content" ? (
                              <button type="button" onClick={() => copy(key === "account" ? qr.qr.account : qr.qr.content, key)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-brand-600 hover:bg-brand-50" aria-label={`${t("copy")} ${label}`}>
                                {copied === key ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                                {copied === key ? t("copied") : t("copy")}
                              </button>
                            ) : null}
                          </dd>
                        </div>
                      ))}
                  </dl>
                  <p className="text-sm text-ink-muted">{t("qrContentHint")}</p>
                  <div className="flex flex-wrap gap-3">
                    <button type="button" onClick={confirmTransfer} className="btn-gradient inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-bold text-white">
                      <Check size={18} aria-hidden /> {t("qrDone")}
                    </button>
                    <button type="button" onClick={() => setQr(null)} className="inline-flex min-h-12 items-center rounded-full px-5 font-semibold text-ink-muted hover:text-ink">
                      {t("qrBack")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="hero-mesh relative pb-20 pt-28 text-ink sm:pb-24 sm:pt-32">
      <Container className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <p className="eyebrow-pill" data-tone="light">{t("eyebrow")}</p>
          <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl lg:text-[44px]">{t("heading")}</h1>
          <p className="max-w-2xl text-ink-muted sm:text-lg">{t("sub")}</p>
        </div>

        {methods.length === 0 ? (
          <div className="card-premium is-static flex flex-col items-start gap-4 rounded-3xl p-6 sm:p-8 lg:col-span-2">
            <p className="text-ink-muted">{t("noMethods")}</p>
            <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="btn-gradient inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white">
              <MessageCircle size={16} aria-hidden /> {t("zalo")}
            </a>
          </div>
        ) : (
          <>
            <form id="pay-form" onSubmit={onSubmit} className="card-premium is-static flex flex-col gap-9 rounded-3xl p-5 sm:p-8">
              {/* 1 — item */}
              <fieldset className="flex flex-col gap-4">
                <legend className="mb-4 font-display text-lg font-semibold">{t("step1")}</legend>
                <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-paper-soft p-1">
                  {(["package", "quote"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => setMode(m)}
                      className={`min-h-11 rounded-xl px-3 text-sm font-semibold transition ${mode === m ? "bg-white text-ink shadow-sm" : "text-ink-muted hover:text-ink"}`}
                    >
                      {m === "package" ? t("tabPackage") : t("tabQuote")}
                    </button>
                  ))}
                </div>

                {mode === "package" && collapsed && item ? (
                  <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3 rounded-2xl bg-paper-soft p-4 sm:flex-1">
                      <span className={radioDot(true)}><Check size={12} strokeWidth={3} aria-hidden /></span>
                      <span className="flex min-w-0 flex-col">
                        <span className="font-semibold leading-snug">{item.name[locale]}</span>
                        <span className="mt-1 font-display text-[15px] font-bold text-brand-700">
                          {item.monthly ? (
                            <>
                              {money(item.monthly)} <span className="font-sans text-xs font-medium text-ink-muted">{t("perMonth")}</span>
                            </>
                          ) : (
                            <>
                              {money(item.amount)} <span className="font-sans text-xs font-medium text-ink-muted">· {item.covers[locale]}</span>
                            </>
                          )}
                        </span>
                      </span>
                    </div>
                    <button type="button" onClick={() => setCollapsed(false)} className="min-h-11 rounded-xl bg-brand-50 px-5 text-sm font-semibold text-brand-700 hover:bg-brand-100">
                      {t("changePackage")}
                    </button>
                  </div>
                  {planPicker()}
                  </div>
                ) : mode === "package" ? (
                  <div className="flex flex-col gap-5">
                    {[
                      [t("groupServices"), services],
                      [t("groupCombos"), combos],
                    ].map(([label, list]) => (
                      <div key={label as string} className="flex flex-col gap-2.5">
                        <p className="text-sm font-semibold text-ink-muted">{label as string}</p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {(list as typeof PAY_ITEMS).map((it) => {
                            const on = item?.group === it.group;
                            return (
                              <button
                                key={it.id}
                                type="button"
                                aria-pressed={on}
                                onClick={() => pickCard(it)}
                                className={choice(on)}
                              >
                                <span className={radioDot(on)}>{on ? <Check size={12} strokeWidth={3} aria-hidden /> : null}</span>
                                <span className="flex min-w-0 flex-col">
                                  <span className="font-semibold leading-snug">{it.name[locale]}</span>
                                  <span className="mt-1 font-display text-[15px] font-bold text-brand-700">
                                    {it.monthly ? (
                                      <>
                                        {money(it.monthly)} <span className="font-sans text-xs font-medium text-ink-muted">{t("perMonth")}</span>
                                      </>
                                    ) : (
                                      <>
                                        {money(it.amount)} <span className="font-sans text-xs font-medium text-ink-muted">· {it.covers[locale]}</span>
                                      </>
                                    )}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    {planPicker()}
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-semibold text-ink-muted">{t("amountLabel")}</span>
                      <input
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder={t("amountPh")}
                        value={typedAmount ? new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US").format(typedAmount) : ""}
                        onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 10))}
                        className={`${input} font-display text-lg font-bold`}
                      />
                      <span className="text-xs text-ink-muted">
                        {typed && !amountOk ? t("amountMin", { min: money(MIN_AMOUNT) }) : t("amountHint")}
                      </span>
                    </label>
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-semibold text-ink-muted">{t("quotePh")}</span>
                      <input name="quote" maxLength={60} autoComplete="off" className={input} />
                    </label>
                  </div>
                )}
              </fieldset>

              {/* 2 — payer */}
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-4 font-display text-lg font-semibold">{t("step2")}</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input name="name" required maxLength={120} autoComplete="name" placeholder={t("namePh")} aria-label={t("namePh")} className={input} />
                  <input name="phone" required type="tel" inputMode="tel" pattern="[0-9+\s.\-()]{8,30}" autoComplete="tel" placeholder={t("phonePh")} aria-label={t("phonePh")} className={input} />
                  <input name="email" type="email" required={invoice} maxLength={200} autoComplete="email" placeholder={invoice ? t("emailInvoicePh") : t("emailPh")} aria-label={invoice ? t("emailInvoicePh") : t("emailPh")} className={`${input} sm:col-span-2`} />
                </div>
                <label className="mt-1 inline-flex w-fit cursor-pointer items-center gap-2.5 text-sm font-semibold">
                  <input type="checkbox" checked={invoice} onChange={(e) => setInvoice(e.target.checked)} className="h-5 w-5 accent-brand-600" />
                  <Building2 size={16} className="text-ink-muted" aria-hidden /> {t("invoice")}
                </label>
                {invoice ? (
                  <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
                    <input name="company" required maxLength={200} autoComplete="organization" placeholder={t("companyPh")} aria-label={t("companyPh")} className={input} />
                    <input name="taxCode" required maxLength={20} inputMode="numeric" placeholder={t("taxPh")} aria-label={t("taxPh")} className={input} />
                    <input name="address" required maxLength={300} autoComplete="street-address" placeholder={t("addressPh")} aria-label={t("addressPh")} className={`${input} sm:col-span-2`} />
                  </div>
                ) : null}
              </fieldset>

              {/* 3 — channel */}
              <fieldset className="flex flex-col gap-3">
                <legend className="mb-4 font-display text-lg font-semibold">{t("step3")}</legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {methods.map((m) => {
                    const Icon = ICONS[m];
                    const blocked = m === "momo" && momoBlocked;
                    const on = method === m && !blocked;
                    return (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={on}
                        disabled={blocked}
                        onClick={() => setMethod(m)}
                        className={`${choice(on)} items-center disabled:cursor-not-allowed disabled:opacity-45`}
                      >
                        <span className="icon-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white">
                          <Icon size={20} aria-hidden />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col items-start">
                          <span className="font-semibold leading-snug">{t(`methods.${m}.label`)}</span>
                          <span className="text-xs text-ink-muted">{t(`methods.${m}.detail`)}</span>
                          <span className={`mt-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${m === "vietqr" ? "bg-leaf-500/10 text-leaf-600" : "bg-paper-soft text-ink-muted"}`}>
                            {blocked ? t("momoOver") : m === "vietqr" && autoConfirm ? t("autoConfirm") : t(`methods.${m}.fee`)}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {momoBlocked && methods.includes("momo") ? <p className="hidden text-sm text-ink-muted sm:block">{t("momoLimit")}</p> : null}
              </fieldset>

              {status === "err" ? <FormStatus type="error" title={t("errTitle")} body={t("errBody")} /> : null}

              {/* Pay button inside the form on phones; the summary card holds it on desktop. */}
              <div className="flex flex-col gap-2 lg:hidden">
                <div className="flex items-end justify-between gap-3 rounded-2xl bg-paper-soft px-4 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-semibold">{mode === "package" ? (item ? item.name[locale] : "—") : t("tabQuote")}</p>
                    <p className="truncate text-xs text-ink-muted">{effectiveMethod ? t(`methods.${effectiveMethod}.label`) : "—"}</p>
                  </div>
                  <p className="shrink-0 font-display text-xl font-bold">{amountOk ? money(amount) : "—"}</p>
                </div>
                <p className="px-1 text-xs leading-relaxed text-ink-muted">{t("vatNote")}</p>
                <PayButton t={t} amount={amount} ok={amountOk && !!effectiveMethod} sending={status === "sending"} money={money} />
                <p className="text-xs text-ink-muted">{t("agree")}</p>
              </div>
            </form>

            {/* Summary */}
            <aside className="lg:sticky lg:top-24 lg:self-start">
              <div className="card-premium is-static flex flex-col gap-5 rounded-3xl p-6">
                <p className="hidden font-display text-sm font-semibold uppercase tracking-[0.12em] text-ink-muted lg:block">{t("summary")}</p>
                <dl className="hidden flex-col gap-3 text-sm lg:flex">
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">{t("summaryItem")}</dt>
                    <dd className="text-right font-semibold">{mode === "package" ? (item ? item.name[locale] : "—") : t("tabQuote")}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-ink-muted">{t("summaryMethod")}</dt>
                    <dd className="text-right font-semibold">{effectiveMethod ? t(`methods.${effectiveMethod}.label`) : "—"}</dd>
                  </div>
                </dl>
                <div className="hidden border-t border-ink/10 pt-4 lg:block">
                  <p className="text-sm text-ink-muted">{t("summaryTotal")}</p>
                  <p className="font-display text-3xl font-bold tracking-tight">{amountOk ? money(amount) : "—"}</p>
                  {item ? <p className="text-xs text-ink-muted">{item.covers[locale]}</p> : null}
                </div>
                <div className="hidden flex-col gap-2 lg:flex">
                  <PayButton t={t} amount={amount} ok={amountOk && !!effectiveMethod} sending={status === "sending"} money={money} />
                  <p className="text-xs leading-relaxed text-ink-muted">{t("agree")}</p>
                  <p className="rounded-xl bg-paper-soft p-3 text-[13px] leading-relaxed text-ink-muted">{t("vatNote")}</p>
                </div>
                                <ul className="flex flex-col gap-2 text-sm">
                  {(t.raw("trust") as string[]).map((line) => (
                    <li key={line} className="inline-flex items-center gap-2">
                      <Lock size={14} className="text-leaf-500" aria-hidden /> {line}
                    </li>
                  ))}
                </ul>
                <a href={ZALO_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-500/30 text-sm font-semibold text-brand-700 hover:bg-brand-50">
                  <MessageCircle size={16} aria-hidden /> {t("zalo")}
                </a>
              </div>
            </aside>
          </>
        )}
      </Container>
    </section>
  );
}

function PayButton({
  t,
  amount,
  ok,
  sending,
  money,
}: {
  t: ReturnType<typeof useTranslations>;
  amount: number;
  ok: boolean;
  sending: boolean;
  money: (n: number) => string;
}) {
  return (
    <button
      type="submit"
      form="pay-form"
      disabled={!ok || sending}
      className="btn-gradient inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl px-6 text-base font-bold text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
    >
      <Lock size={17} aria-hidden />
      {sending ? t("paying") : ok ? t("pay", { amount: money(amount) }) : t("payEmpty")}
    </button>
  );
}
