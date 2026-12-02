// Janela de Exportação — mesmos dados da base (Comex Stat: volume médio por mês, pico, 12 meses, FOB, preço, destinos,
// e o cruzamento com as janelas de colheita dos lotes). Layout:
//   A · Painel: indicadores + gráfico mensal (pico destacado e meses da sua colheita marcados) + destinos + tabela paginada
import { useState } from 'react';
import type { ExportacaoProduto, JanelaExportacao } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/api';
import Selecao from '@/components/Selecao';
import '../leituras/leituras.css';
import './exportacao.css';

export const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const t = (kg?: number) => (kg == null ? '—' : `${(kg / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} t`);
const usd = (v?: number) => (v == null ? '—' : `US$ ${v.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })}`);

type P = { produto: ExportacaoProduto; janelas: JanelaExportacao[] };
const doProduto = (p: ExportacaoProduto, js: JanelaExportacao[]) => js.filter((j) => (j.produto_exportacao || '').toLowerCase() === p.produto.toLowerCase());

function Situacao({ j }: { j: JanelaExportacao }) {
  if (!j.produto_exportacao) return <span className="hp-selo hp-selo--cinza"><span className="hp-ic" aria-hidden="true">help</span>Sem dado de exportação</span>;
  return j.em_alta_demanda
    ? <span className="hp-selo hp-selo--verde"><span className="hp-ic" aria-hidden="true">trending_up</span>Em mês de alta exportação</span>
    : <span className="hp-selo hp-selo--ambar"><span className="hp-ic" aria-hidden="true">trending_flat</span>Fora do pico</span>;
}

export function Indicadores({ produto, janelas }: P) {
  const meus = doProduto(produto, janelas);
  const noPico = meus.filter((j) => j.em_alta_demanda).length;
  const itens = [
    { i: 'local_shipping', tom: 'verde', r: 'Exportado em 12 meses', v: t(produto.total_kg_12m), p: `${usd(produto.total_fob_usd_12m)} em FOB` },
    { i: 'payments', tom: 'azul', r: 'Preço médio FOB', v: produto.preco_medio_usd_kg != null ? `US$ ${produto.preco_medio_usd_kg.toFixed(2)}` : '—', p: 'por kg embarcado' },
    { i: 'calendar_month', tom: 'ambar', r: 'Meses de pico', v: (produto.meses_pico ?? []).map((m) => MESES[m - 1]).join(' · ') || '—', p: 'maior volume médio' },
    { i: 'agriculture', tom: noPico ? 'verde' : 'ambar', r: 'Sua colheita no pico', v: meus.length ? `${noPico} de ${meus.length}` : '—', p: meus.length ? 'janelas de colheita no pico' : `nenhum lote de ${produto.produto.toLowerCase()}` },
  ];
  return (
    <section className="hp-ex-kpis" aria-label="Indicadores de exportação">
      {itens.map((x) => (
        <div key={x.r} className="hp-ex-kpi" data-tom={x.tom}>
          <span className="hp-ex-kpi-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
          <strong>{x.v}</strong><span className="hp-ex-kpi-pe">{x.p}</span>
        </div>
      ))}
    </section>
  );
}

function Destinos({ produto }: { produto: ExportacaoProduto }) {
  const ds = produto.top_destinos ?? [];
  return (
    <section className="hp-ex-card hp-ex-destinos" aria-label="Principais destinos">
      <header className="hp-ex-card-cab"><h2>Principais destinos</h2><small>participação no volume</small></header>
      <ol>
        {ds.map((d, i) => (
          <li key={d.pais}>
            <span className="hp-ex-pos">{i + 1}</span>
            <span className="hp-ex-pais"><b>{d.pais}</b><small>{t(d.kg)}</small></span>
            <span className="hp-ex-pct">{d.participacao}%</span>
            <i><b data-gsap="faixa" style={{ width: `${d.participacao}%` }} /></i>
          </li>
        ))}
      </ol>
      <p className="hp-ex-fonte">NCM {produto.ncm} · {produto.fonte === 'cache' ? 'cópia salva' : 'consulta ao vivo'} de {formatDateTime(produto.atualizado_em)}</p>
    </section>
  );
}

// ---------- A: painel ----------
export function PainelExportacao({ produto, janelas }: P) {
  const media = produto.media_por_mes ?? [];
  const maior = Math.max(1, ...media.map((m) => m.kg_medio));
  const minhasMeses = new Set(doProduto(produto, janelas).flatMap((j) => j.meses_colheita));
  const [foco, setFoco] = useState<number | null>(null);
  const f = media.find((m) => m.mes === foco);
  return (
    <>
      <div className="hp-ex-grade">
        <section className="hp-ex-card hp-ex-grafico" aria-label="Volume médio exportado por mês">
          <header className="hp-ex-card-cab">
            <h2>Volume médio exportado por mês</h2>
            <span className="hp-ex-legenda"><span><i className="pico" />Pico</span><span><i className="outro" />Demais meses</span><span><i className="colheita" />Sua colheita</span></span>
          </header>
          <div className="hp-ex-barras" onMouseLeave={() => setFoco(null)}>
            {[1, .5].map((g) => <span key={g} className="hp-ex-guia" style={{ bottom: `calc(38px + (100% - 38px) * ${g})` }}><em>{t(maior * g)}</em></span>)}
            {media.map((m) => {
              const pico = produto.meses_pico?.includes(m.mes);
              return (
                <button key={m.mes} type="button" className="hp-ex-col" data-pico={pico || undefined} data-foco={foco === m.mes || undefined}
                  onMouseEnter={() => setFoco(m.mes)} onFocus={() => setFoco(m.mes)} aria-label={`${m.nome}: ${t(m.kg_medio)}`}>
                  <span className="hp-ex-trilho"><span className="hp-ex-barra" data-gsap="barra" style={{ height: `${Math.max(1.5, (m.kg_medio / maior) * 100)}%` }} /></span>
                  <span className="hp-ex-mes">{MESES[m.mes - 1]}</span>
                  {minhasMeses.has(m.mes) ? <span className="hp-ex-ponto" title="Mês da sua colheita" /> : <span className="hp-ex-ponto vazio" />}
                </button>
              );
            })}
            {f ? <div className="hp-ex-dica" style={{ left: `${((f.mes - .5) / 12) * 100}%` }}><b>{f.nome}</b>{t(f.kg_medio)}{produto.meses_pico?.includes(f.mes) ? <small>mês de pico</small> : null}{minhasMeses.has(f.mes) ? <small>você colhe neste mês</small> : null}</div> : null}
          </div>
        </section>
        <Destinos produto={produto} />
      </div>
      <TabelaCruzamento janelas={janelas} />
    </>
  );
}

export function TabelaCruzamento({ janelas: todas }: { janelas: JanelaExportacao[] }) {
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(0);
  const total = todas.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const atual = Math.min(pagina, paginas - 1);
  const linhas = todas.slice(atual * porPagina, atual * porPagina + porPagina);
  return (
    <section className="hp-ex-cruz" aria-label="Sua colheita × janela de exportação">
      <header className="hp-ex-sec-cab"><h2>Sua colheita × janela de exportação</h2><p>Recomendações de colheita (pendentes ou aceitas) dos seus lotes, comparadas com os meses de pico</p></header>
      {total === 0 ? <p className="hp-li-vazio hp-ex-vazio">Nenhuma janela de colheita ainda. Gere em Inteligência → Janela de colheita.</p> : (
        <div className="hp-li-caixa">
          <div className="hp-li-rolagem hp-ex-rolagem">
            <table className="hp-li-tabela hp-ex-tabela">
              <caption className="hp-sr">Colheitas comparadas com os meses de pico</caption>
              <thead><tr><th scope="col">Lote</th><th scope="col">Cultura</th><th scope="col">Colheita</th><th scope="col">Meses</th><th scope="col">Situação</th></tr></thead>
              <tbody>
                {linhas.map((j) => (
                  <tr key={j.id}>
                    <td><b>{j.lote_nome}</b></td>
                    <td>{j.cultura}</td>
                    <td className="tab">{formatDate(j.data_inicio)} – {formatDate(j.data_fim)}</td>
                    <td>{j.meses_colheita.map((m) => MESES[m - 1]).join(', ')}</td>
                    <td><Situacao j={j} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="hp-li-paginacao">
            <span>{atual * porPagina + 1}–{Math.min(total, (atual + 1) * porPagina)} de {total} colheitas</span>
            <span className="hp-li-porpag">Por página
              <Selecao variante="filtro" altura={34} ariaLabel="Colheitas por página" value={String(porPagina)}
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
      )}
    </section>
  );
}
