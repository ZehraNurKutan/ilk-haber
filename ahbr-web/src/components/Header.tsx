import Link from "next/link";

const nav = [
  { href: "#son-dakika", label: "SON DAKİKA" },
  { href: "#gundem", label: "GÜNDEM" },
  { href: "#ekonomi", label: "EKONOMİ" },
  { href: "#dunya", label: "DÜNYA" },
  { href: "#spor", label: "SPOR" },
  { href: "#resmi-ilan", label: "RESMİ İLAN" },
];

type Props = {
  goldText: string;
  tempText: string;
};

export function Header({ goldText, tempText }: Props) {
  return (
    <header className="bg-white border-b-[3px] border-b-brand-red sticky top-9 z-40 px-3 sm:px-5">
      <div className="mx-auto max-w-[1300px]">
        <div className="h-[60px] flex items-center gap-5">
          <Link
            href="/"
            className="shrink-0 rounded bg-brand-red px-3.5 py-1.5 text-white font-black tracking-[-0.03em] leading-none"
          >
            <span className="text-[22px]">a</span>
            <span className="block text-[11px] tracking-[0.22em] font-black -mt-0.5">
              HBR
            </span>
          </Link>

          <nav className="hidden lg:flex flex-1 items-center">
            {nav.map((i, idx) => (
              <a
                key={i.href}
                href={i.href}
                className={[
                  "h-[60px] px-3.5 text-[13px] font-semibold whitespace-nowrap flex items-center",
                  "border-b-[3px] border-transparent -mb-[3px]",
                  idx === 0
                    ? "border-b-brand-red text-brand-red"
                    : "text-black/85 hover:text-brand-red hover:border-b-brand-red",
                ].join(" ")}
              >
                {i.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-4 text-[13px] whitespace-nowrap">
            <div className="hidden sm:flex items-center gap-2 rounded bg-brand-red px-2.5 py-1.5 text-white text-[12px] font-bold">
              <span className="inline-block size-2 rounded-full bg-white animate-pulse" />
              CANLI YAYIN
            </div>
            <div className="hidden md:flex items-center gap-1 font-bold text-brand-red">
              ALTIN {goldText} ▲
            </div>
            <div className="hidden md:flex items-center gap-1 font-semibold text-black/75">
              ☁️ {tempText}
            </div>
            <button className="text-[18px]" aria-label="Ara" title="Ara">
              🔍
            </button>
            <button className="text-[18px] lg:hidden" aria-label="Menü" title="Menü">
              ☰
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

