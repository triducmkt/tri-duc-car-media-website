"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { trackEvent, TRACK_READY_EVENT } from "@/lib/tracking/grid";

/**
 * Hero film "30 ngày vắng chủ" (30 s, design/hero-trailer).
 *
 * Dwell to play (anh Đức, 26/12/2026): when a visitor stops with the film on
 * screen, a 3-second ring counts down, then the film plays. Scrolling on
 * cancels it. Autoplay is always muted (browsers block sound without a tap);
 * "Xem ngay" and "Bật tiếng" play it from the start with the voice.
 *
 * Opening screen of the home page, edge to edge (anh Đức, 26/12/2026): 16:9 on
 * landscape screens, 9:16 on portrait ones, never cropped. Above Full HD the
 * film stays 1920×1080 with rounded corners and a shadow, so it is never
 * enlarged and blurred. Sizes: .film-stage / .film-frame in app/globals.css.
 * While it plays edge to edge the site header slides away (scrolling, the
 * mouse or the keyboard brings it back).
 *
 * The file is requested only when the countdown starts. Reduced motion / data saver: button only.
 *
 * Tracking: every step sends a hero_film_* event (hq/05-TRACKING-SYSTEM.md).
 */
const COUNT_S = 3;
const SETTLE_MS = 350; // no scrolling for this long = the visitor has stopped
const SHOW = 0.6; // share of the film that must be on screen to start
const HIDE = 0.35; // below this it is off screen: pause
const MOVED_PX = 60; // scrolling this far during the countdown = moving on: cancel
const OUTRO_AT = 25.9; // last scene: the corner controls would cover its headline and portrait (a tap still pauses)
const CARD_AT = 28; // from here the Zalo button is drawn in the film itself
const ZALO_URL = "https://zalo.me/0769918685";
const PHONE = "0769918685";
const RING = 2 * Math.PI * 34;

type Cut = "ngang" | "doc";
/** Synchronous copy first: it also works in the browsers inside Zalo and Facebook, and before the new tab takes the focus. */
async function copyText(text: string): Promise<boolean> {
  const box = document.createElement("textarea");
  box.value = text;
  box.readOnly = true;
  box.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  document.body.appendChild(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    /* fall through to the async API */
  }
  box.remove();
  if (ok) return true;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

type Phase = "idle" | "counting" | "playing" | "paused" | "ended";

const pickCut = (): Cut => (window.matchMedia("(orientation: portrait)").matches ? "doc" : "ngang");

export function HeroFilm() {
  const t = useTranslations("heroFilm");
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [count, setCount] = useState(COUNT_S);
  const [muted, setMuted] = useState(true);
  const [started, setStarted] = useState(false);
  const [card, setCard] = useState(false);
  // The cut that was loaded keeps its own frame, also when the phone is turned.
  const [cut, setCut] = useState<Cut | null>(null);
  const [outro, setOutro] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 5000);
    return () => window.clearTimeout(id);
  }, [copied]);

  // Values the listeners need without re-subscribing.
  const s = useRef({ phase: "idle" as Phase, autoPaused: false, dismissed: false, viewed: false, countAt: 0, countY: 0, watched: 0, last: 0, sent: 0, marks: 0 });
  const setPhase = useCallback((p: Phase) => {
    s.current.phase = p;
    setPhaseState(p);
  }, []);

  const send = useCallback((step: string, props: Record<string, string | number | boolean> = {}) => {
    const v = videoRef.current;
    trackEvent(`hero_film_${step}`, {
      cut: v?.dataset.cut ?? pickCut(),
      sec: Math.round((v?.currentTime ?? 0) * 10) / 10,
      sound: v ? !v.muted : false,
      ...props,
    });
  }, []);

  const load = useCallback(() => {
    const v = videoRef.current;
    if (!v || v.dataset.cut) return;
    const picked = pickCut();
    v.dataset.cut = picked;
    setCut(picked);
    v.src = `/video/hero-film-${picked}-v1.mp4`;
    v.load();
  }, []);

  const play = useCallback(
    async (how: "auto" | "now" | "replay" | "resume", sound: boolean) => {
      const v = videoRef.current;
      if (!v) return;
      load();
      v.muted = !sound;
      setMuted(!sound);
      if (how === "now" || how === "replay") {
        v.currentTime = 0;
        s.current.marks = 0;
      }
      s.current.autoPaused = false;
      setCard(false);
      setPhase("playing");
      try {
        await v.play();
        setStarted(true);
        send("play", { how });
      } catch (err) {
        // AbortError = paused again before it began (visitor scrolled away).
        if ((err as Error).name === "AbortError") return;
        setPhase(v.currentTime > 0 ? "paused" : "idle");
        s.current.dismissed = true; // do not count down in a loop on a browser that refuses
        send("error", { message: (err as Error).name });
      }
    },
    [load, send, setPhase],
  );

  // On-screen share + "has the visitor stopped?" → countdown / cancel / pause.
  useEffect(() => {
    const box = boxRef.current;
    const video = videoRef.current;
    if (!box || !video) return;
    const st = s.current;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const manualOnly = window.matchMedia("(prefers-reduced-motion: reduce)").matches || conn?.saveData === true;
    let settle = 0;
    let tick = 0;

    const share = () => {
      const r = box.getBoundingClientRect();
      const seen = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      return Math.max(0, seen) / Math.min(r.height, window.innerHeight);
    };
    const announce = () => {
      if (share() < 0.5) return;
      st.viewed = true;
      send("view", { auto: !manualOnly });
    };
    const cancel = (why: string) => {
      window.clearInterval(tick);
      if (st.phase !== "counting") return;
      setPhase("idle");
      send("skip", { why, atMs: Math.round(performance.now() - st.countAt) });
    };
    const begin = () => {
      if (st.phase !== "idle" || st.dismissed || manualOnly || document.hidden || share() < SHOW) return;
      load();
      st.countAt = performance.now();
      st.countY = window.scrollY;
      setCount(COUNT_S);
      setPhase("counting");
      send("countdown");
      window.clearInterval(tick);
      tick = window.setInterval(() => {
        if (st.phase !== "counting") return window.clearInterval(tick);
        const left = COUNT_S - (performance.now() - st.countAt) / 1000;
        // One clock for the ring and the number: a slow phone cannot show them out of step.
        ringRef.current?.style.setProperty("stroke-dashoffset", String((RING * Math.max(0, left)) / COUNT_S));
        if (left > 0) return setCount(Math.ceil(left));
        window.clearInterval(tick);
        void play("auto", false);
      }, 100);
    };
    const check = () => {
      const v = share();
      if (!st.viewed) announce();
      if (st.phase === "counting" && (v < HIDE || Math.abs(window.scrollY - st.countY) > MOVED_PX)) cancel("scroll");
      if (v < HIDE) {
        if (st.phase === "playing") {
          st.autoPaused = true;
          video.pause();
          setPhase("paused");
          send("pause", { how: "scroll" });
        }
      }
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        if (st.phase === "paused" && st.autoPaused && share() >= SHOW) void play("resume", !video.muted);
        else begin();
      }, SETTLE_MS);
    };
    const report = () => {
      const sec = Math.round(st.watched);
      if (sec > st.sent) send("watch", { watched: sec });
      st.sent = Math.max(st.sent, sec);
    };
    const onVisibility = () => {
      if (!document.hidden) return check();
      cancel("tab");
      if (st.phase === "playing") {
        st.autoPaused = true;
        video.pause();
        setPhase("paused");
        send("pause", { how: "tab" });
      }
      report();
    };
    const onReady = () => {
      // Seen before consent was given: that view was not recorded, so send it again.
      if (st.viewed) send("view", { auto: !manualOnly });
      else announce();
      if (st.phase === "playing") send("play", { how: "before-consent" });
    };

    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    window.addEventListener(TRACK_READY_EVENT, onReady);
    // Capture: runs before the tracker's own listener sends its last batch.
    window.addEventListener("pagehide", report, { capture: true });
    document.addEventListener("visibilitychange", onVisibility, { capture: true });
    check();
    return () => {
      report();
      window.clearTimeout(settle);
      window.clearInterval(tick);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      window.removeEventListener(TRACK_READY_EVENT, onReady);
      window.removeEventListener("pagehide", report, { capture: true });
      document.removeEventListener("visibilitychange", onVisibility, { capture: true });
    };
  }, [load, play, send, setPhase]);

  // Edge to edge the header would cover the film: hide it while the film plays.
  // Phones keep it hidden until the visitor scrolls, because the end card starts at the very top.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const immersive = cut === "doc" ? started : phase === "playing";
    let timer = 0;
    const sync = (reveal: boolean) => {
      const top = box.getBoundingClientRect().top; // framed (large) screens start below the header
      document.documentElement.toggleAttribute("data-film-on", immersive && !reveal && top <= 0 && top > -40);
    };
    const onScroll = () => sync(false);
    const onMouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      sync(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => sync(false), 2500);
    };
    sync(false);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMouse);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMouse);
      document.documentElement.removeAttribute("data-film-on");
    };
  }, [cut, phase, started]);

  function onTime() {
    const v = videoRef.current;
    if (!v) return;
    const st = s.current;
    const step = v.currentTime - st.last;
    if (step > 0 && step < 1.5) st.watched += step; // seeks and restarts do not count
    st.last = v.currentTime;
    const pct = (v.currentTime / (v.duration || 30)) * 100;
    for (const mark of [25, 50, 75]) {
      if (pct >= mark && st.marks < mark) {
        st.marks = mark;
        send("progress", { value: mark });
      }
    }
    setCard(v.currentTime >= CARD_AT);
    setOutro(v.currentTime >= OUTRO_AT);
  }
  function onEnded() {
    setPhase("ended");
    setCard(true);
    s.current.marks = 100;
    send("progress", { value: 100 });
  }
  function toggle() {
    const v = videoRef.current;
    if (!v) return;
    if (phase === "playing") {
      s.current.autoPaused = false;
      v.pause();
      setPhase("paused");
      send("pause", { how: "tap" });
    } else void play("resume", !v.muted);
  }
  function toggleSound() {
    const v = videoRef.current;
    if (!v) return;
    const on = v.muted;
    v.muted = !on;
    setMuted(!on);
    // Early on, restart so the voice is heard from its first sentence.
    if (on && v.currentTime < 12) {
      v.currentTime = 0;
    }
    if (on && phase !== "playing") void play("resume", true);
    send("sound", { on });
  }

  const cover = !started;
  // Class for the 9:16 cut, the 16:9 cut; nothing loaded yet = by orientation.
  const doc = cut === "doc";
  const watch = "btn-gradient inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full bg-brand-500 px-6 text-base font-bold text-white";
  // The 16:9 cut runs under the header on screens up to Full HD: keep its controls below that bar.
  const corner = `absolute z-10 ${doc ? "right-3 top-3" : "right-4 top-20 lg:right-6 min-[1921px]:top-6"}`;
  const chip = "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink/70 px-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-ink/85";

  return (
    <section aria-label={t("label")} className="film-stage hero-mesh">
      <div ref={boxRef} id="phim-hero" data-cut={cut ?? undefined} className="film-frame">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          playsInline
          muted
          preload="none"
          onTimeUpdate={onTime}
          onEnded={onEnded}
          onError={() => {
            if (!videoRef.current?.dataset.cut) return;
            s.current.dismissed = true;
            setPhase("idle");
            setStarted(false);
            send("error", { message: `media ${videoRef.current.error?.code ?? ""}` });
          }}
        />
        {/* First frame of the film; the video sits under it until it really plays. */}
        <picture className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${cover ? "opacity-100" : "opacity-0"}`}>
          <source media="(orientation: landscape)" srcSet="/video/hero-film-ngang-v2.webp" />
          <img src="/video/hero-film-doc-v2.webp" alt="" fetchPriority="high" className="h-full w-full object-cover" />
        </picture>

        {(phase === "playing" || phase === "paused") && (
          <button type="button" onClick={toggle} aria-label={phase === "playing" ? t("pause") : t("resume")} className="absolute inset-0 grid place-items-center">
            {phase === "paused" && (
              <span className="btn-gradient grid h-16 w-16 place-items-center rounded-full bg-brand-500 text-white">
                <Play className="h-7 w-7 translate-x-0.5" fill="currentColor" aria-hidden />
              </span>
            )}
          </button>
        )}

        {/* In the empty area next to the question on the poster (.film-cue), so nothing is covered. */}
        {(phase === "counting" || (phase === "idle" && !started)) && (
          <div className="film-cue" aria-live="polite">
            {phase === "counting" && (
              <div className="relative grid h-[4.75rem] w-[4.75rem] shrink-0 place-items-center rounded-full bg-ink/60 backdrop-blur lg:h-24 lg:w-24">
                <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="40" cy="40" r="34" fill="none" stroke="currentColor" strokeWidth="4" opacity=".25" />
                  <circle
                    cx="40"
                    cy="40"
                    r="34"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                    className="film-ring text-brand-400"
                    style={{ strokeDasharray: RING }}
                    strokeDashoffset={RING}
                    ref={ringRef}
                  />
                </svg>
                <span key={count} className="film-count font-display text-3xl font-bold tabular-nums lg:text-4xl" aria-hidden>
                  {count}
                </span>
              </div>
            )}
            <div className="flex flex-col items-start gap-1.5">
              {phase === "counting" && <span className="text-base font-semibold [text-shadow:0_1px_8px_rgba(11,18,32,.75)]">{t("soon")}</span>}
              <button type="button" onClick={() => void play("now", true)} className={watch}>
                <Play className="h-4 w-4" fill="currentColor" aria-hidden /> {phase === "counting" ? t("playNow") : t("play")}
              </button>
            </div>
          </div>
        )}

        {/* The film ends on a drawn Zalo card: this makes its button real. */}
        {card && (
          <a
            href={ZALO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("zalo")}
            onClick={() => send("cta", { channel: "zalo" })}
            className={`absolute rounded-full ${doc ? "left-[8%] top-[82.5%] h-[9.5%] w-[84%]" : "left-[39.5%] top-[73%] h-[10.5%] w-[23%]"}`}
          />
        )}

        {/* The phone number drawn above that button: copies it and opens the same Zalo chat. */}
        {card && (
          <a
            href={ZALO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("number")}
            onClick={() => {
              void copyText(PHONE).then(setCopied);
              send("cta", { channel: "zalo", place: "number" });
            }}
            className={`absolute grid place-items-center rounded-2xl ${doc ? "left-[8%] top-[69%] h-[10%] w-[84%]" : "left-[39%] top-[61.5%] h-[11%] w-[33.5%]"}`}
          >
            <span role="status" className={copied ? "flex h-full w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-ink text-base font-semibold text-white sm:text-lg" : "sr-only"}>
              {copied && (
                <>
                  <Check className="h-4 w-4" aria-hidden /> {t("copied")}
                </>
              )}
            </span>
          </a>
        )}

        {started && !outro && (phase === "playing" || phase === "paused") && (
          <div className={`${corner} flex gap-2`}>
            {phase === "playing" && (
              <button type="button" onClick={toggle} aria-label={t("pause")} className={`${chip} w-11 justify-center px-0`}>
                <Pause className="h-4 w-4" fill="currentColor" aria-hidden />
              </button>
            )}
            <button type="button" onClick={toggleSound} aria-label={muted ? t("soundOn") : t("soundOff")} className={`${chip} ${muted ? "" : "w-11 justify-center px-0"}`}>
              {muted ? <VolumeX className="h-4 w-4" aria-hidden /> : <Volume2 className="h-4 w-4" aria-hidden />}
              {muted && t("soundOn")}
            </button>
          </div>
        )}
        {phase === "ended" && (
          <button type="button" onClick={() => void play("replay", true)} className={`${chip} ${corner}`}>
            <RotateCcw className="h-4 w-4" aria-hidden /> {t("replay")}
          </button>
        )}
      </div>
    </section>
  );
}
