"use client";

import Image from "next/image";
import { useRef } from "react";
import type { Columnist } from "@/lib/types";

type Props = {
  items: Columnist[];
};

export function ColumnistSection({ items }: Props) {
  const scroller = useRef<HTMLDivElement | null>(null);

  const scrollBy = (dx: number) => {
    scroller.current?.scrollBy({ left: dx, behavior: "smooth" });
  };

  return (
    <section id="yazarlar" className="mx-auto max-w-[1400px] px-3 sm:px-4 py-8">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-[22px] font-black tracking-wide uppercase">YAZARLAR</h2>
        <div className="flex items-center gap-2">
          <button
            className="size-10 rounded-full border border-black/10 bg-white text-xl font-black hover:bg-black/[0.03]"
            aria-label="Geri"
            onClick={() => scrollBy(-320)}
          >
            ‹
          </button>
          <button
            className="size-10 rounded-full border border-black/10 bg-white text-xl font-black hover:bg-black/[0.03]"
            aria-label="İleri"
            onClick={() => scrollBy(320)}
          >
            ›
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        className="flex gap-5 overflow-x-auto no-scrollbar scroll-smooth pb-2"
      >
        {items.map((a) => (
          <article
            key={a.id}
            className="w-[210px] shrink-0 rounded-md bg-white border border-black/10 p-4 hover:shadow-md transition-shadow"
            role="button"
            tabIndex={0}
            onClick={() => alert(a.articleTitle)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                alert(a.articleTitle);
              }
            }}
          >
            <div className="flex flex-col items-center text-center">
              <div className="relative size-20 rounded-full overflow-hidden ring-2 ring-white shadow">
                <Image
                  src={a.image}
                  alt={a.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </div>
              <div className="mt-3 text-[13px] font-bold text-black/55">{a.name}</div>
              <div className="mt-2 text-[14px] font-extrabold leading-snug text-black">
                {a.articleTitle}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

