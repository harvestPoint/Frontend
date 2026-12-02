// Painel: agrupa uma unidade de informação. 'cartao' tem borda e fundo de
// superfície; 'plano' é só o bloco com título, para não aninhar cartões.
// A altura vem do conteúdo.
import type { ReactNode } from 'react';
import './ui.css';

type Props = {
  titulo?: string;
  descricao?: string;
  acoes?: ReactNode;
  variante?: 'cartao' | 'plano';
  children: ReactNode;
};

export default function Painel({ titulo, descricao, acoes, variante = 'cartao', children }: Props) {
  return (
    <section className={`hp-painel hp-painel--${variante}`}>
      {titulo || acoes ? (
        <header className="hp-painel-topo">
          <div style={{ minWidth: 0 }}>
            {titulo ? <h2 className="hp-painel-titulo">{titulo}</h2> : null}
            {descricao ? <p className="hp-painel-desc">{descricao}</p> : null}
          </div>
          {acoes ? <div className="hp-painel-acoes">{acoes}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
