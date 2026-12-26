"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { trackEvent, TRACK_READY_EVENT } from "@/lib/tracking/grid";

/**
 * Hero film "30 ngày vắng chủ" (30 s, design/hero-trailer).
 *
 * Dwell to play (anh Đức, 26/12/2026): when a visitor stops with the film on
 * screen, a 3-second ring counts down, then the film plays. Scrolling on
 * cancels it. Autoplay is always muted (browsers block sound without a tap);
 * "Xem ngay" and "Bật tiếng" play it from the start with the voice.
 *
 * Phones get the 9:16 cut, wider screens the 16:9 cut. The file is requested
 * only when the countdown starts. Reduced motion / data saver: button only.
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
const RING = 2 * Math.PI * 34;

type Cut = "ngang" | "doc";
type Phase = "idle" | "counting" | "playing" | "paused" | "ended";

/** 16:9 from 640px up, 9:16 on phones. */
const pickCut = (): Cut => (window.matchMedia("(min-width: 640px)").matches ? "ngang" : "doc");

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
  // Class for the 9:16 cut, the 16:9 cut, or (nothing loaded yet) both by screen width.
  const byCut = (doc: string, wide: string, both: string) => (cut === "doc" ? doc : cut === "ngang" ? wide : both);
  const watch = "btn-gradient inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full bg-brand-500 px-6 text-base font-bold text-white";
  const chip = "inline-flex min-h-11 items-center gap-2 rounded-full bg-ink/70 px-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-ink/85";

  return (
    <div
      ref={boxRef}
      id="phim-hero"
      role="region"
      aria-label={t("label")}
      className={`card-premium is-static relative mx-auto w-full rounded-3xl p-1.5 text-left sm:p-2 ${byCut("max-w-[22rem]", "", "max-w-[22rem] sm:max-w-none")}`}
    >
      <div className={`relative overflow-hidden rounded-[1.25rem] ${byCut("aspect-[9/16]", "aspect-video", "aspect-[9/16] sm:aspect-video")}`}>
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
          <source media="(min-width: 640px)" srcSet="/video/hero-film-ngang-v1.webp" />
          <img src="/video/hero-film-doc-v1.webp" alt="" className="h-full w-full object-cover" />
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

        {phase === "counting" && (
          <div className="absolute inset-0 grid place-items-center bg-ink/50 text-white backdrop-blur-md">
            <div className="flex flex-col items-center gap-3" aria-live="polite">
              <div className="relative grid h-24 w-24 place-items-center rounded-full bg-ink/55 backdrop-blur">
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
                <span key={count} className="film-count font-display text-4xl font-bold tabular-nums" aria-hidden>
                  {count}
                </span>
              </div>
              <span className="rounded-full bg-ink/70 px-4 py-1.5 text-base font-semibold backdrop-blur">{t("soon")}</span>
              <button type="button" onClick={() => void play("now", true)} className={`${watch} mt-1`}>
                <Play className="h-4 w-4" fill="currentColor" aria-hidden /> {t("playNow")}
              </button>
            </div>
          </div>
        )}

        {phase === "idle" && !started && (
          <button type="button" onClick={() => void play("now", true)} className={`${watch} absolute bottom-4 left-1/2 -translate-x-1/2 sm:bottom-5`}>
            <Play className="h-4 w-4" fill="currentColor" aria-hidden /> {t("play")}
          </button>
        )}

        {/* The film ends on a drawn Zalo card: this makes its button real. */}
        {card && (
          <a
            href={ZALO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("zalo")}
            onClick={() => send("cta", { channel: "zalo" })}
            className={`absolute rounded-full ${byCut("left-[8%] top-[82.5%] h-[9.5%] w-[84%]", "left-[39.5%] top-[73%] h-[10.5%] w-[23%]", "hidden")}`}
          />
        )}

        {started && !outro && (phase === "playing" || phase === "paused") && (
          <div className="absolute right-3 top-3 flex gap-2 sm:right-4 sm:top-4">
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
      </div>
      {/* Straddles the top edge: clear of the Zalo card and of the bars at the bottom of a phone. */}
      {phase === "ended" && (
        <button
          type="button"
          onClick={() => void play("replay", true)}
          className="card-premium absolute -top-6 left-1/2 inline-flex min-h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-5 text-base font-semibold text-ink"
        >
          <RotateCcw className="h-4 w-4" aria-hidden /> {t("replay")}
        </button>
      )}
    </div>
  );
}
