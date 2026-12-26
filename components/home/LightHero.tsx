import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Lockup } from "@/components/Lockup";

/**
 * Home hero since 12/11/2026 (anh Đức chọn nền sáng, docs/DESIGN-BRIEF.md):
 * pastel mesh background, dark lockup, gradient CTA, real footage stills as
 * white cards. Since 26/12/2026 it is the second screen: the film (HeroFilm)
 * opens the page, then the copy on the left and the stills on the right.
 * The previous dark scroll-footage hero is components/home/FootageHero.tsx.
 */
const ZALO_URL = "https://zalo.me/0769918685";
// Real stills of the 12/09/2025 working session (scripts/build-hero-frames.mjs).
const STILLS = ["/hero/d/001.webp", "/hero/d/040.webp", "/hero/d/085.webp"];

export function LightHero() {
  const tHero = useTranslations("systemHero");
  const t = useTranslations("reel");

  return (
    <section aria-label={tHero("ariaLabel")} className="hero-mesh relative overflow-hidden py-20 sm:py-28">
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
              reveal="view"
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
        <div className="w-full">
          <div className="grid w-full grid-cols-3 items-end gap-3 pt-6 sm:gap-5 sm:pt-10">
            {STILLS.map((src, i) => (
              <figure
                key={src}
                className={`card-premium is-static overflow-hidden rounded-3xl p-1.5 sm:p-2 ${
                  i === 1 ? "-translate-y-6 sm:-translate-y-10" : i === 0 ? "-rotate-2" : "rotate-2"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-[3/4] w-full rounded-[1.25rem] object-cover" loading="lazy" />
              </figure>
            ))}
          </div>
          <p className="mt-5 text-center text-xs text-ink-muted">{tHero("footageNote")}</p>
        </div>
      </div>
    </section>
  );
}
