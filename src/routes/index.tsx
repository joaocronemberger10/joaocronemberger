import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "João Cronemberger — Engenheiro e Criador" },
      {
        name: "description",
        content:
          "Link-in-bio de João Cronemberger: Diário Maná, Achados do João, StudioUIX e Instagram em um só lugar.",
      },
      { property: "og:title", content: "João Cronemberger — Engenheiro e Criador" },
      {
        property: "og:description",
        content:
          "Link-in-bio de João Cronemberger: Diário Maná, Achados do João, StudioUIX e Instagram em um só lugar.",
      },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: "https://joaocronemberger.app/" },
      {
        property: "og:image",
        content: "https://joaocronemberger.app/media/joao-links-desktop.jpg",
      },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://joaocronemberger.app/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ProfilePage",
          url: "https://joaocronemberger.app/",
          mainEntity: {
            "@type": "Person",
            name: "João Cronemberger",
            alternateName: "@joao_cronemberger",
            jobTitle: "Engenheiro e Criador",
            url: "https://joaocronemberger.app/",
            sameAs: [
              "https://instagram.com/joao_cronemberger",
              "https://diariodeoracaomana.lovable.app",
              "https://collshp.com/joao2026?view=storefront",
              "https://studiouix.com",
            ],
          },
        }),
      },
    ],
  }),
  component: Index,
});

// Must match the desktop @media query in styles.css.
const DESKTOP_MQ = "(min-aspect-ratio: 1/1) and (min-width: 740px) and (min-height: 560px)";

type Cue = { seg: readonly [number, number]; glow: readonly [number, number, number, number] };

// Video timelines (seconds), one cue per link, measured from each video.
// `seg` is the gesture played when the link is hovered/tapped; `glow` is when
// its card lights up in the footage [fade-in start, full, hold end, fade-out end].
const MEDIA = {
  desktop: {
    src: "/media/joao-links-desktop",
    poster: "/media/joao-links-desktop.jpg",
    cues: [
      { seg: [3.0, 5.0], glow: [3.6, 3.85, 4.05, 4.7] },
      { seg: [5.2, 7.6], glow: [5.85, 6.2, 6.45, 6.95] },
      { seg: [7.8, 10], glow: [8.6, 8.85, 9.05, 9.6] },
    ] as Cue[],
  },
  mobile: {
    cues: [
      { seg: [2.6, 5.0], glow: [3.3, 3.48, 3.7, 4.3] },
      { seg: [5.0, 7.1], glow: [5.6, 5.78, 5.98, 6.5] },
      { seg: [7.1, 10], glow: [7.7, 7.88, 8.08, 8.6] },
    ] as Cue[],
  },
};

// Mobile scrubs a WebP frame sequence on a canvas instead of seeking a video:
// iOS seeks video coarsely, which made the scroll animation jump.
const FRAMES = {
  count: 240,
  fps: 24,
  url: (i: number) => `/media/frames/mobile/${String(i + 1).padStart(3, "0")}.webp`,
  // Per-frame cutouts of just his hand (transparent elsewhere), drawn on a
  // canvas above the cards so the hand rests on / taps the cards instead of
  // passing behind them. Covers x 50–80%, y 27–62% of the frame (see .hand).
  hand: (i: number) => `/media/frames/mobile-hand/${String(i + 1).padStart(3, "0")}.webp`,
  // Desktop video: the same hand layer, covering x 30–52%, y 18–80% (see .handd).
  deskHand: (i: number) => `/media/frames/desktop-hand/${String(i + 1).padStart(3, "0")}.webp`,
  // Same idea for his head (x 10–64%, y 5–20%, see .headl): drawn above the big
  // name so his hair passes in front of the letters, like a magazine cover.
  head: (i: number) => `/media/frames/mobile-head/${String(i + 1).padStart(3, "0")}.webp`,
  // The name lights up with the finger snap at the start of the footage.
  reveal: [0.9, 1.9] as const,
};

const LINKS = [
  {
    num: "01",
    title: "Diário Maná",
    desc: "Diário digital de oração. Sua rotina com Deus, organizada em um só lugar.",
    short: "Diário digital de oração",
    href: "https://diariodeoracaomana.lovable.app",
  },
  {
    num: "02",
    title: "Achados do João",
    desc: "Minha vitrine. Os produtos que eu uso, testo e recomendo.",
    short: "Produtos que eu uso e recomendo",
    href: "https://collshp.com/joao2026?view=storefront",
  },
  {
    num: "03",
    title: "StudioUIX",
    desc: "Design, tecnologia e ideias para um mundo mais intencional.",
    short: "Design, tecnologia e ideias",
    href: "https://studiouix.com",
  },
] as const;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function envelope(t: number, [a, b, c, d]: readonly [number, number, number, number]) {
  if (t <= a || t >= d) return 0;
  if (t < b) return ease((t - a) / (b - a));
  if (t > c) return 1 - ease((t - c) / (d - c));
  return 1;
}

type Theme = "dark" | "light";
const THEME_KEY = "jc-theme";

function storedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

type Play = { end: number; navAt: number; href: string };

function Index() {
  const trackRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontRef = useRef<HTMLCanvasElement | null>(null);
  const deskHandRef = useRef<HTMLCanvasElement | null>(null);
  const headRef = useRef<HTMLCanvasElement | null>(null);
  const coverRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const playRef = useRef<(link: number, navHref?: string) => void>(() => {});
  const pointerType = useRef("mouse");
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [theme, setTheme] = useState<Theme>("dark");

  // The saved choice is only readable in the browser; the server renders dark.
  useEffect(() => setTheme(storedTheme()), []);

  useEffect(() => {
    const track = trackRef.current;
    const video = videoRef.current;
    const hint = hintRef.current;
    const canvas = canvasRef.current;
    const cover = coverRef.current;
    const ctx = canvas?.getContext("2d");
    if (!track || !video || !hint || !canvas || !cover || !ctx) return;

    // Cutout layers drawn above the page UI, frame-locked to the sequence.
    type Layer = {
      el: HTMLCanvasElement;
      ctx: CanvasRenderingContext2D;
      url: (i: number) => string;
      imgs: HTMLImageElement[];
      drawn: number;
    };
    const layers: Layer[] = [];
    for (const [el, url] of [
      [frontRef.current, FRAMES.hand],
      [headRef.current, FRAMES.head],
    ] as const) {
      const c = el?.getContext("2d");
      if (el && c) layers.push({ el, ctx: c, url, imgs: [], drawn: -1 });
    }

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = matchMedia(DESKTOP_MQ);
    let objectUrl: string | null = null;
    let loadId = 0;
    let cues = MEDIA.mobile.cues;
    let frames: HTMLImageElement[] = [];
    let drawn = -1;
    let lit = -1;

    function unload() {
      frames.forEach((im) => (im.onload = null));
      layers.forEach((l) => l.imgs.forEach((im) => (im.onload = null)));
    }

    function loadFrames() {
      unload();
      drawn = -1;
      frames = Array.from({ length: FRAMES.count }, () => new Image());
      layers.forEach((l) => {
        l.drawn = -1;
        l.imgs = Array.from({ length: FRAMES.count }, () => new Image());
      });
      const rest = Array.from({ length: FRAMES.count - 1 }, (_, i) => i + 1);
      // Coarse-to-fine so scrubbing works early: first frame, every 8th, evens, odds.
      const order = reduce.matches
        ? [0]
        : [
            0,
            ...rest.filter((i) => i % 8 === 0),
            ...rest.filter((i) => i % 2 === 0 && i % 8 !== 0),
            ...rest.filter((i) => i % 2 !== 0),
          ];
      order.forEach((i) => {
        const im = frames[i]!;
        im.decoding = "async";
        im.onload = () => {
          if (drawn < 0 || Math.abs(i - frameAt(shown)) < Math.abs(drawn - frameAt(shown)))
            drawFrame(shown, true);
        };
        im.src = FRAMES.url(i);
        layers.forEach((l) => {
          const cut = l.imgs[i]!;
          cut.decoding = "async";
          cut.onload = () => i === drawn && drawFrame(shown, true);
          cut.src = l.url(i);
        });
      });
    }

    const frameAt = (t: number) => clamp(Math.round(t * FRAMES.fps), 0, FRAMES.count - 1);
    const ready = (im?: HTMLImageElement) => !!im?.complete && !!im.naturalWidth;

    function fit(c: HTMLCanvasElement, dpr: number) {
      const w = Math.round(c.clientWidth * dpr);
      const h = Math.round(c.clientHeight * dpr);
      if (c.width === w && c.height === h) return false;
      c.width = w;
      c.height = h;
      return true;
    }

    function drawFrame(t: number, force = false) {
      const want = frameAt(t);
      let i = -1;
      for (let d = 0; d < FRAMES.count && i < 0; d++) {
        if (ready(frames[want - d])) i = want - d;
        else if (ready(frames[want + d])) i = want + d;
      }
      const im = frames[i];
      if (!im) return;
      if (fit(canvas!, Math.min(devicePixelRatio || 1, 2))) force = true;
      if (i === drawn && !force) return;
      drawn = i;
      ctx!.drawImage(im, 0, 0, canvas!.width, canvas!.height);

      // Only the cutout made for this exact frame lines up with it. While that
      // cutout is still loading, keep the previous one on screen instead of
      // clearing — clearing made the hand blink while scrubbing.
      for (const l of layers) {
        const cut = l.imgs[i];
        if (fit(l.el, Math.min(devicePixelRatio || 1, 2))) l.drawn = -1;
        if (l.drawn === i || !ready(cut)) continue;
        l.ctx.clearRect(0, 0, l.el.width, l.el.height);
        l.ctx.drawImage(cut!, 0, 0, l.el.width, l.el.height);
        l.drawn = i;
      }

      const [r0, r1] = FRAMES.reveal;
      const glow = Number(ease(clamp((t - r0) / (r1 - r0), 0, 1)).toFixed(3));
      if (glow !== lit) cover!.style.setProperty("--lit", String((lit = glow)));
    }

    // Desktop hand layer, drawn for the frame the video is actually showing.
    const deskEl = deskHandRef.current;
    const deskCtx = deskEl?.getContext("2d");
    let deskHands: HTMLImageElement[] = [];
    let deskDrawn = -1;

    function drawDeskHand(mediaTime: number) {
      if (!deskEl || !deskCtx || !desktop.matches) return;
      const i = frameAt(mediaTime);
      const im = deskHands[i];
      if (fit(deskEl, Math.min(devicePixelRatio || 1, 2))) deskDrawn = -1;
      if (i === deskDrawn) return;
      deskCtx.clearRect(0, 0, deskEl.width, deskEl.height);
      if (!ready(im)) {
        deskDrawn = -1;
        return;
      }
      deskCtx.drawImage(im!, 0, 0, deskEl.width, deskEl.height);
      deskDrawn = i;
      // Until a cutout is on screen the cards keep their faded edge instead.
      deskEl.parentElement?.parentElement?.classList.add("handed");
    }

    function loadDeskHands() {
      deskHands.forEach((im) => (im.onload = null));
      deskDrawn = -1;
      deskHands = Array.from({ length: FRAMES.count }, (_, i) => {
        const im = new Image();
        im.decoding = "async";
        im.onload = () => i === frameAt(video!.currentTime) && drawDeskHand(video!.currentTime);
        im.src = FRAMES.deskHand(i);
        return im;
      });
    }

    function load() {
      const m = desktop.matches ? MEDIA.desktop : null;
      cues = m ? m.cues : MEDIA.mobile.cues;
      const id = ++loadId;
      if (!m) {
        video!.removeAttribute("src");
        video!.removeAttribute("poster");
        video!.load();
        loadFrames();
        return;
      }
      frames = [];
      const webm = video!.canPlayType('video/webm; codecs="vp9"') !== "";
      const src = m.src + (webm ? ".webm" : ".mp4");
      video!.poster = m.poster;
      if (reduce.matches) {
        video!.removeAttribute("src");
        video!.load();
        return;
      }
      loadDeskHands();
      // Fully buffered blob = reliable frame-accurate seeking while scrubbing.
      fetch(src)
        .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
        .then((b) => URL.createObjectURL(b))
        .catch(() => src)
        .then((url) => {
          if (id !== loadId) return;
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = url.startsWith("blob:") ? url : null;
          video!.src = url;
          video!.load();
        });
    }

    const DUR = 10;
    const END = DUR - 0.05;
    let target = 0;
    let shown = 0;
    let lastY = scrollY;
    let play: Play | null = null;
    let playT = 0;
    let raf = 0;
    let lastT = 0;
    const lastGlow: number[] = [];

    function progress() {
      const r = track!.getBoundingClientRect();
      const total = r.height - innerHeight;
      return { p: total > 0 ? clamp(-r.top / total, 0, 1) : 0, total };
    }

    // Scrolling moves the video by the distance scrolled (not to an absolute
    // position), so after a hover gesture the avatar stays where it is instead
    // of rewinding through every other gesture back to the scroll position.
    function onScroll() {
      const { p, total } = progress();
      const dy = scrollY - lastY;
      lastY = scrollY;
      hint!.style.opacity = (1 - clamp(p / 0.06, 0, 1)).toFixed(2);
      if (!dy || total <= 0) return;
      // A tap is about to open a link: let the gesture finish.
      if (play?.href) return;
      if (play) stopPlay();
      target = clamp(target + (dy / total) * END, 0, END);
    }

    const usingFrames = () => !desktop.matches;

    function stopPlay() {
      if (!play) return;
      play = null;
      if (usingFrames()) {
        shown = target = playT;
        return;
      }
      video!.pause();
      shown = target = video!.currentTime;
    }

    playRef.current = (link, navHref = "") => {
      const cue = cues[link];
      if (!cue) return;
      const { seg } = cue;
      const canPlay = usingFrames() ? drawn >= 0 : video!.readyState >= 2;
      if (reduce.matches || !canPlay) {
        if (navHref) location.assign(navHref);
        return;
      }
      // Already performing this gesture (e.g. the pointer re-entered the card).
      if (play && play.end === seg[1] && !navHref) return;
      play = { end: seg[1], navAt: cue.glow[2], href: navHref };
      if (usingFrames()) {
        playT = seg[0];
        return;
      }
      video!.currentTime = seg[0];
      video!.play().catch(() => {
        play = null;
        if (navHref) location.assign(navHref);
      });
    };

    function tick(t: number) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(48, t - (lastT || t));
      lastT = t;
      let now: number;

      if (play) {
        const seq = usingFrames();
        if (seq) {
          playT = Math.min(play.end, playT + dt / 1000);
          drawFrame(playT);
        }
        now = seq ? playT : video!.currentTime;
        if (play.href && now >= play.navAt) {
          const href = play.href;
          play.href = "";
          location.assign(href);
        }
        if (now >= play.end || (!seq && video!.ended)) stopPlay();
      } else if (usingFrames()) {
        // Exponential glide toward the scroll target (as on studiouix.com).
        shown += (target - shown) * (1 - Math.exp(-dt / 140));
        if (Math.abs(target - shown) < 0.004) shown = target;
        now = shown;
        drawFrame(shown);
      } else {
        const k = 1 - Math.pow(1 - 0.12, dt / 16.67);
        shown += (target - shown) * k;
        if (Math.abs(target - shown) < 0.002) shown = target;
        now = shown;
        if (
          video!.readyState >= 2 &&
          !video!.seeking &&
          Math.abs(video!.currentTime - shown) > 0.03
        )
          video!.currentTime = shown;
      }

      if (!usingFrames() && !frameCallbacks) drawDeskHand(video!.currentTime);

      cues.forEach((c, i) => {
        const g = envelope(now, c.glow);
        if (lastGlow[i] !== undefined && Math.abs(lastGlow[i] - g) < 0.004) return;
        lastGlow[i] = g;
        cardRefs.current[i]?.style.setProperty("--hl", g.toFixed(3));
      });
    }

    // Where supported, follow the exact frames the video presents.
    const frameCallbacks = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
    let vfc = 0;
    const onVideoFrame = (_: number, meta: VideoFrameCallbackMetadata) => {
      drawDeskHand(meta.mediaTime);
      vfc = video!.requestVideoFrameCallback(onVideoFrame);
    };
    if (frameCallbacks) vfc = video.requestVideoFrameCallback(onVideoFrame);

    function onLoaded() {
      // iOS only paints seeked frames after the video has played once.
      video!
        .play()
        .then(() => {
          video!.pause();
          video!.currentTime = shown;
        })
        .catch(() => {});
    }

    function start() {
      cancelAnimationFrame(raf);
      load();
      if (reduce.matches) {
        shown = 0;
        return;
      }
      lastY = scrollY;
      shown = target = progress().p * END;
      onScroll();
      raf = requestAnimationFrame(tick);
    }

    const onMotion = () => location.reload();
    const onResize = () => usingFrames() && drawFrame(shown, true);
    addEventListener("resize", onResize);
    video.addEventListener("loadeddata", onLoaded);
    addEventListener("scroll", onScroll, { passive: true });

    desktop.addEventListener("change", start);
    reduce.addEventListener("change", onMotion);
    start();

    return () => {
      cancelAnimationFrame(raf);
      if (frameCallbacks) video.cancelVideoFrameCallback(vfc);
      deskHands.forEach((im) => (im.onload = null));
      loadId++;
      video.removeEventListener("loadeddata", onLoaded);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      unload();
      desktop.removeEventListener("change", start);
      reduce.removeEventListener("change", onMotion);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  function onCardClick(e: React.MouseEvent<HTMLAnchorElement>, i: number) {
    const l = LINKS[i]!;
    // On touch there is no hover: play the gesture first, open the link once
    // the avatar has selected the card.
    if (pointerType.current === "touch") {
      e.preventDefault();
      playRef.current(i, l.href);
    }
  }

  return (
    <div className="jc" data-theme={theme}>
      <section className="scrub" ref={trackRef}>
        <div className="stage">
          <div className="film">
            <video
              ref={videoRef}
              className="avatar"
              muted
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-hidden="true"
              tabIndex={-1}
            />
            <canvas ref={canvasRef} className="seq" aria-hidden="true" />
            {/* Mobile magazine-cover name; his head is redrawn in front of it. */}
            <div className="cover" ref={coverRef} aria-hidden="true">
              <span className="first">João</span>
              <span className="last" data-text="Cronemberger">
                Cronemberger
              </span>
            </div>
            <canvas ref={headRef} className="headl" aria-hidden="true" />
            <div className="panel" />

            <div className="ui">
              <header className="head">
                <span className="kicker">@joao_cronemberger</span>
                <h1>
                  João <em>Cronemberger</em>
                  <span className="sr-only"> — Engenheiro e Criador</span>
                </h1>
                <p className="sub">Três lugares, tudo que eu faço.</p>
              </header>

              <nav className="cards" aria-label="Meus links">
                {LINKS.map((l, i) => (
                  <a
                    key={l.num}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className={"card card-" + (i + 1)}
                    href={l.href}
                    target="_blank"
                    rel="noopener"
                    style={{ animationDelay: 180 + i * 120 + "ms" }}
                    onPointerDown={(e) => (pointerType.current = e.pointerType)}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse") return;
                      // Small hover intent so sweeping across the cards doesn't
                      // fire every gesture on the way.
                      clearTimeout(hoverTimer.current);
                      hoverTimer.current = setTimeout(() => playRef.current(i), 140);
                    }}
                    onPointerLeave={() => clearTimeout(hoverTimer.current)}
                    onFocus={(e) => {
                      if (e.currentTarget.matches(":focus-visible")) playRef.current(i);
                    }}
                    onClick={(e) => onCardClick(e, i)}
                  >
                    <span className="num">{l.num}</span>
                    <span className="txt">
                      <strong>{l.title}</strong>
                      <span className="desc">{l.desc}</span>
                      <span className="short">{l.short}</span>
                    </span>
                    <span className="arrow">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                      </svg>
                    </span>
                  </a>
                ))}
              </nav>

              <canvas ref={frontRef} className="hand" aria-hidden="true" />
              <canvas ref={deskHandRef} className="handd" aria-hidden="true" />

              <div className="handle" aria-hidden="true">
                @joao_cronemberger
              </div>
              <div className="label" aria-hidden="true">
                Três lugares, tudo que eu faço.
              </div>

              <div className="insta">
                <a href="https://instagram.com/joao_cronemberger" target="_blank" rel="noopener">
                  <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" aria-hidden="true">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                    <circle cx="12" cy="12" r="4.4" />
                    <circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none" />
                  </svg>
                  Me siga no Instagram
                </a>
              </div>

              <footer>
                <div className="mark">João Cronemberger</div>
                <p>© 2026 · Feito com café e IA</p>
              </footer>
            </div>
          </div>

          {/* Theme switch: white sun = light, neon eclipse = dark. */}
          <button
            type="button"
            className="tgl"
            role="switch"
            aria-checked={theme === "dark"}
            aria-label="Modo escuro"
            onClick={(e) => {
              const next: Theme = theme === "dark" ? "light" : "dark";
              setTheme(next);
              try {
                localStorage.setItem(THEME_KEY, next);
              } catch {
                /* private mode: the choice just isn't remembered */
              }
              const b = e.currentTarget;
              if (next === "dark") {
                b.classList.remove("flash");
                void b.offsetWidth;
                b.classList.add("flash");
              }
            }}
          >
            <span className="bloom" />
            <span className="liquid" />
            <span className="burst" />
            <span className="knob">
              <span className="corona" />
              <span className="disc" />
            </span>
          </button>

          <div className="hint" ref={hintRef} aria-hidden="true">
            <span>Role</span>
            <div className="line" />
          </div>
        </div>
      </section>
    </div>
  );
}
