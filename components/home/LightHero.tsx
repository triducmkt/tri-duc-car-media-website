import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Lockup } from "@/components/Lockup";
import { HeroFilm } from "./HeroFilm";

/**
 * Home hero since 12/11/2026 (anh Đức chọn nền sáng, docs/DESIGN-BRIEF.md):
 * pastel mesh background, dark lockup, gradient CTA. Since 26/12/2026 the
 * three stills are replaced by the 30-second film (HeroFilm): beside the copy
 * on desktop so it is on the first screen, under it on phones.
 * The previous dark scroll-footage hero is components/home/FootageHero.tsx.
 */
const ZALO_URL = "https://zalo.me/0769918685";
export function LightHero() {
  const tHero = useTranslations("systemHero");
  const t = useTranslations("reel");

  return (
    <section aria-label={tHero("ariaLabel")} className="hero-mesh relative overflow-hidden pb-20 pt-32 sm:pb-28 sm:pt-40">
      <div className="relative mx-auto flex w-full max-w-7xl flex-col items-center gap-10 px-6 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:px-8">
        <div className="flex w-full flex-col items-center gap-7 text-center">
          <span className="eyebrow-pill" data-tone="light">
            {tHero("open.eyebrow")}
          </span>
          <div className="w-full max-w-3xl">
            <Lockup
              as="h1"
              size="hero"
              tone="light"
              align="center"
              reveal="load"
              accent={tHero("open.accent")}
              anchor={tHero("open.lockupAnchor")}
            />
          </div>
          <p className="max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">{tHero("open.sub")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              href={ZALO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gradient inline-flex items-center gap-2 rounded-full bg-brand-500 px-6 py-3.5 text-sm font-bold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> {t("ctaZalo")}
            </a>
            <Link
              href="/booking"
              className="card-premium inline-flex items-center rounded-full px-6 py-3.5 text-sm font-semibold text-ink"
            >
              {t("ctaBook")}
            </Link>
          </div>
        </div>
        <HeroFilm />
      </div>
    </section>
  );
}
