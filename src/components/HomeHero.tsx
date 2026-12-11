"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { FEST } from "@/data/fest";
import { PHOTO_HERO_COLLAGE, PHOTO_HERO_FOOTBALL } from "@/data/placeholders";
import { drive, onFrame } from "@/lib/scroll/engine";
import { clamp, easeOutCubic, lerp, range } from "@/lib/scroll/math";

/**
 * Home hero with Scrolltide-style scroll moment:
 * scrolling pulls the fest poster into the arena — photo drifts, slash marks
 * advance, the title resolves, then the stage hands off to the page below.
 */
export function HomeHero() {
  const stageRef = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const slashBlueRef = useRef<HTMLDivElement>(null);
  const slashGoldRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const posterRef = useRef<HTMLElement>(null);
  const collageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const stopDrive = drive(stage, (p) => {
      // 0.00–0.40  photo settles; slash marks lean forward (title stays readable)
      // 0.00–0.22  title tracking tightens (no blur — first paint must be legible)
      // 0.58–0.78  copy lifts away
      // 0.72–1.00  near layers exit; apron fills
      const settle = easeOutCubic(range(p, 0, 0.4));
      const exit = easeOutCubic(range(p, 0.72, 1));
      const resolve = easeOutCubic(range(p, 0, 0.22));
      const lift = easeOutCubic(range(p, 0.58, 0.78));

      if (photoRef.current) {
        const y = lerp(0, -8, settle) - exit * 18;
        const scale = lerp(1.08, 1, settle);
        photoRef.current.style.transform = `translate3d(0, ${y}vh, 0) scale(${scale})`;
      }
      if (slashBlueRef.current) {
        slashBlueRef.current.style.transform = `skewX(var(--slant)) translate3d(${lerp(0, 1.2, settle) - exit * 4}vw, ${-exit * 12}vh, 0)`;
      }
      if (slashGoldRef.current) {
        slashGoldRef.current.style.transform = `skewX(var(--slant)) translate3d(${lerp(0, 2.4, settle) - exit * 7}vw, ${-exit * 22}vh, 0)`;
      }
      if (copyRef.current) {
        copyRef.current.style.opacity = String(clamp(1 - lift));
        copyRef.current.style.transform = `translate3d(0, ${-lift * 8 - exit * 6}vh, 0)`;
      }
      if (titleRef.current) {
        titleRef.current.style.letterSpacing = `${lerp(0.02, 0.005, resolve)}em`;
      }
    });

    // Mobile poster: light collage parallax while it's in view (not a pinned stage).
    const stopPoster = onFrame(() => {
      const poster = posterRef.current;
      const collage = collageRef.current;
      if (!poster || !collage) return;
      const rect = poster.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < 0 || rect.top > vh) return;
      const p = clamp(-rect.top / Math.max(1, rect.height + vh * 0.35));
      collage.style.transform = `translate3d(0, ${p * 12}%, 0)`;
    });

    return () => {
      stopDrive();
      stopPoster();
    };
  }, []);

  return (
    <>
      {/* Mobile / tablet poster */}
      <section ref={posterRef} className="poster" aria-label="Aarohan 3.0">
        <div className="sl s1" />
        <div className="sl s2" />
        <div className="sl s3" />
        {/* PLACEHOLDER PHOTO: replace with real fest photo */}
        <Image
          ref={collageRef}
          src={PHOTO_HERO_COLLAGE.src}
          alt={PHOTO_HERO_COLLAGE.alt}
          width={PHOTO_HERO_COLLAGE.width}
          height={PHOTO_HERO_COLLAGE.height}
          sizes="340px"
          priority
          className="collage"
        />
        <div className="pscr" />
        <div className="pc">
          <p className="lbl" style={{ color: "var(--on-photo-muted)", fontSize: 10 }}>
            {FEST.host} presents
          </p>
          <h1 className="d hl" style={{ marginTop: 12 }}>
            <span className="it">
              Three days.
              <br />
              One arena.
            </span>
            <br />
            <span className="it gl">Endless glory.</span>
          </h1>
        </div>
      </section>

      {/* Desktop: pinned scroll stage */}
      <section ref={stageRef} className="hero-stage" aria-label="Aarohan 3.0">
        <div className="hero-stage__pin">
          <div className="dhero">
            <div className="ph" ref={photoRef}>
              {/* PLACEHOLDER PHOTO: replace with real fest photo */}
              <Image
                src={PHOTO_HERO_FOOTBALL.src}
                alt={PHOTO_HERO_FOOTBALL.alt}
                fill
                sizes="(min-width: 1024px) 56vw, 1px"
                // Lazy on purpose: the stage is display:none under 1024px, so priority
                // would fetch a zero-box image and look "broken" on phones.
              />
            </div>
            <div className="scrim" />
            <div
              ref={slashBlueRef}
              className="sl"
              style={{ left: "53.5%", width: 22, background: "var(--color-blue)" }}
            />
            <div
              ref={slashGoldRef}
              className="sl"
              style={{ left: "55.8%", width: 8, background: "var(--color-gold)" }}
            />
            <div className="copy" ref={copyRef}>
              <p className="lbl" style={{ color: "var(--on-photo-muted)" }}>
                {FEST.host} presents · Inter-IIM sports fest
              </p>
              <h1 className="d hl" ref={titleRef}>
                Three days.
                <br />
                One arena.
                <br />
                <em>Endless glory.</em>
              </h1>
              <p className="meta">
                <span>
                  <CalendarDays size={18} strokeWidth={2} aria-hidden="true" />
                  25 to 27 December 2026
                </span>
                <span>
                  <MapPin size={18} strokeWidth={2} aria-hidden="true" />
                  {FEST.venue}, {FEST.city}
                </span>
              </p>
              <div className="cta">
                <Link href="/register" className="btn btn-primary">
                  Register <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link href="#arena-d" className="btn btn-ghost" style={{ color: "var(--color-paper)" }}>
                  Explore sports
                </Link>
              </div>
            </div>
          </div>
          <div className="hero-apron" aria-hidden="true" />
        </div>
      </section>
    </>
  );
}
