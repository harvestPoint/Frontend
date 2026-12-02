// Selo de status: ícone + texto, nunca só cor. Cores com contraste ≥ 4.5:1
// (tokens --hp-selo-* em tokens.css).
import type { ReactNode } from 'react';
import './ui.css';

export type TipoSelo = 'ativo' | 'inativo' | 'finalizado' | 'critico' | 'atencao' | 'info' | 'pendente' | 'resolvido';

const SELOS: Record<TipoSelo, { rotulo: string; icone: string; tom: 'verde' | 'ambar' | 'verm' | 'azul' | 'cinza' }> = {
  ativo: { rotulo: 'Ativo', icone: 'check_circle', tom: 'verde' },
  inativo: { rotulo: 'Inativo', icone: 'pause_circle', tom: 'ambar' },
  finalizado: { rotulo: 'Finalizado', icone: 'flag', tom: 'cinza' },
  critico: { rotulo: 'Crítico', icone: 'error', tom: 'verm' },
  atencao: { rotulo: 'Atenção', icone: 'warning', tom: 'ambar' },
  info: { rotulo: 'Informação', icone: 'info', tom: 'azul' },
  pendente: { rotulo: 'Pendente', icone: 'schedule', tom: 'cinza' },
  resolvido: { rotulo: 'Resolvido', icone: 'task_alt', tom: 'verde' },
};

export default function SeloStatus({ tipo, children }: { tipo: TipoSelo; children?: ReactNode }) {
  const s = SELOS[tipo];
  return (
    <span className={`hp-selo hp-selo--${s.tom}`} data-tipo={tipo}>
      <span className="hp-ic" aria-hidden="true">{s.icone}</span>
      {children ?? s.rotulo}
    </span>
  );
}
