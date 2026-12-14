import { getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle, CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { Container } from "@/components/Container";
import { Link } from "@/i18n/navigation";
import { momoVerify, paymentConfig, payosStatus, vnpayVerify } from "@/lib/payment/gateways";
import { formatVnd } from "@/lib/servicesCatalog";

/** Where VNPay / MoMo / payOS send the customer back. The status shown is
 *  verified server-side (signature, or a status call for payOS). */
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: "vi" | "en" }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "payment.result" });
  return { title: t("title"), robots: { index: false, follow: false } };
}

type State = "ok" | "fail" | "pending" | "unknown";

export default async function PaymentResultPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: "vi" | "en" }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "payment.result" });
  const tm = await getTranslations({ locale, namespace: "payment.methods" });
  const raw = await searchParams;
  const sp = new URLSearchParams();
  Object.entries(raw).forEach(([k, v]) => typeof v === "string" && sp.set(k, v));

  const cfg = paymentConfig();
  let state: State = "unknown";
  let order = "";
  let amount = 0;
  let channel = "";

  try {
    const gw = sp.get("gw");
    if (gw === "vnpay") {
      const r = await vnpayVerify(cfg, sp);
      channel = r.bank === "INTCARD" || /VISA|MASTER|JCB|AMEX/i.test(r.bank) ? tm("card.label") : tm("vnpay.label");
      if (r.valid) {
        state = r.paid ? "ok" : "fail";
        order = `TDM${r.code}`;
        amount = r.amount;
      }
    } else if (gw === "momo") {
      const r = await momoVerify(cfg, Object.fromEntries(sp));
      channel = tm("momo.label");
      if (r.valid) {
        state = r.paid ? "ok" : "fail";
        order = `TDM${r.code}`;
        amount = r.amount;
      }
    } else if (gw === "payos") {
      channel = tm("vietqr.label");
      const code = sp.get("orderCode") || "";
      const r = cfg.hasPayos ? await payosStatus(cfg, code) : null;
      if (r) {
        order = `TDM${code}`;
        amount = r.amount;
        state = r.paid ? "ok" : r.status === "PENDING" || r.status === "PROCESSING" ? (sp.get("cancel") ? "fail" : "pending") : "fail";
      }
    }
  } catch (error) {
    console.error("[payment/result] verify failed:", error);
  }

  const view = {
    ok: { Icon: CheckCircle2, tone: "bg-leaf-500/10 text-leaf-600", title: t("okTitle"), body: t("okBody") },
    fail: { Icon: AlertTriangle, tone: "bg-red-50 text-red-700", title: t("failTitle"), body: t("failBody") },
    pending: { Icon: Clock, tone: "bg-brand-50 text-brand-700", title: t("pendingTitle"), body: t("pendingBody") },
    unknown: { Icon: AlertTriangle, tone: "bg-paper-soft text-ink-muted", title: t("unknownTitle"), body: t("unknownBody") },
  }[state];

  return (
    <section className="hero-mesh relative min-h-[70vh] pb-20 pt-28 text-ink sm:pt-32">
      <Container className="max-w-xl">
        <div className="card-premium is-static flex flex-col items-center gap-5 rounded-3xl p-8 text-center sm:p-10">
          <span className={`flex h-16 w-16 items-center justify-center rounded-full ${view.tone}`}>
            <view.Icon size={32} aria-hidden />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-bold sm:text-3xl">{view.title}</h1>
            <p className="mt-2 text-ink-muted">{view.body}</p>
          </div>
          {order ? (
            <dl className="w-full divide-y divide-ink/5 rounded-2xl border border-ink/10 text-sm">
              {[
                [t("order"), order],
                [t("amount"), amount ? formatVnd(amount, locale) : "—"],
                [t("channel"), channel],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-ink-muted">{k}</dt>
                  <dd className="font-display font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {state === "ok" || state === "pending" ? <p className="text-sm font-semibold text-ink">{t("next")}</p> : null}
          <div className="flex flex-col items-center gap-3">
            {state === "fail" || state === "unknown" ? (
              <Link href="/payment" className="btn-gradient inline-flex min-h-12 items-center rounded-full px-6 font-bold text-white">
                {t("retry")}
              </Link>
            ) : (
              <a href="https://zalo.me/0769918685" target="_blank" rel="noopener noreferrer" className="btn-gradient inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-bold text-white">
                <MessageCircle size={16} aria-hidden /> {order ? t("zaloOrder") : "Zalo"}
              </a>
            )}
            {state === "fail" || state === "unknown" ? (
              <a href="https://zalo.me/0769918685" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 px-4 text-sm font-semibold text-brand-700 hover:underline">
                <MessageCircle size={16} aria-hidden /> Zalo
              </a>
            ) : (
              <Link href="/" className="inline-flex min-h-11 items-center px-4 text-sm font-semibold text-ink-muted hover:text-ink">
                {t("home")}
              </Link>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
