import { CategorySection } from "@/components/CategorySection";
import { ColumnistSection } from "@/components/ColumnistSection";
import { FinancialBar } from "@/components/FinancialBar";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { HeroSlider } from "@/components/HeroSlider";
import { TickerBar } from "@/components/TickerBar";
import {
  breakingNews,
  categoryNews,
  columnists,
  heroBreaking,
  heroSlides,
  liveTv,
  markets,
  prayer,
  weather,
} from "@/lib/dummyData";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f5f5f5] text-black">
      <TickerBar items={breakingNews} />
      <Header goldText="6.897" tempText="22°C" />
      <FinancialBar markets={markets} weather={weather} prayer={prayer} />

      <main>
        <HeroSlider
          slides={heroSlides}
          liveTitle={liveTv.title}
          liveUrl={liveTv.url}
          breakingRight={heroBreaking}
          rightGrid={[
            ...categoryNews["Gündem"].slice(0, 2),
            ...categoryNews["Ekonomi"].slice(0, 2),
          ]}
        />

        <CategorySection
          id="gundem"
          title="GÜNDEM"
          tone="red"
          items={categoryNews["Gündem"]}
        />
        <CategorySection
          id="ekonomi"
          title="EKONOMİ"
          tone="blue"
          items={categoryNews["Ekonomi"]}
        />
        <CategorySection
          id="dunya"
          title="DÜNYA"
          tone="blue"
          items={categoryNews["Dünya"]}
        />
        <CategorySection
          id="spor"
          title="SPOR"
          tone="red"
          items={categoryNews["Spor"]}
        />

        <ColumnistSection items={columnists} />
      </main>

      <Footer />
    </div>
  );
}
