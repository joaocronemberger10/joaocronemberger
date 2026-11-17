import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";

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
        // Runs before first paint so a visitor who chose the light theme
        // doesn't see the dark loader flash first.
        children:
          "try{if(localStorage.getItem('jc-theme')==='light')document.documentElement.classList.add('jc-light')}catch(e){}",
      },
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
  // Light-studio edit of the desktop footage.
  desktopLight: {
    src: "/media/joao-links-desktop-light",
    poster: "/media/joao-links-desktop-light.jpg",
    cues: [
      { seg: [3.0, 5.0], glow: [3.45, 3.7, 3.9, 4.35] },
      { seg: [5.2, 7.6], glow: [6.05, 6.35, 6.5, 6.9] },
      { seg: [7.8, 9.65], glow: [8.65, 8.95, 9.1, 9.5] },
    ] as Cue[],
  },
  // Light-studio edit of the mobile footage: same gestures, slightly shorter.
  mobileLight: {
    cues: [
      { seg: [2.6, 4.9], glow: [3.25, 3.4, 3.6, 3.8] },
      { seg: [4.9, 7.0], glow: [5.5, 5.6, 5.85, 6.0] },
      { seg: [7.0, 9.7], glow: [7.55, 7.7, 7.9, 8.0] },
    ] as Cue[],
  },
};

// Mobile scrubs a WebP frame sequence on a canvas instead of seeking a video:
// iOS seeks video coarsely, which made the scroll animation jump.
const FRAMES = {
  fps: 24,
  // The name lights up with the finger snap at the start of the footage.
  reveal: [0.9, 1.9] as const,
};

type Theme = "dark" | "light";
const THEME_KEY = "jc-theme";

// One frame sequence per theme, each with per-frame cutouts of his hand and
// head (transparent elsewhere). The cutouts are drawn on canvases above the
// page UI so the hand rests on / taps the cards (x 50–80%, y 27–62%, see .hand)
// and his hair passes in front of the big name (x 10–64%, y 5–20%, see .headl).
const SEQUENCES: Record<Theme, { dir: string; count: number; cues: Cue[] }> = {
  dark: { dir: "/media/frames/mobile", count: 240, cues: MEDIA.mobile.cues },
  light: { dir: "/media/frames/mobile-light", count: 233, cues: MEDIA.mobileLight.cues },
};
const frameUrl = (dir: string, i: number) => `${dir}/${String(i + 1).padStart(3, "0")}.webp`;

function storedTheme(): Theme {
  try {
    return localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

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

type Play = { end: number };

function Index() {
  const trackRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoLightRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontRef = useRef<HTMLCanvasElement | null>(null);
  const headRef = useRef<HTMLCanvasElement | null>(null);
  const coverRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const playRef = useRef<(link: number) => number>(() => 0);
  const navTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pointerType = useRef("mouse");
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const themeRef = useRef<(theme: Theme) => void>(() => {});
  const [theme, setTheme] = useState<Theme>("dark");
  // What the switch shows: it answers the tap at once, while the page itself
  // changes theme only when the new footage is ready.
  const [wanted, setWanted] = useState<Theme>("dark");
  // The scene stays behind a loader until the first image of the avatar can be
  // shown, so the page comes in as a whole instead of piece by piece.
  const [ready, setReady] = useState(false);

  // The saved choice is only readable in the browser; the server renders dark.
  useLayoutEffect(() => {
    setTheme(storedTheme());
    setWanted(storedTheme());
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    const videoDark = videoRef.current;
    const videoLight = videoLightRef.current;
    const hint = hintRef.current;
    const canvas = canvasRef.current;
    const cover = coverRef.current;
    const ctx = canvas?.getContext("2d");
    if (!track || !videoDark || !videoLight || !hint || !canvas || !cover || !ctx) return;
    // Desktop: one <video> per theme, stacked; `video` is the one being shown.
    const videos: Record<Theme, HTMLVideoElement> = { dark: videoDark, light: videoLight };
    const desktopMedia = { dark: MEDIA.desktop, light: MEDIA.desktopLight };
    const loadedVideo: Partial<Record<Theme, number>> = {};
    const objectUrls: string[] = [];
    let video = videos[storedTheme()];

    // Cutout layers drawn above the page UI, frame-locked to the sequence.
    type Layer = {
      el: HTMLCanvasElement;
      ctx: CanvasRenderingContext2D;
      suffix: string;
      drawn: number;
    };
    const layers: Layer[] = [];
    for (const [el, suffix] of [
      [frontRef.current, "-hand"],
      [headRef.current, "-head"],
    ] as const) {
      const c = el?.getContext("2d");
      if (el && c) layers.push({ el, ctx: c, suffix, drawn: -1 });
    }

    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = matchMedia(DESKTOP_MQ);
    let loadId = 0;
    // Each theme's frames are kept once loaded, so switching back is instant.
    type FrameSet = { frames: HTMLImageElement[]; cuts: HTMLImageElement[][] };
    const sets: Partial<Record<Theme, FrameSet>> = {};
    let themeNow = storedTheme();
    // A theme the visitor asked for that is still loading; the page keeps the
    // current one until the new footage can be shown, then swaps all at once.
    let pending: Theme | null = null;
    let pendingSince = 0;
    let seq = SEQUENCES[themeNow];
    let cues = seq.cues;
    let drawn = -1;
    let lit = -1;

    // Frames still to fetch, per theme, and how many fetches are in flight.
    // Only a few at a time: firing all ~720 images at once held back the
    // first frame, the fonts and the scripts on phones.
    const queues: Partial<Record<Theme, number[]>> = {};
    const MAX_IN_FLIGHT = 8;
    let inFlight = 0;
    let stopped = false;

    function unload() {
      stopped = true;
      for (const set of Object.values(sets))
        [set.frames, ...set.cuts].forEach((imgs) =>
          imgs.forEach((im) => (im.onload = im.onerror = null)),
        );
    }

    // Fetches one frame and its cutouts; `done` runs once all have settled.
    function loadFrame(theme: Theme, i: number, done: () => void, urgent = false) {
      const set = sets[theme]!;
      const { dir } = SEQUENCES[theme];
      let left = 1 + layers.length;
      const settle = () => --left === 0 && done();
      const start = (im: HTMLImageElement, src: string, isFrame: boolean) => {
        im.decoding = "async";
        if (urgent) im.fetchPriority = "high";
        im.onload = () => {
          onImage(theme, i, isFrame);
          settle();
        };
        im.onerror = settle;
        im.src = src;
      };
      start(set.frames[i]!, frameUrl(dir, i), true);
      layers.forEach((l, k) => start(set.cuts[k]![i]!, frameUrl(dir + l.suffix, i), false));
    }

    // Feeds the queues, the theme being switched to first, then the shown one.
    function pump() {
      while (!stopped && inFlight < MAX_IN_FLIGHT) {
        const theme = ([pending, themeNow, "dark", "light"] as (Theme | null)[]).find(
          (t) => t && queues[t]?.length,
        );
        if (!theme) return;
        const i = queues[theme]!.shift()!;
        inFlight++;
        loadFrame(theme, i, () => {
          inFlight--;
          pump();
        });
      }
    }

    function onImage(theme: Theme, i: number, isFrame: boolean) {
      if (theme === pending) return trySwitch();
      if (theme !== themeNow) return;
      const want = frameAt(shown);
      if (isFrame ? drawn < 0 || Math.abs(i - want) < Math.abs(drawn - want) : i === drawn)
        drawFrame(shown, true);
    }

    // Loads a theme's sequence, starting with the frame needed right now.
    function loadSet(theme: Theme, first: number) {
      if (sets[theme]) {
        // Already loading: fetch the frame needed now before the others.
        const q = queues[theme];
        const k = q ? q.indexOf(first) : -1;
        if (k > 0) q!.unshift(q!.splice(k, 1)[0]!);
        return;
      }
      const { count } = SEQUENCES[theme];
      const blank = () => Array.from({ length: count }, () => new Image());
      const set: FrameSet = { frames: blank(), cuts: layers.map(blank) };
      sets[theme] = set;
      const rest = Array.from({ length: count }, (_, i) => i).filter((i) => i !== first);
      // Then coarse-to-fine so scrubbing works early: every 8th, evens, odds.
      const order = reduce.matches
        ? [first]
        : [
            first,
            ...rest.filter((i) => i % 8 === 0),
            ...rest.filter((i) => i % 2 === 0 && i % 8 !== 0),
            ...rest.filter((i) => i % 2 !== 0),
          ];
      const [head, ...tail] = order;
      // The frame on screen comes alone and first; the rest follow once it's in.
      loadFrame(
        theme,
        head!,
        () => {
          queues[theme] = tail;
          // On first load, let the page reveal itself before the bulk download
          // starts; a theme switch carries on right away.
          if (theme === pending) pump();
          else setTimeout(pump, 500);
        },
        true,
      );
    }

    function trySwitch() {
      if (!pending) return;
      const set = sets[pending];
      const next = SEQUENCES[pending];
      const i = clamp(Math.round(shown * FRAMES.fps), 0, next.count - 1);
      if (!set || !ready(set.frames[i]) || !set.cuts.every((c) => ready(c[i]))) return;
      themeNow = pending;
      pending = null;
      seq = next;
      cues = seq.cues;
      drawn = -1;
      layers.forEach((l) => (l.drawn = -1));
      // Colours, text and footage change in the same paint.
      flushSync(() => setTheme(themeNow));
      drawFrame(shown, true);
    }

    const frameAt = (t: number) => clamp(Math.round(t * FRAMES.fps), 0, seq.count - 1);
    function ready(im?: HTMLImageElement) {
      return !!im?.complete && !!im.naturalWidth;
    }

    function fit(c: HTMLCanvasElement, dpr: number) {
      const w = Math.round(c.clientWidth * dpr);
      const h = Math.round(c.clientHeight * dpr);
      if (c.width === w && c.height === h) return false;
      c.width = w;
      c.height = h;
      return true;
    }

    function drawFrame(t: number, force = false) {
      const set = sets[themeNow];
      if (!set) return;
      const { frames } = set;
      const want = frameAt(t);
      let i = -1;
      for (let d = 0; d < seq.count && i < 0; d++) {
        if (ready(frames[want - d])) i = want - d;
        else if (ready(frames[want + d])) i = want + d;
      }
      const im = frames[i];
      if (!im) return;
      if (fit(canvas!, Math.min(devicePixelRatio || 1, 2))) force = true;
      if (i === drawn && !force) return;
      drawn = i;
      ctx!.drawImage(im, 0, 0, canvas!.width, canvas!.height);

      // Only the cutout made for this exact frame lines up with it.
      for (const [k, l] of layers.entries()) {
        const cut = set.cuts[k]![i];
        if (fit(l.el, Math.min(devicePixelRatio || 1, 2))) l.drawn = -1;
        if (l.drawn === i && ready(cut)) continue;
        l.ctx.clearRect(0, 0, l.el.width, l.el.height);
        if (ready(cut)) {
          l.ctx.drawImage(cut!, 0, 0, l.el.width, l.el.height);
          l.drawn = i;
        } else l.drawn = -1;
      }
      if (layers.every((l) => l.drawn === i)) setReady(true);

      const [r0, r1] = FRAMES.reveal;
      const glow = Number(ease(clamp((t - r0) / (r1 - r0), 0, 1)).toFixed(3));
      if (glow !== lit) cover!.style.setProperty("--lit", String((lit = glow)));
    }

    // Loads a theme's desktop video (once per load generation).
    function loadVideo(theme: Theme) {
      if (loadedVideo[theme] === loadId) return;
      loadedVideo[theme] = loadId;
      const id = loadId;
      const m = desktopMedia[theme];
      const v = videos[theme];
      const webm = v.canPlayType('video/webm; codecs="vp9"') !== "";
      const src = m.src + (webm ? ".webm" : ".mp4");
      v.poster = m.poster;
      const poster = new Image();
      poster.onload = () => {
        if (id !== loadId) return;
        if (theme === themeNow) setReady(true);
        else if (reduce.matches) tryVideoSwitch();
      };
      poster.src = m.poster;
      if (reduce.matches) return;
      // Fully buffered blob = reliable frame-accurate seeking while scrubbing.
      fetch(src)
        .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
        .then((b) => URL.createObjectURL(b))
        .catch(() => src)
        .then((url) => {
          if (id !== loadId) return;
          if (url.startsWith("blob:")) objectUrls.push(url);
          v.src = url;
          v.load();
        });
    }

    function load() {
      ++loadId;
      pending = null;
      if (!desktop.matches) {
        cues = seq.cues;
        for (const v of Object.values(videos)) {
          v.removeAttribute("src");
          v.removeAttribute("poster");
          v.load();
        }
        drawn = -1;
        loadSet(themeNow, frameAt(shown));
        return;
      }
      video = videos[themeNow];
      cues = desktopMedia[themeNow].cues;
      loadVideo(themeNow);
    }

    // Desktop theme change: show the other video only once it is loaded and
    // parked on the frame the visitor is looking at.
    function tryVideoSwitch() {
      if (!pending) return;
      const v = videos[pending];
      const at = play ? video.currentTime : shown;
      // Some browsers decode a hidden video lazily; never wait more than ~1.5 s.
      const overdue = performance.now() - pendingSince > 1500 && v.readyState >= 1;
      if (!reduce.matches && !overdue) {
        if (v.readyState < 2 || v.seeking) return;
        if (Math.abs(v.currentTime - at) > 0.03) {
          v.currentTime = at;
          return;
        }
      }
      if (overdue && Math.abs(v.currentTime - at) > 0.03) v.currentTime = at;
      if (play) stopPlay();
      video.pause();
      themeNow = pending;
      pending = null;
      video = v;
      seq = SEQUENCES[themeNow];
      cues = desktopMedia[themeNow].cues;
      flushSync(() => setTheme(themeNow));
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
      video.pause();
      shown = target = video.currentTime;
    }

    // Plays the link's gesture and returns how many ms are left until his
    // finger touches the card (0 when it already has, or can't play).
    playRef.current = (link) => {
      const cue = cues[link];
      if (!cue) return 0;
      const { seg } = cue;
      const touch = cue.glow[1];
      const canPlay = usingFrames() ? drawn >= 0 : video.readyState >= 2;
      if (reduce.matches || !canPlay) return 0;
      // Already performing this gesture (e.g. the pointer re-entered the card).
      if (play && play.end === seg[1]) {
        const now = usingFrames() ? playT : video.currentTime;
        return Math.max(0, touch - now) * 1000;
      }
      // Resting at the end of this gesture: the touch was just seen.
      if (!play && Math.abs(shown - seg[1]) < 0.05) return 0;
      play = { end: seg[1] };
      if (usingFrames()) {
        playT = seg[0];
        return (touch - seg[0]) * 1000;
      }
      video.currentTime = seg[0];
      video.play().catch(() => {
        play = null;
      });
      return (touch - seg[0]) * 1000;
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
        now = seq ? playT : video.currentTime;
        if (now >= play.end || (!seq && video.ended)) stopPlay();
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
        if (video.readyState >= 2 && !video.seeking && Math.abs(video.currentTime - shown) > 0.03)
          video.currentTime = shown;
      }

      if (usingFrames()) trySwitch();
      else tryVideoSwitch();

      cues.forEach((c, i) => {
        const g = envelope(now, c.glow);
        if (lastGlow[i] !== undefined && Math.abs(lastGlow[i] - g) < 0.004) return;
        lastGlow[i] = g;
        cardRefs.current[i]?.style.setProperty("--hl", g.toFixed(3));
      });
    }

    function onLoaded(e: Event) {
      // iOS only paints seeked frames after the video has played once.
      const v = e.currentTarget as HTMLVideoElement;
      v.play()
        .then(() => {
          v.pause();
          v.currentTime = shown;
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

    themeRef.current = (next) => {
      pending = next === themeNow ? null : next;
      if (!pending) return;
      pendingSince = performance.now();
      if (desktop.matches) {
        loadVideo(next);
        tryVideoSwitch();
      } else {
        loadSet(next, clamp(Math.round(shown * FRAMES.fps), 0, SEQUENCES[next].count - 1));
        trySwitch();
      }
    };

    const onMotion = () => location.reload();
    const onResize = () => usingFrames() && drawFrame(shown, true);
    addEventListener("resize", onResize);
    for (const v of Object.values(videos)) v.addEventListener("loadeddata", onLoaded);
    // Never leave the page behind the loader if an image fails or is very slow.
    const failsafe = setTimeout(() => setReady(true), 6000);
    addEventListener("scroll", onScroll, { passive: true });

    desktop.addEventListener("change", start);
    reduce.addEventListener("change", onMotion);
    start();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(failsafe);
      loadId++;
      for (const v of Object.values(videos)) v.removeEventListener("loadeddata", onLoaded);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      unload();
      desktop.removeEventListener("change", start);
      reduce.removeEventListener("change", onMotion);
      objectUrls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  // On touch there is no hover: the tap plays the gesture while the link opens
  // in a new tab right away. Opening it later from script made Safari treat the
  // visit as a redirect, so "back" skipped this page.
  // With a mouse the link opens once his finger touches the card. The new tab
  // is opened within ~1.3 s of the click so browsers still count it as the
  // user's click and don't block it.
  function onCardClick(e: MouseEvent<HTMLAnchorElement>, i: number) {
    if (pointerType.current === "touch") {
      playRef.current(i);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const wait = Math.min(playRef.current(i), 1300);
    if (wait < 60) return;
    e.preventDefault();
    const href = e.currentTarget.href;
    clearTimeout(navTimer.current);
    navTimer.current = setTimeout(() => {
      const w = window.open(href, "_blank");
      if (w) w.opener = null;
      else location.assign(href);
    }, wait);
  }

  return (
    <div className={ready ? "jc ready" : "jc"} data-theme={theme}>
      <main className="scrub" ref={trackRef}>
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
            <video
              ref={videoLightRef}
              className="avatar avatar-light"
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
                    <span className="num" aria-hidden="true">
                      {l.num}
                    </span>
                    <span className="txt">
                      <strong>{l.title}</strong>
                      <span className="desc">{l.desc}</span>
                      <span className="short">{l.short}</span>
                      <span className="sr-only"> (abre em nova aba)</span>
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
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              </div>

              <footer>
                <div className="mark">João Cronemberger</div>
                <p>© 2026 · Feito com café e IA</p>
              </footer>
            </div>
          </div>

          <div className="loader" aria-hidden="true">
            <span className="loader-mark">JC</span>
            <span className="loader-bar" />
          </div>

          {/* Theme switch: the moon is lit in the dark theme, engraved in the light one. */}
          <button
            type="button"
            className="tgl"
            role="switch"
            aria-checked={wanted === "dark"}
            aria-label="Modo escuro"
            onClick={(e) => {
              const next: Theme = wanted === "dark" ? "light" : "dark";
              setWanted(next);
              themeRef.current(next);
              try {
                localStorage.setItem(THEME_KEY, next);
              } catch {
                /* private mode: the choice just isn't remembered */
              }
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                className="moon"
                d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5a8.6 8.6 0 1 0 11.1 11.1Z"
              />
            </svg>
          </button>

          <div className="hint" ref={hintRef} aria-hidden="true">
            <span>Role</span>
            <div className="line" />
          </div>
        </div>
      </main>
    </div>
  );
}
