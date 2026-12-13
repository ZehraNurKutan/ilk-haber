"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import type { HeroSlide, NewsItem } from "@/lib/types";

type Props = {
  slides: HeroSlide[];
  liveTitle: string;
  liveUrl: string;
  rightGrid: NewsItem[];
  breakingRight?: { label: string; title: string };
};

export function HeroSlider({ slides, liveTitle, liveUrl, rightGrid, breakingRight }: Props) {
  const [idx, setIdx] = useState(0);
  const timer = useRef<number | null>(null);

  const active = slides[idx] ?? slides[0];
  const dots = useMemo(() => slides.map((s) => s.id), [slides]);

  useEffect(() => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      setIdx((p) => (p + 1) % slides.length);
    }, 5000);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [slides.length]);

  return (
    <section className="mx-auto max-w-[1300px] px-3 sm:px-5 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-4 mb-6">
        <div className="relative overflow-hidden rounded-md bg-black h-[360px] sm:h-[420px]">
          <Image
            src={active.image}
            alt={active.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 65vw"
            className="object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/80 via-black/20 to-transparent">
            <h2 className="text-white text-[24px] font-black leading-tight drop-shadow">
              {active.title.includes("—") ? (
                <>
                  {active.title.split("—")[0].trim()}
                  <br />
                  <span className="text-yellow-300">{active.title.split("—")[1].trim()}</span>
                </>
              ) : (
                <>
                  <span className="text-yellow-300">SON DAKİKA</span> {active.title}
                </>
              )}
            </h2>
          </div>

          <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-3">
            <button
              aria-label="Önceki"
              className="size-11 rounded-full bg-black/40 text-white text-2xl font-black hover:bg-brand-red transition-colors"
              onClick={() => setIdx((p) => (p - 1 + slides.length) % slides.length)}
            >
              ‹
            </button>
            <button
              aria-label="Sonraki"
              className="size-11 rounded-full bg-black/40 text-white text-2xl font-black hover:bg-brand-red transition-colors"
              onClick={() => setIdx((p) => (p + 1) % slides.length)}
            >
              ›
            </button>
          </div>

          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
            {dots.map((id, i) => (
              <button
                key={id}
                aria-label={`Slayt ${i + 1}`}
                className={[
                  "h-2 w-2 rounded-full transition-colors",
                  i === idx ? "bg-white" : "bg-white/50 hover:bg-white/80",
                ].join(" ")}
                onClick={() => setIdx(i)}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="relative overflow-hidden rounded-md bg-zinc-950 h-[200px] flex items-center justify-center">
            <div className="absolute left-2 top-2 rounded-sm bg-brand-red px-2 py-1 text-[10px] font-extrabold text-white flex items-center gap-2">
              <span className="inline-block size-2 rounded-full bg-white animate-pulse" />
              CANLI
            </div>
            <button
              className="text-center text-white"
              onClick={() => window.open(liveUrl, "_blank")}
              title={liveTitle}
            >
              <div className="mx-auto mb-2 size-14 rounded-full bg-brand-red/90 grid place-items-center text-2xl font-black">
                ▶
              </div>
              <div className="font-extrabold">{liveTitle}</div>
              <div className="text-[12px] text-white/70">Canlı yayını izlemek için tıklayın</div>
            </button>
          </div>

          {breakingRight ? (
            <div className="flex items-center gap-2 bg-zinc-950 px-2.5 py-1.5 text-white text-[11px] rounded">
              <span className="bg-brand-red px-2 py-0.5 text-[10px] font-extrabold rounded-sm whitespace-nowrap">
                {breakingRight.label}
              </span>
              <span className="font-bold line-clamp-1">{breakingRight.title}</span>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            {rightGrid.slice(0, 4).map((n) => (
              <article
                key={n.id}
                className="group overflow-hidden rounded-md border border-black/10 bg-white hover:shadow-md transition-shadow"
                role="button"
                tabIndex={0}
                onClick={() => alert(n.title)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    alert(n.title);
                  }
                }}
              >
                <div className="relative h-[80px]">
                  <Image
                    src={n.image}
                    alt={n.title}
                    fill
                    sizes="(max-width: 1024px) 50vw, 20vw"
                    className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-2">
                  <div className="text-[12px] font-semibold leading-snug text-black">
                    {n.title}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

