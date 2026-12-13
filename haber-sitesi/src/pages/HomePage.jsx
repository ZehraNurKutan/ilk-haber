import { useHomeData } from '../hooks/useHomeData';
import HeroSlider from '../components/home/HeroSlider';
import MidNewsGrid from '../components/home/MidNewsGrid';
import CategorySection from '../components/home/CategorySection';

export default function HomePage() {
  const { loading, error, heroSlides, midNews, sections } = useHomeData();

  if (loading) return <div className="loading-block">Haberler yükleniyor…</div>;
  if (error) return <div className="error-block">{error}</div>;

  return (
    <>
      <HeroSlider slides={heroSlides} />
      <MidNewsGrid items={midNews} />
      {sections.map((s) => (
        <CategorySection key={s.slug} slug={s.slug} name={s.name} items={s.items} />
      ))}
    </>
  );
}
