// Peças pequenas da tela de Alertas: selo de prioridade, chip do lote e texto do alerta.
import { Link } from 'react-router-dom';
import type { Alerta } from '@/lib/api';
import { PRIO, resumoAlerta, type Prioridade } from './useAlertas';

const TOM: Record<Prioridade, string> = { critica: 'verm', alta: 'ambar', media: 'azul', baixa: 'cinza' };

export function SeloPrioridade({ prioridade }: { prioridade: Prioridade }) {
  const p = PRIO[prioridade];
  return (
    <span className={`hp-selo hp-selo--${TOM[prioridade]}`} data-prioridade={prioridade} title={p.dica}>
      <span className="hp-ic" aria-hidden="true">{p.icone}</span>{p.rotulo}
    </span>
  );
}

/** Lote como chip (ícone + nome), sem sublinhado; leva para o detalhe do lote. */
export function ChipLote({ alerta }: { alerta: Alerta }) {
  const nome = alerta.lote_nome || 'Sem lote';
  const corpo = <><span className="hp-ic" aria-hidden="true">grass</span>{nome}</>;
  return alerta.lote_id
    ? <Link className="hp-al-lote" to={`/lotes/${alerta.lote_id}`} title={`Abrir ${nome}`} onClick={(ev) => ev.stopPropagation()}>{corpo}</Link>
    : <span className="hp-al-lote" data-sem-link>{corpo}</span>;
}

/** Título do alerta + leitura × limite + o que fazer (no lugar da frase longa do sensor). */
export function TextoAlerta({ alerta, compacto = false }: { alerta: Alerta; compacto?: boolean }) {
  const r = resumoAlerta(alerta);
  return (
    <span className={`hp-al-texto${alerta.resolvido ? ' resolvido' : ''}`}>
      <strong>{r.titulo}</strong>
      {r.leitura ? <span className="hp-al-leitura">{r.leitura}</span> : null}
      {!compacto && r.acao ? <span className="hp-al-fazer">{r.acao}</span> : null}
    </span>
  );
}

