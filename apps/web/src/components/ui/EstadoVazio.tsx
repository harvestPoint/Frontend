// Estado vazio, sem resultado (filtro) ou erro — três situações diferentes,
// com textos diferentes. O erro usa role=alert.
import type { ReactNode } from 'react';
import './ui.css';

type Props = {
  icone: string;
  titulo: string;
  texto?: string;
  acao?: ReactNode;
  tipo?: 'vazio' | 'sem-resultado' | 'erro';
};

export default function EstadoVazio({ icone, titulo, texto, acao, tipo = 'vazio' }: Props) {
  return (
    <div className={`hp-vazio hp-vazio--${tipo}`} data-tipo={tipo} role={tipo === 'erro' ? 'alert' : undefined}>
      <span className="hp-ic hp-vazio-ic" aria-hidden="true">{icone}</span>
      <p className="hp-vazio-titulo">{titulo}</p>
      {texto ? <p className="hp-vazio-texto">{texto}</p> : null}
      {acao ? <div className="hp-vazio-acao">{acao}</div> : null}
    </div>
  );
}
