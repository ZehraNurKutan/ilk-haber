"use client";

import Image from "next/image";
import type { NewsItem } from "@/lib/types";

export type NewsCardSize = "heroTall" | "medium" | "small";

type Props = {
  item: NewsItem;
  size: NewsCardSize;
};

export function NewsCard({ item, size }: Props) {
  const isOverlay = size === "heroTall";

  const imgH =
    size === "heroTall" ? "h-[360px] sm:h-[420px]" : size === "medium" ? "h-[170px]" : "h-[120px]";

  return (
    <article
      className={[
        "group overflow-hidden rounded-md bg-white transition-transform duration-200",
        "hover:-translate-y-0.5 hover:shadow-lg",
        isOverlay ? "relative" : "",
      ].join(" ")}
      role="button"
      tabIndex={0}
      onClick={() => alert(item.title)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          alert(item.title);
        }
      }}
    >
      <div className={["relative w-full", imgH].join(" ")}>
        <Image
          src={item.image}
          alt={item.title}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />

        {isOverlay ? (
          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/80 via-black/35 to-transparent">
            <div className="text-[11px] font-extrabold tracking-widest uppercase text-yellow-300">
              {item.category}
            </div>
            <h3 className="mt-1 text-white text-[18px] sm:text-[22px] font-black leading-tight">
              {item.title}
            </h3>
          </div>
        ) : null}
      </div>

      {!isOverlay ? (
        <div className="p-3">
          <div className="text-[11px] font-extrabold tracking-widest uppercase text-brand-red">
            {item.category}
          </div>
          <h3
            className={[
              "mt-1 font-extrabold leading-snug text-black",
              size === "medium" ? "text-[15px]" : "text-[13px]",
            ].join(" ")}
          >
            {item.title}
          </h3>
        </div>
      ) : null}
    </article>
  );
}

