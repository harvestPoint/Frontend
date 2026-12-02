// Em aberto: faixa com as 4 prioridades (contador, clique filtra) e os alertas em cartões
// num grid simétrico — 1, 2 ou 3 por linha conforme a quantidade, nunca uma sobra solta.
// Mais urgentes primeiro (prioridade, depois o mais recente). Até 6 cartões; o resto fica na lista completa.
import type { CSSProperties } from 'react';
import type { Alerta } from '@/lib/api';
import Botao from '@/components/ui/Botao';
import { type EstadoAlertas, type FiltroPrio, PRIORIDADES, ordem, prioridadeDe, quando, resumoAlerta } from './useAlertas';
import { ChipLote, SeloPrioridade } from './Pecas';

const PESO = { critica: 0, alta: 1, media: 2, baixa: 3 } as const;
const MAX_CARTOES = 6;

export default function QuadroAlertas({ e, aoAbrir, aoResolver, aoVerTodos }: {
  e: EstadoAlertas; aoAbrir: (a: Alerta) => void; aoResolver: (a: Alerta[]) => void; aoVerTodos: () => void;
}) {
  const ordenados = [...e.abertos].sort((x, y) =>
    PESO[prioridadeDe(x.tipo)] - PESO[prioridadeDe(y.tipo)] || new Date(y.data_hora).getTime() - new Date(x.data_hora).getTime());
  const cartoes = ordenados.slice(0, MAX_CARTOES);
  const n = cartoes.length;
  const colunas = n <= 2 ? n : n === 4 ? 2 : 3;
  // quantas vezes o mesmo alerta (tipo + lote) está aberto
  const repeticoes = (a: Alerta) => e.abertos.filter((x) => x.tipo === a.tipo && x.lote_id === a.lote_id).length;

  return (
    <section className="hp-al-painel-abertos" aria-label="Alertas em aberto por prioridade" data-alertas="quadro">
      <div className="hp-al-prios" role="group" aria-label="Prioridades" data-anima style={ordem(3)}>
        {PRIORIDADES.map((p) => {
          const total = e.resumo.porPrio[p.id];
          const ativo = e.filtroPrio === p.id.toUpperCase();
          return (
            <button key={p.id} type="button" className="hp-al-prio" data-prio={p.id} data-zero={total === 0 || undefined} aria-pressed={ativo}
              onClick={() => e.setFiltroPrio(ativo ? 'TODAS' : (p.id.toUpperCase() as FiltroPrio))}>
              <span className="hp-ic" aria-hidden="true">{p.icone}</span>
              <span className="hp-al-prio-txt"><strong>{p.rotulo}</strong><small>{p.dica}</small></span>
              <span className="hp-al-prio-n">{total}</span>
            </button>
          );
        })}
      </div>

      <div className="hp-al-cartoes" style={{ '--cols': colunas } as CSSProperties}>
        {cartoes.map((a, i) => {
          const r = resumoAlerta(a);
          const vezes = repeticoes(a);
          const prio = prioridadeDe(a.tipo);
          return (
            <article key={a.id} className="hp-al-cartao" data-prio={prio} data-anima style={ordem(4 + i)}>
              <div className="hp-al-cartao-topo">
                <SeloPrioridade prioridade={prio} />
                {vezes > 1 ? <span className="hp-al-vezes" title="Mesmo alerta aberto mais vezes neste lote">repetiu {vezes}×</span> : null}
                <span className="hp-al-cartao-quando"><span className="hp-ic" aria-hidden="true">schedule</span>{quando(a.data_hora)}</span>
              </div>
              <h3 className="hp-al-cartao-tit">{r.titulo}</h3>
              {r.valor ? <p className="hp-al-cartao-valor">{r.valor}</p> : null}
              {r.desvio ? <p className="hp-al-cartao-desvio">{r.desvio}</p> : null}
              {r.acao ? <p className="hp-al-cartao-fazer"><span className="hp-ic" aria-hidden="true">lightbulb</span>{r.acao}</p> : null}
              <footer className="hp-al-cartao-pe">
                <ChipLote alerta={a} />
                <span className="hp-al-cartao-acoes">
                  <Botao tamanho="p" variante="fantasma" onClick={() => aoAbrir(a)}>Detalhes</Botao>
                  <Botao tamanho="p" icone="task_alt" carregando={e.resolvendo.includes(a.id)} onClick={() => aoResolver([a])}>Resolver</Botao>
                </span>
              </footer>
            </article>
          );
        })}
      </div>
      {ordenados.length > MAX_CARTOES ? (
        <button type="button" className="hp-al-ver-mais" onClick={aoVerTodos}>
          Mostrando os {MAX_CARTOES} mais urgentes · ver todos os {ordenados.length} em aberto
          <span className="hp-ic" aria-hidden="true">arrow_downward</span>
        </button>
      ) : null}
    </section>
  );
}
