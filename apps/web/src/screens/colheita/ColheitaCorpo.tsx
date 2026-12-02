// Janela de Colheita — mesmos dados da base (lote, cultura, status, janela, confiança, ciclo, aceitar/rejeitar).
//   Resumo no topo + duas propostas:
//   A · Linha do tempo (Gantt): uma linha por lote, do plantio à colheita, janela destacada e marca de "hoje"
//   + tabela das recomendações paginada (mesmo padrão da tela de Leituras)
import { useState, type CSSProperties } from 'react';
import Selecao from '@/components/Selecao';
import type { Recomendacao } from '@/lib/api';
import Botao from '@/components/ui/Botao';
import '../leituras/leituras.css';
import './colheita.css';

const DIA = 864e5;
const data = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);
const br = (iso?: string) => { if (!iso) return '—'; const [y, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const curto = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
const nomeLote = (r: Recomendacao) => (r.lote_nome ? (/^lote\b/i.test(r.lote_nome) ? r.lote_nome : `Lote ${r.lote_nome}`) : `Lote ${r.lote_id}`);
const STATUS: Record<string, { rotulo: string; icone: string; tom: string }> = {
  PENDENTE: { rotulo: 'Pendente', icone: 'schedule', tom: 'ambar' },
  ACEITA: { rotulo: 'Aceita', icone: 'task_alt', tom: 'verde' },
  REJEITADA: { rotulo: 'Rejeitada', icone: 'block', tom: 'cinza' },
};
function Selo({ status }: { status: string }) {
  const s = STATUS[(status || '').toUpperCase()] ?? STATUS.PENDENTE;
  return <span className={`hp-selo hp-selo--${s.tom}`}><span className="hp-ic" aria-hidden="true">{s.icone}</span>{s.rotulo}</span>;
}
const faltam = (r: Recomendacao) => Math.ceil((data(r.data_inicio).getTime() - Date.now()) / DIA);

type Props = { recs: Recomendacao[]; ocupado: number | null; aoAceitar: (id: number) => void; aoRejeitar: (id: number) => void };

function Acoes({ r, ocupado, aoAceitar, aoRejeitar }: { r: Recomendacao } & Omit<Props, 'recs'>) {
  // decidida: mantém a coluna (alinhamento igual às outras linhas) com o registro da decisão
  if ((r.status || '').toUpperCase() !== 'PENDENTE') return <span className="hp-co-acoes hp-co-decidido">Decisão registrada</span>;
  return (
    <span className="hp-co-acoes">
      <Botao tamanho="p" variante="fantasma" disabled={ocupado === r.id} onClick={() => aoRejeitar(r.id)}>Rejeitar</Botao>
      <Botao tamanho="p" variante="primario" icone="task_alt" carregando={ocupado === r.id} onClick={() => aoAceitar(r.id)}>Aceitar janela</Botao>
    </span>
  );
}

export function ResumoColheita({ recs }: { recs: Recomendacao[] }) {
  const pend = recs.filter((r) => (r.status || '').toUpperCase() === 'PENDENTE').length;
  const aceitas = recs.filter((r) => (r.status || '').toUpperCase() === 'ACEITA').length;
  const ativas = recs.filter((r) => (r.status || '').toUpperCase() !== 'REJEITADA');
  const prox = [...ativas].sort((a, b) => a.data_inicio.localeCompare(b.data_inicio))[0];
  const conf = ativas.length ? Math.round(ativas.reduce((t, r) => t + Number(r.grau_confianca || 0), 0) / ativas.length) : null;
  const itens = [
    { i: 'pending_actions', tom: pend ? 'ambar' : 'verde', r: 'Aguardando decisão', v: String(pend), p: pend ? 'aceite ou rejeite abaixo' : 'nada pendente' },
    { i: 'task_alt', tom: 'verde', r: 'Janelas aceitas', v: String(aceitas), p: 'entram no planejamento' },
    { i: 'event_available', tom: 'azul', r: 'Próxima colheita', v: prox ? curto(data(prox.data_inicio)) : '—', p: prox ? `${nomeLote(prox)} · em ${Math.max(0, faltam(prox))} dias` : 'sem recomendação' },
    { i: 'verified', tom: 'azul', r: 'Confiança média', v: conf != null ? `${conf}%` : '—', p: 'pelo motor heurístico' },
  ];
  return (
    <section className="hp-co-resumo" aria-label="Resumo das janelas de colheita" data-co="resumo">
      {itens.map((x) => (
        <div key={x.r} className="hp-co-card" data-tom={x.tom}>
          <span className="hp-co-card-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
          <strong>{x.v}</strong><span className="hp-co-card-pe">{x.p}</span>
        </div>
      ))}
    </section>
  );
}

// ---------- A: linha do tempo ----------
export function LinhaDoTempo({ recs, ocupado, aoAceitar, aoRejeitar }: Props) {
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  const linhas = recs.map((r) => {
    const fim = data(r.data_fim), ini = data(r.data_inicio);
    const plantio = r.dias_decorridos != null ? new Date(hoje.getTime() - r.dias_decorridos * DIA) : new Date(ini.getTime() - (r.ciclo_medio_dias ?? 120) * DIA);
    return { r, plantio, ini, fim };
  }).sort((a, b) => a.ini.getTime() - b.ini.getTime());
  const t0 = new Date(Math.min(...linhas.map((l) => l.plantio.getTime()), hoje.getTime())); t0.setDate(1);
  const t1 = new Date(Math.max(...linhas.map((l) => l.fim.getTime()), hoje.getTime())); t1.setMonth(t1.getMonth() + 2, 0); // um mês de folga à direita para o rótulo da janela
  const span = t1.getTime() - t0.getTime();
  const pos = (d: Date) => ((d.getTime() - t0.getTime()) / span) * 100;
  const meses: Date[] = []; for (const m = new Date(t0); m <= t1; m.setMonth(m.getMonth() + 1)) meses.push(new Date(m));
  return (
    <>
      <section className="hp-co-gantt" aria-label="Linha do tempo das colheitas" data-co="gantt">
        <div className="hp-co-gantt-cab"><span />
          <div className="hp-co-meses">{meses.map((m) => <span key={m.toISOString()} style={{ left: `${pos(m)}%` }}>{m.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}{m.getMonth() === 0 ? ` ${m.getFullYear()}` : ''}</span>)}</div>
        </div>
        {linhas.map(({ r, plantio, ini, fim }) => (
          <div key={r.id} className="hp-co-linha" data-status={(r.status || '').toUpperCase()}>
            <span className="hp-co-rot"><b>{nomeLote(r)}</b><small>{r.cultura || 'Cultura'}</small></span>
            <div className="hp-co-trilho">
              {meses.map((m) => <i key={m.toISOString()} className="hp-co-grade" style={{ left: `${pos(m)}%` }} />)}
              <span className="hp-co-ciclo" style={{ left: `${pos(plantio)}%`, width: `${pos(ini) - pos(plantio)}%` } as CSSProperties} title={`Plantio ${curto(plantio)} até o início da janela`} />
              <span className="hp-co-janela" style={{ left: `${pos(ini)}%`, width: `${Math.max(pos(fim) - pos(ini), 1.2)}%` }} title={`Janela ${br(r.data_inicio)} – ${br(r.data_fim)}`}><span>{curto(ini)}–{curto(fim)}</span></span>
            </div>
          </div>
        ))}
        <div className="hp-co-hoje" style={{ left: `calc(var(--pad) + var(--rot) + (100% - 2 * var(--pad) - var(--rot)) * ${pos(hoje) / 100})` }} aria-hidden="true"><span>hoje</span></div>
        <div className="hp-co-legenda">
          <span><i className="ciclo" />Ciclo (plantio até a janela)</span><span><i className="janela" />Janela recomendada</span><span><i className="hoje" />Hoje</span>
        </div>
      </section>

      <TabelaRecomendacoes linhas={linhas.map((l) => l.r)} ocupado={ocupado} aoAceitar={aoAceitar} aoRejeitar={aoRejeitar} />
    </>
  );
}

// ---------- Tabela das recomendações, paginada (mesmo padrão da tabela de Leituras) ----------
function TabelaRecomendacoes({ linhas: todas, ocupado, aoAceitar, aoRejeitar }: { linhas: Recomendacao[] } & Omit<Props, 'recs'>) {
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(0);
  const total = todas.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const atual = Math.min(pagina, paginas - 1);
  const linhas = todas.slice(atual * porPagina, atual * porPagina + porPagina);
  if (total === 0) return null;
  return (
    <div className="hp-li-caixa" data-co="tabela">
      <div className="hp-li-rolagem">
        <table className="hp-li-tabela hp-co-tabela">
          <caption className="hp-sr">Recomendações de colheita</caption>
          <thead>
            <tr><th scope="col">Lote</th><th scope="col">Cultura</th><th scope="col">Janela</th><th scope="col">Faltam</th><th scope="col">Ciclo</th><th scope="col" className="num">Confiança</th><th scope="col">Situação</th><th scope="col" className="num">Ações</th></tr>
          </thead>
          <tbody>
            {linhas.map((r) => {
              const f = faltam(r);
              return (
                <tr key={r.id} data-status={(r.status || '').toUpperCase()}>
                  <td><b>{nomeLote(r)}</b></td>
                  <td>{r.cultura || '—'}</td>
                  <td className="tab">{br(r.data_inicio)} – {br(r.data_fim)}</td>
                  <td>{f > 0 ? `${f} ${f === 1 ? 'dia' : 'dias'}` : 'na janela'}</td>
                  <td className="tab">dia {r.dias_decorridos ?? '—'} de {r.ciclo_medio_dias ?? '—'}</td>
                  <td className="num"><b>{Number(r.grau_confianca).toLocaleString('pt-BR')}%</b></td>
                  <td><Selo status={r.status} /></td>
                  <td className="num"><Acoes r={r} ocupado={ocupado} aoAceitar={aoAceitar} aoRejeitar={aoRejeitar} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="hp-li-paginacao">
        <span>{atual * porPagina + 1}–{Math.min(total, (atual + 1) * porPagina)} de {total} recomendações</span>
        <span className="hp-li-porpag">Por página
          <Selecao variante="filtro" altura={34} ariaLabel="Recomendações por página" value={String(porPagina)}
            onChange={(v) => { setPorPagina(Number(v)); setPagina(0); }}
            opcoes={[10, 25, 50].map((n) => ({ value: String(n), label: String(n) }))} />
        </span>
        <span className="hp-li-pag-bts">
          <button type="button" onClick={() => setPagina(atual - 1)} disabled={atual === 0} aria-label="Página anterior"><span className="hp-ic" aria-hidden="true">chevron_left</span></button>
          <b>{atual + 1} / {paginas}</b>
          <button type="button" onClick={() => setPagina(atual + 1)} disabled={atual >= paginas - 1} aria-label="Próxima página"><span className="hp-ic" aria-hidden="true">chevron_right</span></button>
        </span>
      </div>
    </div>
  );
}
