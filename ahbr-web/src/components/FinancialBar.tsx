"use client";

import type { MarketItem, PrayerCountdown, WeatherWidget } from "@/lib/types";
import { useEffect, useMemo, useState } from "react";

type Props = {
  markets: MarketItem[];
  weather: WeatherWidget;
  prayer: PrayerCountdown;
};

function MarketChip({ item }: { item: MarketItem }) {
  const up = item.arrow === "up";
  return (
    <div className="flex items-center gap-2 whitespace-nowrap text-[12px] font-bold">
      <span className="text-black/55">{item.label}:</span>
      <span className="text-black">{item.value}</span>
      <span className={up ? "text-emerald-600" : "text-red-600"}>
        {item.changePercent} {up ? "▲" : "▼"}
      </span>
    </div>
  );
}

export function FinancialBar({ markets, weather, prayer }: Props) {
  const initialSeconds = useMemo(() => {
    // Accepts "HH:MM:SS" remaining from dummy data.
    const m = /^(\d{2}):(\d{2}):(\d{2})$/.exec(prayer.remaining.trim());
    if (!m) return 0;
    const hh = Number(m[1]);
    const mm = Number(m[2]);
    const ss = Number(m[3]);
    return hh * 3600 + mm * 60 + ss;
  }, [prayer.remaining]);

  const [clock, setClock] = useState("--:--:--");
  const [remainingSec, setRemainingSec] = useState(initialSeconds);

  useEffect(() => {
    const tick = () => {
      const n = new Date();
      const t =
        String(n.getHours()).padStart(2, "0") +
        ":" +
        String(n.getMinutes()).padStart(2, "0") +
        ":" +
        String(n.getSeconds()).padStart(2, "0");
      setClock(t);
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remaining = useMemo(() => {
    const s = remainingSec;
    const hh = String(Math.floor(s / 3600)).padStart(2, "0");
    const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  }, [remainingSec]);

  return (
    <div className="bg-white border-b border-black/10 px-3 sm:px-5 py-2">
      <div className="mx-auto max-w-[1300px] flex items-center gap-0">
        <div className="flex-1 overflow-x-auto no-scrollbar">
          <div className="flex items-stretch">
            {markets.map((m) => (
              <div
                key={m.key}
                className="min-w-[90px] px-4 py-1 border-r border-black/10 flex flex-col items-center justify-center"
              >
                <div className="text-[10px] font-semibold text-black/45">{m.label}</div>
                <div className="text-[13px] font-extrabold text-black">{m.value}</div>
                <div
                  className={[
                    "mt-0.5 rounded px-1.5 py-[1px] text-[11px] font-extrabold text-white",
                    m.arrow === "up" ? "bg-emerald-600" : "bg-brand-red",
                  ].join(" ")}
                >
                  {m.changePercent} {m.arrow === "up" ? "▲" : "▼"}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden lg:flex items-center gap-5 ml-auto pl-5 text-[13px]">
          <div className="rounded bg-sky-700 px-3.5 py-2 text-white font-semibold flex items-center gap-2">
            🌤️ <span className="font-extrabold">{weather.city} ▼</span> {weather.tempC}°C{" "}
            <span className="opacity-90">{weather.status}</span>
          </div>

          <div className="flex items-center gap-2 text-black/70">
            <span className="text-[20px]">🕌</span>
            <div className="leading-tight">
              <div className="text-[10px] font-semibold text-black/45">{prayer.label}</div>
              <div className="text-[15px] font-extrabold text-black/80">{clock}</div>
            </div>
            <div className="hidden xl:block text-[15px] font-extrabold text-brand-red">
              {remaining}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

