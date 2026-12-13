import Link from "next/link";

const footerCols: { title: string; links: string[] }[] = [
  { title: "Kategoriler", links: ["Video", "Canlı", "Gündem", "Ekonomi", "Dünya", "Spor", "Magazin"] },
  { title: "Programlar", links: ["Sabah Ajansı", "Günün İçinden", "Arka Plan", "Gece Ajansı", "Spor Bülteni"] },
  { title: "Video", links: ["Haber Videoları", "Özel Röportajlar", "Belgeseller", "Canlı Yayınlar"] },
  { title: "Galeri", links: ["En Yeniler", "Gündem", "Spor", "Magazin", "Teknoloji"] },
  { title: "Kurumsal", links: ["İnternet Reklam", "RSS", "Hakkımızda", "İletişim", "Gizlilik Bildirimi"] },
];

const socials = [
  { label: "Facebook", icon: "f" },
  { label: "X", icon: "𝕏" },
  { label: "Instagram", icon: "IG" },
  { label: "YouTube", icon: "YT" },
  { label: "Flipboard", icon: "F" },
  { label: "RSS", icon: "RSS" },
];

export function Footer() {
  return (
    <footer className="mt-10 bg-zinc-900 text-zinc-200">
      <div className="mx-auto max-w-[1400px] px-3 sm:px-4 pt-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between border-b border-white/10 pb-8">
          <div className="flex items-baseline gap-2">
            <span className="text-[34px] font-black tracking-[-0.04em] text-white leading-none">
              a
            </span>
            <span className="text-[26px] font-black tracking-[-0.02em] leading-none text-white">
              HBR
            </span>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-1 lg:justify-center">
            <div className="flex items-center gap-3">
              <span className="text-[12px] font-extrabold tracking-widest uppercase text-white">
                Bizi Takip Edin
              </span>
              <div className="flex items-center gap-2">
                {socials.map((s) => (
                  <Link
                    key={s.label}
                    href="#"
                    className="size-9 rounded-full bg-white/10 hover:bg-brand-red text-white grid place-items-center text-[12px] font-black transition-colors"
                    aria-label={s.label}
                    title={s.label}
                  >
                    {s.icon}
                  </Link>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="#"
                className="h-10 px-4 rounded-md bg-white/10 hover:bg-white/15 grid place-items-center text-[12px] font-extrabold"
              >
                App Store
              </Link>
              <Link
                href="#"
                className="h-10 px-4 rounded-md bg-white/10 hover:bg-white/15 grid place-items-center text-[12px] font-extrabold"
              >
                Google Play
              </Link>
              <Link
                href="#"
                className="h-10 px-4 rounded-md bg-white/10 hover:bg-white/15 grid place-items-center text-[12px] font-extrabold"
              >
                App Gallery
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 py-10 md:grid-cols-3 lg:grid-cols-5">
          {footerCols.map((c) => (
            <div key={c.title}>
              <h4 className="text-[14px] font-extrabold uppercase tracking-wide text-white mb-3">
                {c.title}
              </h4>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l}>
                    <Link href="#" className="text-[13px] text-zinc-300 hover:text-white">
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-zinc-950 py-4 text-center text-[12px] text-zinc-500">
        © 2026 aHBR Demo — Tüm hakları saklıdır.
      </div>
    </footer>
  );
}

