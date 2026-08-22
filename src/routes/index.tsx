import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "João Cronemberger — Engenheiro e Criador" },
      {
        name: "description",
        content:
          "Link-in-bio de João Cronemberger: Diário Maná, Achados do João e Instagram em um só lugar.",
      },
      { property: "og:title", content: "João Cronemberger — Engenheiro e Criador" },
      {
        property: "og:description",
        content:
          "Link-in-bio de João Cronemberger: Diário Maná, Achados do João e Instagram em um só lugar.",
      },
      { property: "og:type", content: "profile" },
      { property: "og:url", content: "https://joaocronemberger.app/" },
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
            ],
          },
        }),
      },
    ],
  }),
  component: Index,
});

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function bandOpacity(p: number, inA: number, inB: number, outA: number, outB: number) {
  if (p < inA || p > outB) return 0;
  if (p < inB) return ease((p - inA) / (inB - inA));
  if (p > outA) return 1 - ease((p - outA) / (outB - outA));
  return 1;
}

function Index() {
  const heroRef = useRef<HTMLElement | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const b1Ref = useRef<HTMLDivElement | null>(null);
  const b2Ref = useRef<HTMLDivElement | null>(null);
  const b3Ref = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);
  const revealRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const hero = heroRef.current;
    const photo = photoRef.current;
    const wrap = wrapRef.current;
    const veil = veilRef.current;
    const frame = frameRef.current;
    const b1 = b1Ref.current;
    const b2 = b2Ref.current;
    const b3 = b3Ref.current;
    const hint = hintRef.current;
    if (!hero || !photo || !wrap || !veil || !frame || !b1 || !b2 || !b3 || !hint) return;

    const lastO = new WeakMap<HTMLElement, number>();
    function setBand(el: HTMLElement, o: number) {
      const last = lastO.get(el);
      if (last !== undefined && Math.abs(last - o) < 0.004) return;
      lastO.set(el, o);
      el.style.opacity = String(o);
      el.style.transform = "translateY(" + ((1 - o) * 24).toFixed(1) + "px)";
    }

    let target = 0;
    let shown = -1;
    let raf: number | null = null;
    let lastT = 0;

    function measure() {
      const r = hero!.getBoundingClientRect();
      const total = r.height - innerHeight;
      target = total > 0 ? clamp(-r.top / total, 0, 1) : 1;
    }

    function frameLoop(t: number) {
      raf = null;
      const dt = Math.min(48, t - (lastT || t));
      lastT = t;
      const k = 1 - Math.pow(1 - 0.14, dt / 16.67);
      shown = shown < 0 ? target : shown + (target - shown) * k;

      const p = shown;
      const scale = 1.12 - 0.1 * ease(clamp(p / 0.85, 0, 1));
      const drift = -(p * 7);
      photo!.style.transform = "scale(" + scale.toFixed(4) + ")";
      wrap!.style.transform = "translateY(" + drift.toFixed(2) + "%)";
      veil!.style.opacity = (bandOpacity(p, 0.25, 0.45, 0.75, 0.95) * 0.9).toFixed(3);
      frame!.style.clipPath =
        "inset(0 0 " + ((1 - clamp(p / 0.28, 0, 1)) * 100).toFixed(1) + "% 0)";

      setBand(b1!, bandOpacity(p, 0.02, 0.1, 0.24, 0.32));
      setBand(b2!, bandOpacity(p, 0.36, 0.44, 0.56, 0.64));
      setBand(b3!, bandOpacity(p, 0.68, 0.76, 0.86, 0.94));
      hint!.style.opacity = (1 - clamp(p / 0.08, 0, 1)).toFixed(2);

      if (Math.abs(target - shown) > 0.0005) raf = requestAnimationFrame(frameLoop);
      else lastT = 0;
    }

    function kick() {
      measure();
      if (!raf && !reduce.matches) raf = requestAnimationFrame(frameLoop);
    }

    const onChange = () => location.reload();

    if (!reduce.matches) {
      addEventListener("scroll", kick, { passive: true });
      addEventListener("resize", kick);
      kick();
    }
    reduce.addEventListener("change", onChange);

    const els = Array.from(
      revealRef.current?.querySelectorAll<HTMLElement>(".card, .insta") ?? [],
    );
    const timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      (es) => {
        es.forEach((e) => {
          if (e.isIntersecting) {
            const el = e.target as HTMLElement;
            const d = Number(el.dataset["delay"] || 0);
            timers.push(setTimeout(() => el.classList.add("in"), d));
            io.unobserve(el);
          }
        });
      },
      { threshold: 0.25 },
    );
    els.forEach((el, i) => {
      el.dataset["delay"] = String(i * 140);
      io.observe(el);
    });

    return () => {
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
      reduce.removeEventListener("change", onChange);
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      io.disconnect();
    };
  }, []);

  return (
    <div className="jc">
      <section className="hero" ref={heroRef}>
        <div className="stage">
          <div className="photo-wrap" ref={wrapRef}>
            <div className="photo" ref={photoRef} />
          </div>
          <div className="grade" />
          <div className="gold-veil" ref={veilRef} />
          <div className="frame" ref={frameRef} />

          <div className="band band-1" ref={b1Ref}>
            <span className="kicker">@joao_cronemberger</span>
            <h1>
              João <em>Cronemberger</em>
              <span className="sr-only"> — Engenheiro e Criador</span>
            </h1>
          </div>

          <div className="band band-2" ref={b2Ref}>
            <p>Engenheiro por formação. Criador por escolha.</p>
          </div>

          <div className="band band-3" ref={b3Ref}>
            <p>O que eu construo está logo abaixo</p>
          </div>

          <div className="hint" ref={hintRef}>
            <span>Deslize</span>
            <div className="line" />
          </div>
        </div>
      </section>

      <main className="links" ref={revealRef}>
        <h2>Meus links</h2>
        <p className="sub">Dois lugares, tudo que eu faço.</p>

        <a
          className="card"
          href="https://diariodeoracaomana.lovable.app"
          target="_blank"
          rel="noopener"
        >
          <span className="num">01</span>
          <span className="txt">
            <strong>Diário Maná</strong>
            <span>Diário digital de oração. Sua rotina com Deus, organizada em um só lugar.</span>
          </span>
          <span className="arrow">
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="7" y1="17" x2="17" y2="7" />
              <polyline points="7 7 17 7 17 17" />
            </svg>
          </span>
        </a>

        <a
          className="card"
          href="https://collshp.com/joao2026?view=storefront"
          target="_blank"
          rel="noopener"
        >
          <span className="num">02</span>
          <span className="txt">
            <strong>Achados do João</strong>
            <span>Minha vitrine. Os produtos que eu uso, testo e recomendo.</span>
          </span>
          <span className="arrow">
            <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="7" y1="17" x2="17" y2="7" />
              <polyline points="7 7 17 7 17 17" />
            </svg>
          </span>
        </a>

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
      </main>

      <footer>
        <div className="mark">João Cronemberger</div>
        <p>© 2026 · Feito com café e IA</p>
      </footer>
    </div>
  );
}
