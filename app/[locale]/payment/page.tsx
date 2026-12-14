import { getTranslations, setRequestLocale } from "next-intl/server";
import { PaymentStudio } from "@/components/payment/PaymentStudio";
import { paymentConfig } from "@/lib/payment/gateways";
import { METHOD_IDS, payItemFromQuery } from "@/lib/payment/items";

// Channels depend on runtime secrets (Cloudflare Worker), so render per request.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ locale: "vi" | "en" }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "payment" });
  return { title: t("title"), robots: { index: false, follow: true } };
}

export default async function PaymentPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: "vi" | "en" }>;
  searchParams: Promise<{ goi?: string; package?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const cfg = paymentConfig();
  const methods = METHOD_IDS.filter((m) => cfg.enabled[m]);
  const preset = payItemFromQuery(sp.goi ?? sp.package)?.id;

  return <PaymentStudio methods={methods} autoConfirm={cfg.hasPayos} preset={preset} />;
}
