// Leituras IoT — telemetria ao vivo: um cartão por sensor que envia dados (última leitura + mini-gráfico),
// os sensores ainda sem leitura numa faixa compacta, e a tabela separada por dia, paginada.
import { useState, type CSSProperties } from 'react';
import type { Leitura } from '@/lib/api';
import { foraDaFaixa as fora_ } from '@/lib/faixa';
import Selecao from '@/components/Selecao';
import type { Contexto } from './contexto';
import './leituras.css';

// Mesma regra da base para "fora da faixa"
// fora da faixa = fora da faixa da cultura do lote da leitura
const foraDaFaixa = (l: Leitura) => fora_(l.temperatura, l.umidade, l.faixa);
const n1 = (v: number) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const quando = (iso: string) => { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} d`; };
const nomeDia = (iso: string) => { const d = new Date(iso); d.setHours(0, 0, 0, 0); const h = new Date(); h.setHours(0, 0, 0, 0); const k = Math.round((h.getTime() - d.getTime()) / 864e5); return k === 0 ? 'Hoje' : k === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }); };
const corTemp = (t: number) => (t > 32 ? 'verm' : t > 30 ? 'ambar' : 'verde');

/** mini-gráfico (sparkline) das leituras do sensor, da mais antiga à mais nova */
function Mini({ valores, cor }: { valores: number[]; cor: string }) {
  if (valores.length < 2) return <span className="hp-li-mini vazio" />;
  const lo = Math.min(...valores), hi = Math.max(...valores), vao = Math.max(hi - lo, 1);
  const pts = valores.map((v, i) => `${(i / (valores.length - 1)) * 100},${100 - ((v - lo) / vao) * 80 - 10}`).join(' ');
  return (
    <svg className="hp-li-mini" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={cor} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- cartões por sensor, agrupados por fazenda ----------
// O nome principal do cartão é o LOTE (o que o produtor reconhece); fazenda, produtor e cultura logo abaixo;
// o código do sensor fica pequeno. Clicar abre o detalhe com gráfico.
export function PainelSensores({ leituras, codigos, ctx, aoAbrir }: { leituras: Leitura[]; codigos: string[]; ctx: (c: string) => Contexto; aoAbrir: (codigo: string) => void }) {
  const comLeitura = codigos.filter((c) => leituras.some((l) => l.sensor_codigo === c));
  const semLeitura = codigos.filter((c) => !comLeitura.includes(c));
  const grupos = new Map<string, string[]>();
  comLeitura.forEach((c) => { const k = ctx(c).fazenda; grupos.set(k, [...(grupos.get(k) ?? []), c]); });
  return (
    <>
      {[...grupos.entries()].map(([fazenda, cs]) => {
        const c0 = ctx(cs[0]);
        return (
          <section key={fazenda} className="hp-li-grupo" aria-label={`Sensores da ${fazenda}`}>
            <header className="hp-li-grupo-cab">
              <span className="hp-ic" aria-hidden="true">home_work</span>
              <b>{fazenda}</b>
              {c0.produtor ? <small><span className="hp-ic" aria-hidden="true">person</span>{c0.produtor}</small> : null}
              {c0.municipio ? <small><span className="hp-ic" aria-hidden="true">location_on</span>{c0.municipio}</small> : null}
              <em>{cs.length} {cs.length === 1 ? 'sensor' : 'sensores'}</em>
            </header>
            <div className="hp-li-sensores" data-li="sensores" style={{ '--n': Math.min(cs.length, 4) === 4 ? 4 : Math.min(cs.length, 3) } as CSSProperties}>
              {cs.map((c) => {
                const k = ctx(c);
                const ls = leituras.filter((l) => l.sensor_codigo === c);
                const u = ls[0];
                const atrasado = Date.now() - new Date(u.data_hora).getTime() > 2 * 3600e3;
                const fora = foraDaFaixa(u);
                return (
                  <button key={c} type="button" className="hp-li-sensor" onClick={() => aoAbrir(c)} data-fora={fora || undefined} title={`Ver gráfico e detalhes de ${k.lote}`}>
                    <span className="hp-li-sensor-topo">
                      <span className="hp-li-sensor-nome"><b>{k.lote}</b>{k.cultura ? <i>{k.cultura}</i> : null}</span>
                      <span className="hp-li-estado" data-estado={atrasado ? 'atraso' : 'ok'}><span className="hp-li-led" data-estado={atrasado ? 'atraso' : 'ok'} />{atrasado ? quando(u.data_hora) : 'ao vivo'}</span>
                    </span>
                    <span className="hp-li-sensor-vals">
                      <span data-cor={corTemp(u.temperatura)}><span className="hp-ic" aria-hidden="true">thermostat</span>{n1(u.temperatura)} °C</span>
                      <span><span className="hp-ic" aria-hidden="true">humidity_percentage</span>{n1(u.umidade)} %</span>
                    </span>
                    <Mini valores={[...ls].reverse().map((l) => l.temperatura)} cor="var(--hp-temp)" />
                    <span className="hp-li-sensor-pe">
                      <span className="hp-li-cod">{c}</span>
                      <span>{ls.length} leituras{fora ? <b className="hp-li-fora"> · fora da faixa</b> : null}</span>
                      <span className="hp-li-ver">Ver gráfico<span className="hp-ic" aria-hidden="true">arrow_forward</span></span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      {semLeitura.length > 0 ? (
        <div className="hp-li-sem" data-li="sem-leitura">
          <span className="hp-li-sem-tit"><span className="hp-ic" aria-hidden="true">sensors_off</span>{semLeitura.length} {semLeitura.length === 1 ? 'sensor ainda sem leitura' : 'sensores ainda sem leitura'}</span>
          {semLeitura.map((c) => <span key={c} className="hp-li-sem-item"><b>{ctx(c).lote}</b>{ctx(c).fazenda} · {c}</span>)}
        </div>
      ) : null}
    </>
  );
}

// ---------- Tabela separada por dia, paginada ----------
export function TabelaLeituras({ linhas: todas, ctx, aoAbrir }: { linhas: Leitura[]; ctx: (c: string) => Contexto; aoAbrir: (codigo: string, leituraId: number) => void }) {
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(0);
  const total = todas.length;
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const atual = Math.min(pagina, paginas - 1);
  const linhas = todas.slice(atual * porPagina, atual * porPagina + porPagina);
  if (total === 0) return <div className="hp-tabela-simples"><p className="hp-li-vazio">Nenhuma leitura encontrada.</p></div>;
  const dias: { nome: string; itens: Leitura[] }[] = [];
  for (const l of linhas) { const nm = nomeDia(l.data_hora); const d = dias[dias.length - 1]; if (d && d.nome === nm) d.itens.push(l); else dias.push({ nome: nm, itens: [l] }); }
  return (
    <div className="hp-li-caixa" data-li="tabela">
      <div className="hp-li-rolagem">
      <table className="hp-li-tabela">
        <caption className="hp-sr">Leituras recebidas</caption>
        <thead>
          <tr><th scope="col">Lote · sensor</th><th scope="col">Fazenda · produtor</th><th scope="col">Hora</th><th scope="col" className="num">Temperatura</th><th scope="col" className="num">Umidade do ar</th><th scope="col">Situação</th></tr>
        </thead>
        {dias.map((d) => (
          <tbody key={d.nome}>
            <tr className="hp-li-dia"><th colSpan={6} scope="rowgroup">{d.nome}<span>{d.itens.length}</span></th></tr>
            {d.itens.map((l) => {
              const fora = foraDaFaixa(l);
              return (
                <tr key={l.id} data-fora={fora || undefined} className="hp-li-linha" tabIndex={0} title="Ver no gráfico"
                  onClick={() => aoAbrir(l.sensor_codigo || '', l.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoAbrir(l.sensor_codigo || '', l.id); } }}>
                  <td><span className="hp-li-cel"><b>{ctx(l.sensor_codigo || '').lote}</b><small className="mono">{l.sensor_codigo || `Sensor #${l.sensor_id}`}</small></span></td>
                  <td><span className="hp-li-cel"><b>{ctx(l.sensor_codigo || '').fazenda}</b><small>{ctx(l.sensor_codigo || '').produtor || '—'}</small></span></td>
                  <td className="tab">{hora(l.data_hora)}</td>
                  <td className="num"><span className="hp-li-val" data-cor={corTemp(l.temperatura)}>{n1(l.temperatura)} °C</span></td>
                  <td className="num"><span className="hp-li-val" data-cor={l.umidade < 40 ? 'ambar' : 'azul'}>{n1(l.umidade)} %</span></td>
                  <td><span className="hp-li-sit">{fora ? <span className="hp-li-selo fora"><span className="hp-ic" aria-hidden="true">warning</span>Fora da faixa</span> : <span className="hp-li-selo ok"><span className="hp-ic" aria-hidden="true">check_circle</span>Normal</span>}<span className="hp-ic hp-li-abrir" aria-hidden="true">show_chart</span></span></td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
      </div>
      <div className="hp-li-paginacao">
        <span>{atual * porPagina + 1}–{Math.min(total, (atual + 1) * porPagina)} de {total} leituras</span>
        <span className="hp-li-porpag">Por página
          <Selecao variante="filtro" altura={34} ariaLabel="Leituras por página" value={String(porPagina)}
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
