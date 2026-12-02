// Moldura de gráfico: título, período, unidade, fonte e data de atualização
// sempre visíveis, e um resumo em texto (alternativa para quem não vê o gráfico).
import type { ReactNode } from 'react';
import './ui.css';

type Props = {
  titulo: string;
  periodo?: string;
  unidade?: string;
  fonte: string;
  atualizadoEm?: string;
  resumo: string;
  children: ReactNode;
};

export default function MolduraGrafico({ titulo, periodo, unidade, fonte, atualizadoEm, resumo, children }: Props) {
  return (
    <figure className="hp-grafico">
      <header className="hp-grafico-topo">
        <h3 className="hp-grafico-titulo">{titulo}</h3>
        {periodo || unidade ? (
          <p className="hp-grafico-sub">{[periodo, unidade].filter(Boolean).join(' · ')}</p>
        ) : null}
      </header>
      <div className="hp-grafico-area" aria-hidden="true">{children}</div>
      <figcaption className="hp-grafico-rodape">
        <span data-resumo className="hp-grafico-resumo">{resumo}</span>
        <span className="hp-grafico-fonte">
          <span data-fonte>Fonte: {fonte}</span>
          {atualizadoEm ? <span data-atualizado>Atualizado em {atualizadoEm}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}
