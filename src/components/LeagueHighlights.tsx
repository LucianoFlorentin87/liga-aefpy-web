"use client";

import Link from "next/link";
import { FaArrowLeft, FaArrowRight, FaPause, FaPlay } from "react-icons/fa6";
import { useEffect, useState } from "react";

type Highlight = { href: string; title: string; label: string; image?: string | null };

const features: Highlight[] = [
  { label: "Competición", title: "Conocé el reglamento", href: "/reglamento" },
  { label: "Temporadas", title: "Reviví las ligas anteriores", href: "/historico" },
  { label: "Participantes", title: "Descubrí los planteles", href: "/equipos" },
];

export function LeagueHighlights({ news }: { news: Highlight[] }) {
  const slides = [...news, ...features].slice(0, 3);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const slide = slides[index];
  const image = slide.image && failed !== slide.image ? slide.image : null;

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!playing || hover) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % slides.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [playing, hover, slides.length]);

  function select(i: number) {
    setPlaying(false);
    setIndex((i + slides.length) % slides.length);
  }

  return (
    <section className="arena-news arena-section" aria-label="Destacados de la liga"
      onFocus={event => { if (event.target.matches(":focus-visible")) setPlaying(false); }}>
      <div className="league-highlights container-page">
        <div className="highlight-heading">
          <h2>{news.length ? "Noticias" : "Destacados"}</h2>
          {news.length > 0 && <Link href="/noticias">Todas las noticias ↗</Link>}
        </div>
        <div aria-live={playing ? "off" : "polite"}
          onPointerEnter={event => setHover(event.pointerType === "mouse")}
          onPointerLeave={() => setHover(false)}
          onPointerCancel={() => setHover(false)}>
          <Link className="highlight-banner" href={slide.href} data-slide={index}>
            <div key={slide.href} className="highlight-copy">
              <span>{slide.label}</span>
              <strong>{slide.title}</strong>
              <span>{slide.href.startsWith("/noticias/") ? "Leer noticia" : "Ver detalles"} ↗</span>
            </div>
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element -- imágenes externas de las noticias
              <img src={image} alt="" loading="lazy" onError={() => setFailed(image)} />
            ) : (
              <svg viewBox="0 0 200 200" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round">
                {slide.href === "/reglamento" ? <path d="M42 20h84l32 32v128H42z M124 20v36h34 M68 80h64 M68 108h64 M68 136h36" />
                  : slide.href === "/historico" ? <path d="M55 26h90v42q0 54-45 54T55 68z M55 42H20q0 54 42 54 M145 42h35q0 54-42 54 M100 122v38 M72 161h56l10 17H62z" />
                  : <path d="M76 22q24 34 48 0l28 10 36 43-32 24-15-17v94H59V82L44 99 12 75l36-43z M82 75h36 M100 75v55" />}
              </svg>
            )}
          </Link>
        </div>
        <div className="highlight-controls" role="group" aria-label="Controles de destacados">
          <button type="button" aria-label="Anterior" onClick={() => select(index - 1)}><FaArrowLeft aria-hidden="true" /></button>
          {slides.map((item,i) => <button type="button" className="highlight-step" key={item.href} aria-current={index === i ? "true" : undefined}
            aria-label={"Mostrar " + item.title} onClick={() => select(i)}><span /></button>)}
          <button type="button" aria-label="Siguiente" onClick={() => select(index + 1)}><FaArrowRight aria-hidden="true" /></button>
          <button type="button" aria-label={playing ? "Pausar rotación" : "Reproducir destacados"} onClick={() => setPlaying(v => !v)}>{playing ? <FaPause aria-hidden="true" /> : <FaPlay aria-hidden="true" />}</button>
        </div>
      </div>
    </section>
  );
}
