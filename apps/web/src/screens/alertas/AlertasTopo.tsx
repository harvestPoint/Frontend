// Topo da tela de Alertas: título, resumo clicável, busca, filtro de prioridade e as abas Em aberto × Resolvidos.
import type { CSSProperties } from 'react';
import type { Alerta } from '@/lib/api';
import Selecao from '@/components/Selecao';
import { type Aba, type EstadoAlertas, type FiltroPrio, nomeTipo, ordem, prioridadeDe, quando } from './useAlertas';
import { SeloPrioridade } from './Pecas';

export default function AlertasTopo({ e, aoAbrir }: { e: EstadoAlertas; aoAbrir: (a: Alerta) => void }) {
  const { resumo, filtroPrio, aba } = e;
  const maxDia = Math.max(1, ...resumo.porDia);
  const ativo = (chave: string) =>
    (chave === 'abertos' && aba === 'ABERTO' && filtroPrio === 'TODAS') ||
    (chave === 'criticos' && aba === 'ABERTO' && filtroPrio === 'CRITICA') ||
    (chave === 'resolvidos' && aba === 'RESOLVIDO' && filtroPrio === 'TODAS');
  const aplica = (novaAba: Aba, prio: FiltroPrio) => { e.setAba(novaAba); e.setFiltroPrio(prio); };
  const u = resumo.ultimo;
  const outras = resumo.porPrio.alta + resumo.porPrio.media + resumo.porPrio.baixa;

  return (
    <>
      <div className="hp-al-cab" data-anima style={ordem(0)}>
        <h1 className="hp-al-titulo">Alertas do Campo</h1>
        <div className="hp-al-sub">
          Notificações climáticas e desvios de microclima · {resumo.abertos} pendente{resumo.abertos === 1 ? '' : 's'}
        </div>
      </div>

      <section className="hp-al-resumo" data-alertas="resumo" aria-label="Resumo dos alertas" data-anima style={ordem(1)}>
        <button type="button" className="hp-al-card" data-chave="abertos" data-tom="ambar" aria-pressed={ativo('abertos')} onClick={() => aplica('ABERTO', 'TODAS')}>
          <span className="hp-al-card-cab"><span className="hp-ic" aria-hidden="true">notifications_active</span>Em aberto</span>
          <strong>{resumo.abertos}</strong>
          <span className="hp-al-tendencia" aria-label={`Alertas nos últimos 7 dias: ${resumo.porDia.join(', ')}`}>
            {resumo.porDia.map((n, i) => <i key={i} style={{ height: `${Math.max(8, (n / maxDia) * 100)}%`, '--n': i } as CSSProperties} data-zero={n === 0 || undefined} />)}
          </span>
          <span className="hp-al-card-pe">novos nos últimos 7 dias</span>
        </button>
        <button type="button" className="hp-al-card" data-chave="criticos" data-tom="verm" aria-pressed={ativo('criticos')} onClick={() => aplica('ABERTO', 'CRITICA')}>
          <span className="hp-al-card-cab"><span className="hp-ic" aria-hidden="true">error</span>Críticos</span>
          <strong>{resumo.criticos}</strong>
          <span className="hp-al-card-pe">{outras > 0 ? `+ ${outras} de outras prioridades` : resumo.criticos > 0 ? 'precisam de ação agora' : 'nenhum crítico pendente'}</span>
        </button>
        <button type="button" className="hp-al-card" data-chave="resolvidos" data-tom="verde" aria-pressed={ativo('resolvidos')} onClick={() => aplica('RESOLVIDO', 'TODAS')}>
          <span className="hp-al-card-cab"><span className="hp-ic" aria-hidden="true">task_alt</span>Resolvidos</span>
          <strong>{resumo.resolvidos}</strong>
          <span className="hp-al-card-pe">{e.alertas.length > 0 ? `${Math.round((resumo.resolvidos / e.alertas.length) * 100)}% do total · ver histórico` : '—'}</span>
        </button>
        <button type="button" className="hp-al-card" data-chave="ultimo" data-tom="azul" disabled={!u} onClick={() => u && aoAbrir(u)}>
          <span className="hp-al-card-cab"><span className="hp-ic" aria-hidden="true">schedule</span>Último alerta</span>
          <strong>{u ? quando(u.data_hora) : '—'}</strong>
          <span className="hp-al-card-pe">{u ? <><SeloPrioridade prioridade={prioridadeDe(u.tipo)} /> {nomeTipo(u.tipo)}</> : 'nenhum alerta'}</span>
        </button>
      </section>

      <div className="hp-al-barra" data-anima style={ordem(2)}>
        <div className="hp-al-abas" role="tablist" aria-label="Filtrar por status">
          {([['ABERTO', 'Em aberto', resumo.abertos], ['RESOLVIDO', 'Resolvidos', resumo.resolvidos]] as const).map(([id, rotulo, n]) => (
            <button key={id} type="button" role="tab" aria-selected={aba === id} data-aba={id} onClick={() => e.setAba(id)}>
              {rotulo}<span>{n}</span>
            </button>
          ))}
        </div>
        <label className="hp-al-busca">
          <span className="hp-ic" aria-hidden="true">search</span>
          <input type="text" value={e.busca} onChange={(ev) => e.setBusca(ev.target.value)} placeholder="Buscar por alerta, lote ou sensor..." aria-label="Buscar alertas" />
          {e.busca ? (
            <button type="button" className="hp-al-busca-limpa" onClick={() => e.setBusca('')} aria-label="Limpar busca">
              <span className="hp-ic" aria-hidden="true">close</span>
            </button>
          ) : null}
        </label>
        <Selecao
          variante="filtro"
          ariaLabel="Filtrar por prioridade"
          value={filtroPrio}
          onChange={(v) => e.setFiltroPrio(v as FiltroPrio)}
          opcoes={[
            { value: 'TODAS', label: 'Todas as prioridades' },
            { value: 'CRITICA', label: 'Crítica' },
            { value: 'ALTA', label: 'Alta' },
            { value: 'MEDIA', label: 'Média' },
            { value: 'BAIXA', label: 'Baixa' },
          ]}
        />
      </div>
    </>
  );
}
