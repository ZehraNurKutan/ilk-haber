"use client";

import type { NewsItem } from "@/lib/types";
import Image from "next/image";

type Tone = "red" | "blue";

type Props = {
  id: string;
  title: string;
  tone: Tone;
  items: NewsItem[]; // expects 9 items
};

function SectionHeader({ title, tone }: { title: string; tone: Tone }) {
  const accent = tone === "red" ? "text-brand-red" : "text-sky-700";
  const barBg = tone === "red" ? "bg-brand-red" : "bg-sky-700";

  return (
    <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-black/10">
      <div className="flex items-center gap-3">
        <div className="text-[20px] font-extrabold">{title}</div>
        <div className={["relative w-[60px] h-1 rounded", barBg, "overflow-hidden"].join(" ")}>
          <div className="absolute left-[-100%] top-0 h-full w-full bg-white/55 animate-[bar-anim_1.5s_infinite]" />
        </div>
      </div>
      <a href="#" className={["text-[13px] font-semibold hover:underline", accent].join(" ")}>
        Daha Fazlası ›
      </a>
    </div>
  );
}

export function CategorySection({ id, title, tone, items }: Props) {
  const [hero, m1, m2, s1, s2, b1, b2, b3, b4] = items;
  const accent = tone === "red" ? "text-brand-red" : "text-sky-700";

  return (
    <section id={id} className="mx-auto max-w-[1300px] px-3 sm:px-5 py-4">
      <SectionHeader title={title} tone={tone} />

      <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr_1fr] grid-rows-[auto_auto] gap-2.5">
        <article
          className="relative overflow-hidden rounded bg-white cursor-pointer lg:row-span-2"
          onClick={() => alert(hero.title)}
          role="button"
          tabIndex={0}
        >
          <div className="relative h-[260px] sm:h-[340px]">
            <Image src={hero.image} alt={hero.title} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 50vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <div className={["text-[11px] font-extrabold uppercase tracking-widest", accent].join(" ")}>
                {hero.category}
              </div>
              <div className="mt-1 text-white text-[17px] font-extrabold leading-snug">
                {hero.title}
              </div>
            </div>
          </div>
        </article>

        {[m1, m2].map((n) => (
          <article
            key={n.id}
            className="overflow-hidden rounded bg-white cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => alert(n.title)}
            role="button"
            tabIndex={0}
          >
            <div className="relative h-[140px]">
              <Image src={n.image} alt={n.title} fill className="object-cover" sizes="(max-width: 1024px) 50vw, 22vw" />
            </div>
            <div className="p-2">
              <div className="text-[13px] font-bold leading-snug text-black">{n.title}</div>
            </div>
          </article>
        ))}

        {[s1, s2].map((n) => (
          <article
            key={n.id}
            className="overflow-hidden rounded bg-white cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => alert(n.title)}
            role="button"
            tabIndex={0}
          >
            <div className="relative h-[90px]">
              <Image src={n.image} alt={n.title} fill className="object-cover" sizes="(max-width: 1024px) 50vw, 22vw" />
            </div>
            <div className="p-2">
              <div className="text-[12px] font-semibold leading-snug text-black">{n.title}</div>
            </div>
          </article>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2.5">
        {[b1, b2, b3, b4].map((n) => (
          <article
            key={n.id}
            className="overflow-hidden rounded bg-white cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => alert(n.title)}
            role="button"
            tabIndex={0}
          >
            <div className="relative h-[90px]">
              <Image src={n.image} alt={n.title} fill className="object-cover" sizes="(max-width: 1024px) 50vw, 18vw" />
            </div>
            <div className="p-2">
              <div className="text-[12px] font-semibold leading-snug text-black">{n.title}</div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

