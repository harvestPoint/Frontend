// Logística de Exportação — mesmos dados da base (Comex Stat: total em 12 meses, modal de transporte e
// porto/aeroporto de saída, com participação %). Layout:
//   A · Fluxo: indicadores + barra segmentada dos modais + diagrama de fluxo (Sankey) do produto até cada saída
import { useState, type CSSProperties } from 'react';
import type { FatiaLogistica, LogisticaProduto } from '@/lib/api';
import { formatDateTime } from '@/lib/api';
import { useProperty } from '@/contexts/PropertyContext';
import { dentroDoBrasil } from '@/components/mapaCamadas';
import '../leituras/leituras.css';
import './logistica.css';

const t = (kg?: number) => (kg == null ? '—' : `${(kg / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} t`);
const CORES = ['var(--hp-accent)', 'var(--hp-selo-azul)', 'var(--hp-selo-ambar)', 'var(--hp-selo-verm)', 'var(--hp-text-3)'];
/** ícone pelo nome do modal / local de saída */
export function iconeDe(nome: string) {
  const n = nome.toLowerCase();
  if (/a[eé]re|aeroporto|avi/.test(n)) return 'flight';
  if (/mar[ií]tim|porto|navio/.test(n)) return 'directions_boat';
  if (/rodovi|caminh|estrada/.test(n)) return 'local_shipping';
  if (/ferrovi|trem/.test(n)) return 'train';
  return 'place';
}
const ACENTO: Record<string, string> = { MARITIMA: 'Marítima', AEREA: 'Aérea', RODOVIARIA: 'Rodoviária', FERROVIARIA: 'Ferroviária', 'VIA NAO DECLARADA': 'Via não declarada', 'EM MAOS': 'Em mãos', FLUVIAL: 'Fluvial', LACUSTRE: 'Lacustre', POSTAL: 'Postal' };
const SIGLAS = new Set(['ALF', 'IRF', 'IALF', 'DRF', 'EADI', 'SP', 'RJ', 'BA', 'CE', 'PE', 'RN']);
const MINUS = new Set(['de', 'do', 'da', 'dos', 'das', 'e']);
/** "0317900 - ALF - FORTALEZA" → "Fortaleza · ALF";  "MARITIMA" → "Marítima" */
export function nomeBonito(nome: string) {
  if (ACENTO[nome.trim().toUpperCase()]) return ACENTO[nome.trim().toUpperCase()];
  const partes = nome.replace(/^\s*\d+\s*-\s*/, '').split(/\s*-\s*/);
  const tit = (x: string) => x.toLowerCase().split(/\s+/).map((w, k) => (SIGLAS.has(w.toUpperCase()) ? w.toUpperCase() : k && MINUS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ').replace(/\/(\w)/g, (_, c: string) => `/${c.toUpperCase()}`);
  const sigla = partes.length > 1 && SIGLAS.has(partes[0].toUpperCase()) ? partes.shift()!.toUpperCase() : '';
  return `${partes.map(tit).join(' - ')}${sigla ? ` · ${sigla}` : ''}`;
}
const pct = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;

export function Fonte({ p }: { p: LogisticaProduto }) {
  return <p className="hp-lgx-fonte">NCM {p.ncm} · período {p.periodo?.from} a {p.periodo?.to} · {p.fonte === 'cache' ? 'cópia salva' : 'consulta ao vivo'} de {formatDateTime(p.atualizado_em)}</p>;
}

export function Indicadores({ p }: { p: LogisticaProduto }) {
  const m = p.modais?.[0], s = p.saidas?.[0];
  const itens = [
    { i: 'inventory_2', tom: 'verde', r: 'Exportado em 12 meses', v: t(p.total_kg), pe: p.periodo ? `${p.periodo.from} a ${p.periodo.to}` : 'Comex Stat' },
    { i: m ? iconeDe(m.nome) : 'route', tom: 'azul', r: 'Modal principal', v: m ? nomeBonito(m.nome) : '—', pe: m ? `${pct(m.participacao)} do volume` : '' },
    { i: s ? iconeDe(s.nome) : 'place', tom: 'ambar', r: 'Principal saída', v: s ? nomeBonito(s.nome) : '—', pe: s ? `${pct(s.participacao)} · ${t(s.kg)}` : '' },
    { i: 'hub', tom: 'verde', r: 'Locais de saída', v: String(p.saidas?.length ?? 0), pe: `${p.modais?.length ?? 0} modais usados` },
  ];
  return (
    <section className="hp-lgx-kpis" aria-label="Indicadores de logística">
      {itens.map((x) => (
        <div key={x.r} className="hp-lgx-kpi" data-tom={x.tom}>
          <span className="hp-lgx-kpi-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
          <strong title={x.v}>{x.v}</strong><span className="hp-lgx-kpi-pe">{x.pe}</span>
        </div>
      ))}
    </section>
  );
}

/** rosca dos modais: anel com cada modal + o principal no centro, e a legenda em linhas */
export function Modais({ itens }: { itens: FatiaLogistica[] }) {
  const vis = itens.filter((m) => m.participacao > 0);
  const top = vis[0];
  let acum = 0;
  return (
    <div className="hp-lgx-modais">
      <div className="hp-lgx-rosca">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="40" className="hp-lgx-rosca-fundo" />
          {vis.map((m, k) => {
            const ini = acum; acum += m.participacao;
            const vao = vis.length > 1 ? 1.2 : 0; // pequeno espaço entre os pedaços
            return <circle key={m.nome} cx="50" cy="50" r="40" pathLength={100} data-gsap="anel" className="hp-lgx-rosca-arco"
              style={{ stroke: CORES[k % CORES.length], strokeDasharray: `${Math.max(0.4, m.participacao - vao)} 100`, strokeDashoffset: -ini }}><title>{`${nomeBonito(m.nome)}: ${pct(m.participacao)}`}</title></circle>;
          })}
        </svg>
        {top ? <span className="hp-lgx-rosca-centro"><span className="hp-ic" aria-hidden="true">{iconeDe(top.nome)}</span><strong>{pct(top.participacao)}</strong><small>{nomeBonito(top.nome)}</small></span> : null}
      </div>
      <ul>{itens.map((m, k) => (
        <li key={m.nome} data-zero={m.participacao === 0 || undefined}>
          <span className="hp-lgx-mod-ic" style={{ color: CORES[k % CORES.length] }}><span className="hp-ic" aria-hidden="true">{iconeDe(m.nome)}</span></span>
          <span className="hp-lgx-mod-txt"><b>{nomeBonito(m.nome)}</b><small>{t(m.kg)}</small></span>
          <strong>{pct(m.participacao)}</strong>
        </li>
      ))}</ul>
    </div>
  );
}

/** Sankey simples: um nó (produto) à esquerda e as saídas à direita; a espessura de cada fita = participação */
export function Fluxo({ p }: { p: LogisticaProduto }) {
  const todas = (p.saidas ?? []).filter((s) => s.participacao > 0);
  if (!todas.length) return <p className="hp-lgx-vazio">Sem dados de saída para este produto.</p>;
  // as 5 maiores saídas + "Outras saídas" somadas, para os rótulos não se sobreporem
  const ss: FatiaLogistica[] = todas.slice(0, 5);
  const resto = todas.slice(5);
  if (resto.length) ss.push({ nome: `${resto.length === 1 ? "Outra saída" : `Outras ${resto.length} saídas`}`, kg: resto.reduce((a, x) => a + x.kg, 0), fob_usd: resto.reduce((a, x) => a + x.fob_usd, 0), participacao: Math.round(resto.reduce((a, x) => a + x.participacao, 0) * 10) / 10 });
  const H = 340, gap = 8, MIN = 30, somaP = ss.reduce((a, s) => a + s.participacao, 0);
  const livre = H - gap * (ss.length - 1) - MIN * ss.length;
  const P = 12, VH = H + P * 2; // folga em cima e embaixo dentro do desenho
  let yE = 0, yD = P;
  const altE = H * 0.62, topoE = P + (H - altE) / 2; yE = topoE;
  const fitas = ss.map((s, k) => {
    const hD = MIN + (s.participacao / somaP) * livre; // altura no destino: mínimo legível + parte proporcional
    const hE = Math.max(1.5, (s.participacao / somaP) * altE); // na origem: só proporcional
    const f = { s, k, e0: yE, e1: yE + hE, d0: yD, d1: yD + hD };
    yE += hE; yD += hD + gap;
    return f;
  });
  const xE = 18, xD = 62; // % da largura
  return (
    <div className="hp-lgx-fluxo" style={{ '--h': `${VH}px` } as CSSProperties}>
      <svg viewBox={`0 0 100 ${VH}`} preserveAspectRatio="none" aria-hidden="true">
        <rect x="0" y={fitas[0].e0} width={xE} height={fitas[fitas.length - 1].e1 - fitas[0].e0} rx="1.2" className="hp-lgx-no" />
        {fitas.map((f) => {
          const c = (xE + xD) / 2;
          const meio = (f.d0 + f.d1) / 2, esp = Math.max(1.5, f.e1 - f.e0) / 2, d0 = meio - esp, d1 = meio + esp;
          const d = `M${xE},${f.e0} C${c},${f.e0} ${c},${d0} ${xD},${d0} L${xD},${d1} C${c},${d1} ${c},${f.e1} ${xE},${f.e1} Z`;
          return <path key={f.s.nome} d={d} className="hp-lgx-fita" data-gsap="fita" style={{ fill: CORES[f.k % CORES.length] }}><title>{`${nomeBonito(f.s.nome)}: ${pct(f.s.participacao)}`}</title></path>;
        })}
        {fitas.map((f) => { const meio = (f.d0 + f.d1) / 2, esp = Math.max(1.5, f.e1 - f.e0) / 2; return <rect key={f.s.nome} x={xD} y={meio - esp} width="1.4" height={esp * 2} style={{ fill: CORES[f.k % CORES.length] }} />; })}
      </svg>
      <span className="hp-lgx-no-rot" style={{ top: `${((fitas[0].e0 + fitas[fitas.length - 1].e1) / 2 / VH) * 100}%` }}><b>{p.produto}</b><small>{t(p.total_kg)}</small></span>
      {fitas.map((f) => (
        <span key={f.s.nome} className="hp-lgx-saida-rot" style={{ top: `${(((f.d0 + f.d1) / 2) / VH) * 100}%` }}>
          <span className="hp-ic" aria-hidden="true">{iconeDe(f.s.nome)}</span><b title={nomeBonito(f.s.nome)}>{nomeBonito(f.s.nome)}</b><em>{pct(f.s.participacao)}</em><small>{t(f.s.kg)}</small>
        </span>
      ))}
    </div>
  );
}

// ---------- A: fluxo ----------
export function LogisticaFluxo({ p }: { p: LogisticaProduto }) {
  return (
    <>
      <Indicadores p={p} />
      <div className="hp-lgx-grade">
        <section className="hp-lgx-card" aria-label="Por onde sai">
          <header className="hp-lgx-cab"><h2>Por onde a {p.produto.toLowerCase()} sai do Brasil</h2><small>espessura = participação no volume</small></header>
          <Fluxo p={p} />
        </section>
        <section className="hp-lgx-card" aria-label="Como sai">
          <header className="hp-lgx-cab"><h2>Modal de transporte</h2><small>participação no volume</small></header>
          <Modais itens={p.modais ?? []} />
          <Fonte p={p} />
        </section>
      </div>
      <div className="hp-lgx-grade hp-lgx-grade--mapa">
        <MapaSaidas p={p} />
        <Distancias p={p} />
      </div>
      <div className="hp-lgx-grade hp-lgx-grade--fim">
        <ValorPorSaida p={p} />
        <Checklist p={p} />
      </div>
    </>
  );
}

// ================= Extras: mapa, valor por saída, distância, comparativo e checklist =================

/** coordenadas aproximadas (lat, lon) dos locais de saída mais comuns, procuradas pelo nome */
const LOCAIS: { chave: RegExp; nome: string; lat: number; lon: number }[] = [
  { chave: /fortaleza|pec[eé]m/i, nome: 'Fortaleza / Pecém (CE)', lat: -3.6, lon: -38.7 },
  { chave: /natal/i, nome: 'Natal (RN)', lat: -5.8, lon: -35.2 },
  { chave: /salvador/i, nome: 'Salvador (BA)', lat: -12.97, lon: -38.5 },
  { chave: /recife|suape/i, nome: 'Recife / Suape (PE)', lat: -8.2, lon: -34.95 },
  { chave: /guarulhos/i, nome: 'Guarulhos (SP)', lat: -23.43, lon: -46.47 },
  { chave: /viracopos|campinas/i, nome: 'Viracopos (SP)', lat: -23.0, lon: -47.13 },
  { chave: /santos/i, nome: 'Santos (SP)', lat: -23.96, lon: -46.33 },
  { chave: /foz do igua/i, nome: 'Foz do Iguaçu (PR)', lat: -25.52, lon: -54.58 },
  { chave: /dion[ií]sio/i, nome: 'Dionísio Cerqueira (SC)', lat: -26.25, lon: -53.64 },
  { chave: /corumb/i, nome: 'Corumbá (MS)', lat: -19.0, lon: -57.65 },
  { chave: /uruguaiana/i, nome: 'Uruguaiana (RS)', lat: -29.75, lon: -57.08 },
  { chave: /paranagu/i, nome: 'Paranaguá (PR)', lat: -25.52, lon: -48.51 },
  { chave: /rio de janeiro|gale[aã]o/i, nome: 'Rio de Janeiro (RJ)', lat: -22.8, lon: -43.25 },
  { chave: /petrolina/i, nome: 'Petrolina (PE)', lat: -9.36, lon: -40.56 },
  { chave: /vit[oó]ria/i, nome: 'Vitória (ES)', lat: -20.3, lon: -40.3 },
  { chave: /itaja[ií]/i, nome: 'Itajaí (SC)', lat: -26.9, lon: -48.65 },
];
/** ponto de partida das distâncias: a fazenda selecionada no topo (antes era sempre Petrolina) */
type Ref = { lat: number; lon: number; nome: string };
const REF_VALE: Ref = { lat: -9.39, lon: -40.5, nome: 'Vale do São Francisco' };
function useFazendaRef(): Ref {
  const { selected } = useProperty();
  const lat = Number(selected?.latitude), lon = Number(selected?.longitude);
  return selected && dentroDoBrasil(lat, lon) ? { lat, lon, nome: selected.nome } : REF_VALE;
}
const localDe = (nome: string) => LOCAIS.find((l) => l.chave.test(nome));
/** distância em linha reta (km) */
function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)));
}
const kmTxt = (n: number) => `${n.toLocaleString('pt-BR')} km`;
const usdC = (v: number) => `US$ ${v.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 })}`;

// contorno simplificado do Brasil (lon, lat) — só para referência visual
const BRASIL: [number, number][] = [[-51.6, 4.2], [-50, 1.8], [-48.5, -1.2], [-44.3, -2.5], [-41.8, -2.9], [-38.5, -3.7], [-35.2, -5.4], [-34.8, -7.1], [-35.1, -9], [-37, -11], [-38.5, -13], [-39, -17.7], [-40.3, -20.3], [-41, -22], [-43.2, -23], [-45.4, -23.8], [-48.5, -25.9], [-48.6, -28.5], [-50.3, -30.5], [-53.4, -33.7], [-55, -31.5], [-57.6, -30.2], [-55.7, -28], [-53.8, -25.6], [-54.6, -24], [-55.6, -22.6], [-57.9, -22.1], [-58.2, -19.8], [-57.5, -17.5], [-60.2, -16.3], [-60.3, -13.5], [-62, -12.7], [-65.3, -10.9], [-68, -10.7], [-70.5, -11], [-73.6, -9.4], [-72.9, -7.3], [-73.9, -4.3], [-70, -4.2], [-69.5, -1], [-70, 0.7], [-67.5, 2], [-64.3, 4], [-60, 5.2], [-56.5, 1.9], [-54, 2.2]];
const LON0 = -75, LON1 = -33, LAT0 = 6, LAT1 = -35;
const px = (lon: number) => ((lon - LON0) / (LON1 - LON0)) * 100;
const py = (lat: number) => ((LAT0 - lat) / (LAT0 - LAT1)) * 100;

type SaidaGeo = FatiaLogistica & { local: { nome: string; lat: number; lon: number }; dist: number };
function saidasGeo(p: LogisticaProduto, faz: Ref): SaidaGeo[] {
  return (p.saidas ?? []).filter((s) => s.participacao > 0).flatMap((s) => { const l = localDe(s.nome); return l ? [{ ...s, local: l, dist: km(faz, l) }] : []; });
}

/** 1 · mapa do Brasil com as saídas (bolha = volume) e a rota da fazenda até cada uma */
export function MapaSaidas({ p }: { p: LogisticaProduto }) {
  const faz = useFazendaRef();
  const geo = saidasGeo(p, faz);
  const maior = Math.max(1, ...geo.map((g) => g.participacao));
  const [foco, setFoco] = useState<string | null>(null);
  const f = geo.find((g) => g.nome === foco);
  const fx = px(faz.lon), fy = py(faz.lat);
  return (
    <section className="hp-lgx-card hp-lgx-mapa-card" aria-label="Mapa das saídas">
      <header className="hp-lgx-cab"><h2>Mapa das saídas</h2><small>bolha = volume · linha = rota da fazenda</small></header>
      <div className="hp-lgx-mapa">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <polygon points={BRASIL.map(([lo, la]) => `${px(lo)},${py(la)}`).join(' ')} className="hp-lgx-pais" />
          {geo.map((g) => {
            const x = px(g.local.lon), y = py(g.local.lat), cx = (fx + x) / 2, cy = Math.min(fy, y) - 6;
            return <path key={g.nome} d={`M${fx},${fy} Q${cx},${cy} ${x},${y}`} className="hp-lgx-rota" data-ativo={foco === g.nome || undefined} pathLength={1} />;
          })}
        </svg>
        <span className="hp-lgx-faz" style={{ left: `${fx}%`, top: `${fy}%` }} title={`Sua fazenda (${faz.nome})`}><span className="hp-ic" aria-hidden="true">agriculture</span></span>
        {geo.map((g, k) => {
          const tam = 12 + (g.participacao / maior) * 30;
          return (
            <button key={g.nome} type="button" className="hp-lgx-bolha" data-gsap="ponto" data-ativo={foco === g.nome || undefined}
              style={{ left: `${px(g.local.lon)}%`, top: `${py(g.local.lat)}%`, width: tam, height: tam, background: CORES[k % CORES.length] }}
              onMouseEnter={() => setFoco(g.nome)} onMouseLeave={() => setFoco(null)} onFocus={() => setFoco(g.nome)} onBlur={() => setFoco(null)}
              aria-label={`${nomeBonito(g.nome)}: ${pct(g.participacao)}, ${kmTxt(g.dist)} da fazenda`} />
          );
        })}
        {f ? (
          <span className="hp-lgx-mapa-dica" style={{ left: `clamp(90px, ${px(f.local.lon)}%, calc(100% - 90px))`, top: `${py(f.local.lat)}%` }}>
            <b>{nomeBonito(f.nome)}</b>{pct(f.participacao)} · {t(f.kg)}<small>{kmTxt(f.dist)} da fazenda</small>
          </span>
        ) : null}
      </div>
      <p className="hp-lgx-nota">Mapa esquemático · posições aproximadas{(p.saidas ?? []).length > geo.length ? ` · ${(p.saidas ?? []).length - geo.length} saída(s) sem localização conhecida` : ''}</p>
    </section>
  );
}

/** 2 · valor (FOB) por saída: US$ total e US$/kg, destacando a mais valorizada */
export function ValorPorSaida({ p }: { p: LogisticaProduto }) {
  const ss = (p.saidas ?? []).filter((s) => s.kg > 0 && s.fob_usd > 0).map((s) => ({ ...s, porKg: s.fob_usd / s.kg })).sort((a, b) => b.fob_usd - a.fob_usd).slice(0, 6);
  if (!ss.length) return null;
  const melhor = ss.reduce((a, b) => (b.porKg > a.porKg ? b : a));
  const maiorKg = Math.max(...ss.map((s) => s.porKg));
  return (
    <section className="hp-lgx-card" aria-label="Valor por saída">
      <header className="hp-lgx-cab"><h2>Valor por saída</h2><small>FOB em dólar · últimos 12 meses</small></header>
      <div className="hp-lgx-destaque"><span className="hp-ic" aria-hidden="true">workspace_premium</span><span>Mais valorizada: <b>{nomeBonito(melhor.nome)}</b> · US$ {melhor.porKg.toFixed(2)}/kg</span></div>
      <ul className="hp-lgx-valor">
        {ss.map((s) => (
          <li key={s.nome} data-melhor={s === melhor || undefined}>
            <span className="hp-lgx-valor-nome"><span className="hp-ic" aria-hidden="true">{iconeDe(s.nome)}</span><b title={nomeBonito(s.nome)}>{nomeBonito(s.nome)}</b></span>
            <span className="hp-lgx-valor-barra"><i><b data-gsap="faixa" style={{ width: `${(s.porKg / maiorKg) * 100}%` }} /></i></span>
            <strong>US$ {s.porKg.toFixed(2)}<small>/kg</small></strong>
            <small className="hp-lgx-valor-tot">{usdC(s.fob_usd)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 3 · distância da fazenda até as saídas: mais perto × mais usada */
export function Distancias({ p }: { p: LogisticaProduto }) {
  const faz = useFazendaRef();
  const geo = saidasGeo(p, faz);
  if (!geo.length) return null;
  const perto = geo.reduce((a, b) => (b.dist < a.dist ? b : a));
  const usada = geo.reduce((a, b) => (b.participacao > a.participacao ? b : a));
  const lista = [...geo].sort((a, b) => a.dist - b.dist);
  const longe = Math.max(...lista.map((g) => g.dist));
  return (
    <section className="hp-lgx-card" aria-label="Distância da fazenda">
      <header className="hp-lgx-cab"><h2>Distância da sua fazenda</h2><small>linha reta a partir de {faz.nome}</small></header>
      <div className="hp-lgx-dist-top">
        <div><small>Mais perto</small><b>{nomeBonito(perto.nome)}</b><strong>{kmTxt(perto.dist)}</strong></div>
        <div><small>Mais usada</small><b>{nomeBonito(usada.nome)}</b><strong>{kmTxt(usada.dist)}</strong></div>
      </div>
      {perto.nome !== usada.nome ? <p className="hp-lgx-dica-txt"><span className="hp-ic" aria-hidden="true">lightbulb</span>A saída mais usada fica {kmTxt(usada.dist - perto.dist)} mais longe que a mais próxima. Vale comparar frete e prazo.</p> : <p className="hp-lgx-dica-txt"><span className="hp-ic" aria-hidden="true">check_circle</span>A saída mais usada também é a mais próxima da sua fazenda.</p>}
      <ul className="hp-lgx-dist">
        {lista.map((g) => <li key={g.nome}><span title={nomeBonito(g.nome)}>{nomeBonito(g.nome)}</span><i><b data-gsap="faixa" style={{ width: `${(g.dist / longe) * 100}%` }} /></i><em>{kmTxt(g.dist)}</em></li>)}
      </ul>
    </section>
  );
}

/** 4 · comparativo lado a lado */
export function Comparar({ produtos }: { produtos: LogisticaProduto[] }) {
  return (
    <div className="hp-lgx-comparar">
      {produtos.map((p) => (
        <section key={p.produto} className="hp-lgx-card" aria-label={`Logística da ${p.produto}`}>
          <header className="hp-lgx-cab"><h2>{p.produto}</h2><small>{t(p.total_kg)} em 12 meses</small></header>
          {p.erro ? <p className="hp-lgx-erro">{p.erro}</p> : (
            <>
              <Fluxo p={p} />
              <Modais itens={p.modais ?? []} />
              <Fonte p={p} />
            </>
          )}
        </section>
      ))}
    </div>
  );
}

/** 5 · checklist do embarque de fruta fresca, com dicas por modal */
const ETAPAS = [
  { i: 'grading', r: 'Classificação e embalagem', d: 'Calibre, padrão de qualidade e caixas paletizadas conforme o comprador.' },
  { i: 'ac_unit', r: 'Resfriamento', d: 'Câmara fria logo após a colheita para baixar a temperatura da polpa.' },
  { i: 'verified', r: 'Certificado fitossanitário', d: 'Inspeção e emissão do certificado exigido pelo país de destino.' },
  { i: 'description', r: 'Documentos de exportação', d: 'Nota fiscal, registro de exportação e documentos do despachante.' },
  { i: 'inventory_2', r: 'Carga e lacre', d: 'Contêiner ou palete conferido, lacrado e com temperatura registrada.' },
];
const DICAS: Record<string, string[]> = {
  'Marítima': ['Contêiner refrigerado (reefer) com temperatura programada.', 'Prazo maior: planeje a colheita para o ponto certo de chegada.', 'Menor custo por kg em grandes volumes.'],
  'Aérea': ['Indicado para fruta mais sensível ou de maior valor.', 'Prazo curto, mas custo por kg bem maior.', 'Volume por embarque limitado.'],
  'Rodoviária': ['Usado para países vizinhos e para levar a carga até o porto.', 'Caminhão refrigerado com controle de temperatura.', 'Atenção ao tempo de fila na fronteira.'],
};
export function Checklist({ p }: { p: LogisticaProduto }) {
  const modais = (p.modais ?? []).map((m) => nomeBonito(m.nome)).filter((n) => DICAS[n]);
  const [aba, setAba] = useState(modais[0] ?? 'Marítima');
  const [feito, setFeito] = useState<Set<number>>(new Set());
  const alterna = (k: number) => setFeito((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  return (
    <section className="hp-lgx-card hp-lgx-check" aria-label="Checklist do embarque">
      <header className="hp-lgx-cab"><h2>Checklist do embarque</h2><small>{feito.size} de {ETAPAS.length} etapas marcadas</small></header>
      <div className="hp-lgx-check-grade">
        <ol>
          {ETAPAS.map((e, k) => (
            <li key={e.r}>
              <button type="button" aria-pressed={feito.has(k)} onClick={() => alterna(k)}>
                <span className="hp-lgx-check-ic"><span className="hp-ic" aria-hidden="true">{feito.has(k) ? 'check' : e.i}</span></span>
                <span><b>{e.r}</b><small>{e.d}</small></span>
              </button>
            </li>
          ))}
        </ol>
        <div className="hp-lgx-dicas">
          <div className="hp-lgx-dicas-abas" role="tablist" aria-label="Dicas por modal">
            {Object.keys(DICAS).map((m) => <button key={m} type="button" role="tab" aria-selected={aba === m} onClick={() => setAba(m)}><span className="hp-ic" aria-hidden="true">{iconeDe(m)}</span>{m}</button>)}
          </div>
          <ul>{DICAS[aba].map((d) => <li key={d}><span className="hp-ic" aria-hidden="true">tips_and_updates</span>{d}</li>)}</ul>
        </div>
      </div>
      <p className="hp-lgx-nota">Guia geral de referência. Confirme as exigências do país de destino com o seu despachante.</p>
    </section>
  );
}
