// Mercado & Preços — mesmos dados da base: dólar PTAX (com histórico), preço médio de exportação por produto
// (R$/kg e US$/kg FOB) e as cotações registradas no sistema. Layout:
//   A · Destaque: gráfico do dólar com balão ao passar o mouse + cartões dos produtos + simulador + tabela paginada
import { useState } from 'react';
import type { CotacaoDolar, PrecoExportacao, PrecoMercado } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/api';
import Selecao from '@/components/Selecao';
import '../leituras/leituras.css';
import './mercado.css';

export const brl = (n?: number | null) => (n == null ? '—' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const dia = (iso: string) => { const [, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}`; };

type Props = { dolar: CotacaoDolar | null; exportacao: PrecoExportacao[]; precos: PrecoMercado[] };

/** variação entre o primeiro e o último ponto do histórico do dólar */
function variacao(h: { venda: number }[]) {
  if (h.length < 2) return null;
  const a = h[0].venda, b = h[h.length - 1].venda;
  return ((b - a) / a) * 100;
}
function Var({ v }: { v: number | null }) {
  if (v == null) return null;
  const sobe = v >= 0;
  return <span className="hp-me-var" data-sobe={sobe || undefined}><span className="hp-ic" aria-hidden="true">{sobe ? 'arrow_upward' : 'arrow_downward'}</span>{Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%</span>;
}

/** curva suave (Catmull-Rom → Bézier) passando por todos os pontos */
function curva(p: [number, number][]) {
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let k = 0; k < p.length - 1; k++) {
    const a = p[k - 1] ?? p[k], b = p[k], c = p[k + 1], e = p[k + 2] ?? c;
    d += ` C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`;
  }
  return d;
}

/** gráfico do dólar: curva suave com área, grade com valores, ponto por dia,
 *  máxima/mínima marcadas e balão com a variação do dia ao passar o mouse */
function GraficoDolar({ hist }: { hist: { data: string; venda: number }[] }) {
  const [i, setI] = useState<number | null>(null);
  if (hist.length < 2) return <p className="hp-me-vazio">Sem histórico do dólar para desenhar o gráfico.</p>;
  const vs = hist.map((h) => h.venda);
  const lo = Math.min(...vs), hi = Math.max(...vs), pad = (hi - lo) * 0.25 || 0.05;
  const y0 = lo - pad, y1 = hi + pad;
  const y = (v: number) => 100 - ((v - y0) / (y1 - y0)) * 100;
  const x = (k: number) => (k / (hist.length - 1)) * 100;
  const pts = hist.map((h, k) => [x(k), y(h.venda)] as [number, number]);
  const linha = curva(pts);
  const iMax = vs.indexOf(hi), iMin = vs.indexOf(lo);
  const grade = [0.15, 0.5, 0.85].map((f) => y0 + (y1 - y0) * (1 - f));
  const p = i != null ? hist[i] : null;
  const dif = i != null && i > 0 ? hist[i].venda - hist[i - 1].venda : null;
  const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (
    <div className="hp-me-graf-box">
      <span className="hp-me-y" aria-hidden="true">{grade.map((g) => <em key={g} style={{ top: `${y(g)}%` }}>{fmt(g)}</em>)}</span>
      <div className="hp-me-graf" onMouseLeave={() => setI(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(hist.length - 1, Math.round(((e.clientX - r.left) / r.width) * (hist.length - 1))))); }}>
        {grade.map((g) => <span key={g} className="hp-me-grade" style={{ top: `${y(g)}%` }} />)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="hpMeArea" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--hp-accent)" stopOpacity=".35" /><stop offset=".7" stopColor="var(--hp-accent)" stopOpacity=".06" /><stop offset="1" stopColor="var(--hp-accent)" stopOpacity="0" /></linearGradient></defs>
          <path d={`${linha} L100,100 L0,100 Z`} fill="url(#hpMeArea)" />
          <path d={linha} fill="none" stroke="var(--hp-accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" pathLength={1} />
        </svg>
        {pts.map(([px, py], k) => <span key={k} className="hp-me-pt" data-ativo={i === k || undefined} style={{ left: `${px}%`, top: `${py}%` }} />)}
        <span className="hp-me-rot hp-me-rot--max" style={{ left: `clamp(34px, ${x(iMax)}%, calc(100% - 34px))`, top: `${y(hi)}%` }}>máx {fmt(hi)}</span>
        <span className="hp-me-rot hp-me-rot--min" style={{ left: `clamp(34px, ${x(iMin)}%, calc(100% - 34px))`, top: `${y(lo)}%` }}>mín {fmt(lo)}</span>
        {p && i != null ? (
          <>
            <span className="hp-me-regua" style={{ left: `${x(i)}%` }} />
            <span className="hp-me-dica" style={{ left: `clamp(80px, ${x(i)}%, calc(100% - 80px))` }}>
              <b>{formatDate(p.data)}</b>{brl(p.venda)}
              {dif != null ? <small data-sobe={dif >= 0 || undefined}>{dif >= 0 ? '▲' : '▼'} {fmt(Math.abs(dif))} no dia</small> : null}
            </span>
          </>
        ) : null}
      </div>
      <span className="hp-me-eixo" aria-hidden="true">{hist.map((h, k) => <em key={h.data} data-ativo={i === k || undefined} style={{ left: `${x(k)}%` }}>{dia(h.data)}</em>)}</span>
    </div>
  );
}

function Simulador({ exportacao }: { exportacao: PrecoExportacao[] }) {
  const ok = exportacao.filter((e) => e.preco_brl_kg != null);
  const [prod, setProd] = useState(ok[0]?.produto ?? '');
  const [kg, setKg] = useState('1000');
  const e = ok.find((x) => x.produto === prod);
  const total = e?.preco_brl_kg != null ? Number(kg || 0) * e.preco_brl_kg : null;
  if (!ok.length) return null;
  return (
    <section className="hp-me-card hp-me-sim" aria-label="Simular venda">
      <header className="hp-me-cab"><h2>Simular venda</h2><small>pelo preço médio de exportação</small></header>
      <div className="hp-me-sim-campos">
        <label><span>Produto</span>
          <Selecao variante="filtro" altura={40} ariaLabel="Produto" value={prod} onChange={setProd} opcoes={ok.map((x) => ({ value: x.produto, label: x.produto }))} />
        </label>
        <label><span>Quantidade (kg)</span><input className="hp-me-input" type="number" min={0} value={kg} onChange={(ev) => setKg(ev.target.value)} /></label>
      </div>
      <div className="hp-me-sim-total"><small>Receita estimada</small><strong>{brl(total)}</strong><span>{brl(e?.preco_brl_kg)} /kg · US$ {e?.preco_usd_kg?.toFixed(2) ?? '—'} FOB</span></div>
    </section>
  );
}

export function TabelaCotacoes({ precos: todas }: { precos: PrecoMercado[] }) {
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(0);
  const total = todas.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const atual = Math.min(pagina, paginas - 1);
  const linhas = todas.slice(atual * porPagina, atual * porPagina + porPagina);
  return (
    <section className="hp-me-secao" aria-label="Cotações registradas">
      <header className="hp-me-sec-cab"><h2>Cotações registradas no HarvestPoint</h2><p>Preços locais (ex.: pago na porteira) lançados pelo técnico</p></header>
      {total === 0 ? (
        <div className="hp-me-card hp-me-nada">
          <span className="hp-ic" aria-hidden="true">payments</span>
          <b>Nenhuma cotação registrada no sistema</b>
          <p>Os preços de referência acima vêm das APIs públicas. Cotações locais (ex.: preço pago na porteira) podem ser registradas pelo técnico.</p>
        </div>
      ) : (
        <div className="hp-li-caixa">
          <div className="hp-li-rolagem hp-me-rolagem">
            <table className="hp-li-tabela hp-me-tabela">
              <caption className="hp-sr">Cotações registradas</caption>
              <thead><tr><th scope="col">Cultura</th><th scope="col">Moeda</th><th scope="col" className="num">Preço médio</th><th scope="col" className="num">Data da cotação</th></tr></thead>
              <tbody>
                {linhas.map((p) => (
                  <tr key={p.id}>
                    <td><b>{p.cultura_nome || `Cultura #${p.cultura_id}`}</b></td>
                    <td className="tab">{p.moeda}</td>
                    <td className="num"><b className="hp-me-preco">{p.moeda} {Number(p.preco_medio).toFixed(2)} / kg</b></td>
                    <td className="num tab">{formatDate(p.data_cotacao)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="hp-li-paginacao">
            <span>{atual * porPagina + 1}–{Math.min(total, (atual + 1) * porPagina)} de {total} cotações</span>
            <span className="hp-li-porpag">Por página
              <Selecao variante="filtro" altura={34} ariaLabel="Cotações por página" value={String(porPagina)}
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

// ---------- A: destaque ----------
export function MercadoDestaque({ dolar, exportacao, precos }: Props) {
  const hist = dolar?.historico ?? [];
  return (
    <>
      <div className="hp-me-topo">
        <section className="hp-me-card hp-me-dolar" aria-label="Dólar PTAX">
          <header className="hp-me-cab">
            <span className="hp-me-tit"><span className="hp-me-ic">$</span><span><h2>Dólar PTAX (USD)</h2><small>Banco Central · venda</small></span></span>
            {dolar?.data_hora ? <small>cotação oficial de {formatDateTime(dolar.data_hora)}</small> : null}
          </header>
          {dolar?.erro ? <p className="hp-me-erro">{dolar.erro}</p> : (
            <>
              <div className="hp-me-grande"><strong data-gsap="numero">{brl(dolar?.venda)}</strong><Var v={variacao(hist)} />{hist.length > 1 ? <small>em {hist.length} dias</small> : null}</div>
              {dolar?.compra != null ? <div className="hp-me-compra">compra {brl(dolar.compra)}</div> : null}
              <GraficoDolar hist={hist} />
            </>
          )}
        </section>
        <div className="hp-me-lado">
          {exportacao.map((e) => (
            <section key={e.produto} className="hp-me-card hp-me-prod" aria-label={`${e.produto}: preço de exportação`}>
              <header className="hp-me-cab"><span className="hp-me-tit"><span className="hp-me-ic hp-me-ic--prod"><span className="hp-ic" aria-hidden="true">nutrition</span></span><span><h2>{e.produto}</h2><small>preço médio de exportação</small></span></span></header>
              {e.erro ? <p className="hp-me-erro">{e.erro}</p> : (
                <>
                  <div className="hp-me-grande hp-me-grande--m"><strong>{brl(e.preco_brl_kg)}</strong><small>/kg</small></div>
                  <span className="hp-me-pe">US$ {e.preco_usd_kg != null ? e.preco_usd_kg.toFixed(2) : '—'}/kg FOB · média dos últimos 12 meses</span>
                </>
              )}
            </section>
          ))}
          <Simulador exportacao={exportacao} />
        </div>
      </div>
      <TabelaCotacoes precos={precos} />
    </>
  );
}
