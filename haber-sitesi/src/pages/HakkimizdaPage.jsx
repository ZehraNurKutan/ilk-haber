import { BRAND } from '../config/constants';

export default function HakkimizdaPage() {
  return (
    <div className="static-page">
      <h1>Hakkımızda</h1>
      <p>
        <strong>{BRAND.name}</strong>, Türkiye ve dünyadan son dakika haberlerini tarafsız ve hızlı şekilde
        okuyucularına ulaştıran dijital haber platformudur.
      </p>
      <p>
        Gündem, ekonomi, spor, teknoloji ve daha birçok kategoride güncel içerikler sunuyoruz. Yapay zeka destekli
        özet özelliğimizle haberleri hızlıca kavrayabilirsiniz.
      </p>
    </div>
  );
}
