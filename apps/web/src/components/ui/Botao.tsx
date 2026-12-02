// Botão da base de componentes. Uma ação principal por contexto (primario);
// secundário e fantasma para o resto; perigo para excluir/sair.
// carregando ⇒ desativado + aria-busy, e o texto continua visível.
import type { ButtonHTMLAttributes } from 'react';
import './ui.css';

type Props = {
  variante?: 'primario' | 'secundario' | 'fantasma' | 'perigo';
  tamanho?: 'p' | 'm';
  carregando?: boolean;
  /** Nome do ícone Material Symbols à esquerda */
  icone?: string;
  /** Ícone à direita (ex.: arrow_forward) */
  iconeDireita?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export default function Botao({ variante = 'secundario', tamanho = 'm', carregando = false, icone, iconeDireita, className, disabled, children, type = 'button', ...resto }: Props) {
  return (
    <button
      type={type}
      className={`hp-btn hp-btn--${variante} hp-btn--${tamanho}${className ? ` ${className}` : ''}`}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...resto}
    >
      {carregando ? <span className="hp-btn-giro" aria-hidden="true" /> : icone ? <span className="hp-ic" aria-hidden="true">{icone}</span> : null}
      {children}
      {iconeDireita && !carregando ? <span className="hp-ic" aria-hidden="true">{iconeDireita}</span> : null}
    </button>
  );
}
