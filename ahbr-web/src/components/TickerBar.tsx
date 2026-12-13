"use client";

import type { BreakingItem } from "@/lib/types";

type Props = {
  items: BreakingItem[];
};

export function TickerBar({ items }: Props) {
  // Duplicate for continuous effect
  const loop = [...items, ...items];

  return (
    <div className="bg-brand-red text-white sticky top-0 z-50">
      <div className="mx-auto max-w-[1300px] px-3 sm:px-5">
        <div className="flex items-center h-9 overflow-hidden whitespace-nowrap">
          <div className="marquee flex-1">
            <div className="marquee__inner items-center text-[13px] font-semibold">
              {loop.map((n, idx) => (
                <span key={`${n.id}-${idx}`} className="mx-5 inline-flex items-center">
                  <span className="text-yellow-200 font-black mr-2">●</span>
                  <button
                    className="hover:underline underline-offset-4"
                    title={n.title}
                    onClick={() => alert(n.title)}
                  >
                    {n.title}
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

