// Esqueleto de carregamento: só para dado assíncrono. O pai marca aria-busy.
import './ui.css';

export default function Esqueleto({ linhas = 4, altura = 16 }: { linhas?: number; altura?: number }) {
  return (
    <div className="hp-esqueleto" aria-hidden="true">
      {Array.from({ length: linhas }, (_, i) => (
        <span key={i} className="hp-esqueleto-linha" style={{ height: `${altura}px`, width: i === linhas - 1 ? '62%' : '100%' }} />
      ))}
    </div>
  );
}
