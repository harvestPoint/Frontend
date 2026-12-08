// apps/web/src/screens/01_DashboardPage.tsx
// Dashboard climático: mesma base (indicadores, clima da região × hectare,
// gráfico, alertas, lotes e atalho para exportação), reorganizado sem vãos,
// com os componentes da base (Botao, SeloStatus, Esqueleto) e animações leves.
import Animado from '@/components/ui/Animado';
import { useState, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProperty } from '@/contexts/PropertyContext';
import {
  fetchDashboard,
  listAlertas,
  listLotes,
  listLeiturasHorario,
  type LeituraHoraria,
  exportLeiturasCsv,
  type DashboardResponse,
  type Alerta,
  type Lote,
} from '@/lib/api';
import ClimaComparativo from '@/components/ClimaComparativo';
import PainelDataScience from '@/components/PainelDataScience';
import Botao from '@/components/ui/Botao';
import SeloStatus, { type TipoSelo } from '@/components/ui/SeloStatus';
import Esqueleto from '@/components/ui/Esqueleto';
import { faixaOu, situacaoTemperatura } from '@/lib/faixa';
import './dashboard.css';

/** Gráfico: 24 h com um ponto por hora; 7d e 30d com um ponto por dia (média, mínima e máxima do dia) */
const PERIODOS = { '24h': { horas: 24, passo: 1 }, '7d': { horas: 168, passo: 24 }, '30d': { horas: 720, passo: 24 } } as const;

/** Ordem da entrada em sequência (data-anima + --i) */
const ordem = (i: number) => ({ '--i': i }) as CSSProperties;

/** Conta de 0 até o valor (700 ms). Com movimento reduzido mostra direto o valor. */
function useContagem(alvo: number | null | undefined) {
  const [valor, setValor] = useState<number | null>(null);
  const anterior = useRef(0);
  useEffect(() => {
    if (alvo == null || Number.isNaN(alvo)) return;
    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const de = anterior.current;
    anterior.current = alvo;
    if (reduz) {
      const id = requestAnimationFrame(() => setValor(alvo));
      return () => cancelAnimationFrame(id);
    }
    const inicio = performance.now();
    let id = 0;
    const passo = (agora: number) => {
      const p = Math.min((agora - inicio) / 700, 1);
      const suave = 1 - (1 - p) ** 3;
      setValor(de + (alvo - de) * suave);
      if (p < 1) id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [alvo]);
  return alvo == null ? null : valor;
}

const SELO_LOTE: Record<string, TipoSelo> = { ATIVO: 'ativo', INATIVO: 'inativo', FINALIZADO: 'finalizado' };

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { selected, propriedades } = useProperty();

  const nomePropriedade = selected?.nome || user?.propriedade || propriedades[0]?.nome || 'Propriedade Principal';
  const municipioPropriedade = selected?.municipio || 'Vale do São Francisco';

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  // Série do gráfico em blocos de horas (24 h: 1 h · 7d: 3 h · 30d: 12 h)
  const [serie, setSerie] = useState<{ periodo: string; passo: number; inicio: string; data: LeituraHoraria[] } | null>(null);
  const [periodoGrafico, setPeriodoGrafico] = useState<'24h' | '7d' | '30d'>('24h');
  // Leitura escolhida no gráfico (null = a mais recente)
  const [selecao, setSelecao] = useState<number | null>(null);
  // Ponto sob o mouse/foco (abre o pop-up)
  const [sobre, setSobre] = useState<number | null>(null);

  // Carrega dados do dashboard e lotes
  useEffect(() => {
    fetchDashboard(selected?.id)
      .then((data) => {
        setDashboard(data);
        if (data.lotes && data.lotes.length > 0) {
          setLotes(data.lotes);
        }
      })
      .catch(() => {})
      .finally(() => setCarregando(false));

    listLotes()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLotes(data);
      })
      .catch(() => {});

    listAlertas({ resolvido: false })
      .then((res) => {
        const list = Array.isArray(res) ? res : (res as { data: Alerta[] }).data ?? [];
        setAlertas(list);
      })
      .catch(() => {});
  }, [selected?.id]);

  // O mesmo gráfico nos três períodos: blocos de 1 h (24 h), 3 h (7d) ou 12 h (30d), prontos do backend.
  useEffect(() => {
    const { horas, passo } = PERIODOS[periodoGrafico];
    listLeiturasHorario(horas, passo)
      .then((r) => setSerie(r.inicio ? { periodo: periodoGrafico, passo, inicio: r.inicio, data: r.data } : null))
      .catch(() => setSerie(null));
  }, [periodoGrafico]);

  // Pontos do gráfico: um por bloco de horas. Bloco sem leitura = vazio (a linha é interrompida ali).
  type Ponto = {
    chave: string; eixo: string; marca: boolean; titulo: string; vazio: boolean;
    temp: number; umid: number; tMin?: number; tMax?: number; uMin?: number; uMax?: number; n?: number;
  };
  const pontos = useMemo<Ponto[]>(() => {
    if (!serie || serie.periodo !== periodoGrafico) return [];
    const { passo } = serie;
    const total = PERIODOS[periodoGrafico].horas / passo;
    const porBloco = new Map(serie.data.map((h) => [h.hora, h]));
    const [dataIni, horaIni] = serie.inicio.split('T');
    const [a, m, dd] = dataIni.split('-').map(Number);
    const h0 = Number(horaIni.slice(0, 2));
    const dia0 = new Date(a, m - 1, dd).getTime();
    const dois = (v: number) => String(v).padStart(2, '0');
    return Array.from({ length: total }, (_, i) => {
      const t = new Date(a, m - 1, dd, h0 + i * passo);
      const hh = dois(t.getHours());
      const chave = `${t.getFullYear()}-${dois(t.getMonth() + 1)}-${dois(t.getDate())}T${hh}:00`;
      const r = porBloco.get(chave);
      const fimH = dois((t.getHours() + passo) % 24);
      const nDia = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - dia0) / 86400000);
      const sem = t.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
      // rótulos: 24 h a cada 4 horas; 7d todos os dias; 30d a cada 5 dias
      const eixo = passo === 1 ? `${hh}h` : total <= 7 ? `${sem} ${t.getDate()}` : `${dois(t.getDate())}/${dois(t.getMonth() + 1)}`;
      const marca = passo === 1 ? i % 4 === 0 || i === total - 1 : total <= 7 || nDia % 5 === 0;
      const dataLonga = t.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
      return {
        chave, vazio: !r, eixo, marca,
        titulo: passo === 24 ? dataLonga : `${dataLonga} · ${hh}h–${fimH}h`,
        temp: r?.temperatura_media ?? 0, umid: r?.umidade_media ?? 0,
        tMin: r?.temperatura_min, tMax: r?.temperatura_max, uMin: r?.umidade_min, uMax: r?.umidade_max, n: r?.leituras ?? 0,
      };
    });
  }, [periodoGrafico, serie]);

  // Resumo do período (máxima, mínima, amplitude, quantidade de leituras)
  const chartData = useMemo(() => {
    const cheios = pontos.filter((p) => !p.vazio);
    if (cheios.length === 0) return null;
    const maxTemp = Math.max(...cheios.map((p) => p.tMax ?? p.temp));
    const minTemp = Math.min(...cheios.map((p) => p.tMin ?? p.temp));
    return { maxTemp, minTemp, amplitude: +(maxTemp - minTemp).toFixed(1), n: cheios.reduce((t, p) => t + (p.n ?? 1), 0) };
  }, [pontos]);

  // Temperatura e umidade no mesmo quadro. Escala com vão mínimo (6 °C / 20 %) para que
  // variações pequenas não pareçam uma montanha-russa. Dias sem leitura ficam no eixo, sem ponto.
  // limite do gráfico = máxima ideal da cultura do sensor mostrado (antes 30 °C fixo para qualquer cultura)
  const limiteTemp = faixaOu(dashboard?.ultima_leitura?.faixa).temperatura_max;
  const grafico = useMemo(() => {
    const cheios = pontos.map((p, i) => ({ p, i })).filter(({ p }) => !p.vazio);
    if (cheios.length === 0) return null;
    const escala = (vals: number[], vaoMin: number) => {
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const vao = Math.max(hi - lo, vaoMin);
      const meio = (hi + lo) / 2;
      return { lo: meio - vao / 2 - vao * 0.12, hi: meio + vao / 2 + vao * 0.12 };
    };
    const temps = cheios.map(({ p }) => p.temp);
    const umids = cheios.map(({ p }) => p.umid);
    const et = escala(temps, 6);
    const eu = escala(umids, 20);
    const total = pontos.length;
    const x = (i: number) => (total === 1 ? 50 : (i / (total - 1)) * 100);
    const y = (v: number, e: { lo: number; hi: number }) => (1 - (v - e.lo) / (e.hi - e.lo)) * 100;
    type P = { i: number; x: number; y: number };
    // trechos contínuos: a curva só liga blocos vizinhos (onde falta leitura ela é interrompida)
    const trechos = (ps: P[]) => ps.reduce<P[][]>((acc, q, k) => {
      if (k === 0 || q.i - ps[k - 1].i > 1) acc.push([q]); else acc[acc.length - 1].push(q);
      return acc;
    }, []);
    // curva suave (Catmull-Rom) passando por todos os pontos do trecho
    const suave = (ps: P[]) => {
      if (ps.length === 1) return '';
      let d = `M${ps[0].x},${ps[0].y}`;
      for (let k = 0; k < ps.length - 1; k++) {
        const p0 = ps[k - 1] ?? ps[k], p1 = ps[k], p2 = ps[k + 1], p3 = ps[k + 2] ?? p2;
        d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
      }
      return d;
    };
    const pt = cheios.map(({ p, i }) => ({ i, x: x(i), y: y(p.temp, et) }));
    const pu = cheios.map(({ p, i }) => ({ i, x: x(i), y: y(p.umid, eu) }));
    const linhaT = trechos(pt).map(suave).join(' ');
    const linhaU = trechos(pu).map(suave).join(' ');
    // ponte pontilhada entre trechos separados por horas sem leitura: a curva não "solta" no meio do gráfico
    const ponte = (ps: P[]) => { const ts = trechos(ps); return ts.slice(1).map((t, k) => { const a = ts[k][ts[k].length - 1], b = t[0]; return `M${a.x},${a.y} L${b.x},${b.y}`; }).join(' '); };
    const ponteT = ponte(pt), ponteU = ponte(pu);
    // leituras isoladas (trecho de 1 bloco) ganham ponto próprio nas duas linhas
    const soltosT = trechos(pt).filter((t) => t.length === 1).map((t) => t[0]);
    const soltosU = trechos(pu).filter((t) => t.length === 1).map((t) => t[0]);
    // área clara sob a temperatura (a mínima e a máxima de cada hora/dia ficam no pop-up)
    const areaT = trechos(pt).filter((t) => t.length > 1).map((t) => `${suave(t)} L${t[t.length - 1].x},100 L${t[0].x},100 Z`).join(' ');
    const marcas = pontos.map((p, i) => ({ i, txt: p.eixo, ok: p.marca })).filter((m) => m.ok);
    // trechos longos sem leitura viram uma faixa clara com o aviso "Sem leituras"
    const lacunas: { de: number; ate: number }[] = [];
    pontos.forEach((p, i) => {
      if (!p.vazio) return;
      const ult = lacunas[lacunas.length - 1];
      if (ult && ult.ate === i - 1) ult.ate = i; else lacunas.push({ de: i, ate: i });
    });
    return {
      et, eu, pt, pu, linhaT, linhaU, ponteT, ponteU, soltosT, soltosU, areaT, marcas, x, total,
      lacunas: lacunas.filter((l) => l.ate - l.de + 1 >= Math.max(2, total / 8)),
      yT: (v: number) => y(v, et), yU: (v: number) => y(v, eu),
      limiteY: limiteTemp > et.lo && limiteTemp < et.hi ? y(limiteTemp, et) : null,
      primeiro: cheios[0].p, ultimo: cheios[cheios.length - 1].p,
      dT: temps[temps.length - 1] - temps[0],
      dU: umids[umids.length - 1] - umids[0],
    };
  }, [pontos, limiteTemp]);

  // Lote finalizado sai do Dashboard (continua acessível em Lotes, filtrando por Finalizado)
  const lotesAtivos = lotes.filter((l) => (l.status || '').toUpperCase() !== 'FINALIZADO');
  const ultimaLeitura = dashboard?.ultima_leitura;
  const tempAtual = ultimaLeitura?.temperatura;
  const umidAtual = ultimaLeitura?.umidade;
  const totalLotes = lotes.length > 0 ? lotesAtivos.length : dashboard?.resumo?.total_lotes ?? 0;
  const areaTotal = lotes.length > 0 ? lotesAtivos.reduce((acc, l) => acc + (l.area_ha || l.area || 0), 0) : dashboard?.resumo?.area_monitorada_ha ?? 0;
  const sensoresAtivos = dashboard?.resumo?.sensores_ativos ?? 0;
  const totalSensores = dashboard?.resumo?.total_sensores ?? 0;

  const tempAnim = useContagem(tempAtual != null ? Number(tempAtual) : null);
  const umidAnim = useContagem(umidAtual != null ? Number(umidAtual) : null);
  const lotesAnim = useContagem(carregando ? null : totalLotes);

  const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

  return (
    <Animado chave={carregando}>
      <div className="hp-dash-topo" data-anima style={ordem(0)}>
        <div>
          <h1 className="hp-dash-titulo">Dashboard Climático</h1>
          <div className="hp-dash-sub">
            {nomePropriedade} · {municipioPropriedade} {ultimaLeitura?.data_hora ? `· última telemetria ${hora(ultimaLeitura.data_hora)}` : ''}
          </div>
        </div>
        <Botao variante="secundario" icone="download" onClick={exportLeiturasCsv}>Exportar Leituras (CSV)</Botao>
      </div>

      {/* Banner de alerta dinâmico */}
      {alertas.length > 0 && (
        <div data-anima style={{ ...ordem(1), background: 'var(--hp-critico-bg)', border: '1px solid var(--hp-critico)', borderRadius: '16px', padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '14px', minWidth: 0, flex: '1 1 320px' }}>
            <span aria-hidden="true" style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '24px', lineHeight: '1', color: 'var(--hp-selo-verm)' }}>warning</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '16px', lineHeight: '22px', fontWeight: '700' }}>
                {alertas.length} alerta(s) de microclima ativo(s)
              </div>
              <div style={{ fontSize: '14px', lineHeight: '20px', color: 'var(--hp-text-4)', marginTop: '4px' }}>
                {alertas[0]?.mensagem || 'Desvios de temperatura ou umidade registrados pelos sensores.'}
              </div>
            </div>
          </div>
          <Botao variante="primario" iconeDireita="arrow_forward" onClick={() => navigate('/alertas')}>Ver alertas</Botao>
        </div>
      )}

      {/* 4 indicadores */}
      <section className="hp-dash-kpis" aria-label="Indicadores do momento">
        <div className="hp-dash-kpi" data-anima style={ordem(2)}>
          <div className="hp-dash-kpi-cab">
            <span className="hp-dash-kpi-ic" aria-hidden="true" style={{ background: 'var(--hp-atencao-bg)', color: 'var(--hp-temp)' }}>thermostat</span>
            <span className="hp-dash-kpi-nome">Temperatura do ar</span>
          </div>
          <div className="hp-dash-kpi-valor">
            {carregando ? <div style={{ width: '60%' }} aria-busy="true"><Esqueleto linhas={1} altura={32} /></div> : <><strong>{tempAnim != null ? tempAnim.toFixed(1) : '--'}</strong><span>°C</span></>}
          </div>
          {tempAtual != null
            ? <span><SeloStatus tipo={situacaoTemperatura(tempAtual, ultimaLeitura?.faixa) === 'dentro' ? 'ativo' : 'atencao'}>{{ acima: 'Acima do ideal', abaixo: 'Abaixo do ideal', dentro: 'Faixa recomendada' }[situacaoTemperatura(tempAtual, ultimaLeitura?.faixa)]}</SeloStatus></span>
            : <span><SeloStatus tipo="pendente">Aguardando leitura do ESP-32</SeloStatus></span>}
          <div className="hp-dash-kpi-pe"><span>Sensor: {ultimaLeitura?.sensor_codigo || 'Sem sensor'}</span></div>
        </div>

        <div className="hp-dash-kpi" data-anima style={ordem(3)}>
          <div className="hp-dash-kpi-cab">
            <span className="hp-dash-kpi-ic" aria-hidden="true" style={{ background: 'var(--hp-info-bg)', color: 'var(--hp-info)' }}>humidity_percentage</span>
            <span className="hp-dash-kpi-nome">Umidade do ar</span>
          </div>
          <div className="hp-dash-kpi-valor">
            {carregando ? <div style={{ width: '60%' }} aria-busy="true"><Esqueleto linhas={1} altura={32} /></div> : <><strong>{umidAnim != null ? umidAnim.toFixed(1) : '--'}</strong><span>%</span></>}
          </div>
          {umidAtual != null
            ? <span><SeloStatus tipo="ativo">Telemetria ativa</SeloStatus></span>
            : <span><SeloStatus tipo="pendente">Aguardando leitura do ESP-32</SeloStatus></span>}
          <div className="hp-dash-kpi-pe"><span>Sensor DHT22 / ESP-32</span></div>
        </div>

        <div className="hp-dash-kpi" data-anima style={ordem(4)}>
          <div className="hp-dash-kpi-cab">
            <span className="hp-dash-kpi-ic" aria-hidden="true" style={{ background: 'var(--hp-accent-soft)', color: 'var(--hp-accent)' }}>grid_view</span>
            <span className="hp-dash-kpi-nome">Lotes monitorados</span>
          </div>
          <div className="hp-dash-kpi-valor">
            {carregando ? <div style={{ width: '40%' }} aria-busy="true"><Esqueleto linhas={1} altura={32} /></div> : <><strong>{lotesAnim != null ? Math.round(lotesAnim) : totalLotes}</strong><span>lote{totalLotes === 1 ? '' : 's'}</span></>}
          </div>
          <span><SeloStatus tipo="info">{areaTotal > 0 ? `${Number(areaTotal).toFixed(1)} ha monitorados` : '0 ha cadastrados'}</SeloStatus></span>
          <div className="hp-dash-kpi-pe"><span>Manga e uva</span><button type="button" className="hp-dash-link" onClick={() => navigate('/lotes')}>Gerenciar lotes ›</button></div>
        </div>

        <div className="hp-dash-kpi" data-anima style={ordem(5)}>
          <div className="hp-dash-kpi-cab">
            <span className="hp-dash-kpi-ic" aria-hidden="true" style={{ background: 'var(--hp-accent-soft)', color: 'var(--hp-accent)' }}>sensors</span>
            <span className="hp-dash-kpi-nome">Rede de sensores ESP-32</span>
          </div>
          <div className="hp-dash-kpi-valor">
            {carregando ? <div style={{ width: '50%' }} aria-busy="true"><Esqueleto linhas={1} altura={32} /></div> : <><strong>{sensoresAtivos} de {totalSensores}</strong><span>on-line</span></>}
          </div>
          {sensoresAtivos > 0
            ? <span><SeloStatus tipo="ativo">Rede em operação</SeloStatus></span>
            : <span><SeloStatus tipo="pendente">Nenhum sensor ativo</SeloStatus></span>}
          <div className="hp-dash-kpi-pe"><span>{sensoresAtivos} enviando leituras</span><button type="button" className="hp-dash-link" onClick={() => navigate('/cadastros/sensores')}>Configurar sensores ›</button></div>
        </div>
      </section>

      {/* Clima da região (Open-Meteo) junto com o clima no hectare (ESP32) */}
      <div data-anima style={ordem(6)}>
        <ClimaComparativo
          latitude={selected?.latitude}
          longitude={selected?.longitude}
          local={`${nomePropriedade} · ${municipioPropriedade}`}
          leitura={ultimaLeitura}
        />
      </div>

      {/* Gráfico (2/3) + coluna lateral (1/3) com a mesma altura */}
      <div className="hp-dash-meio">
        <section className="hp-dash-cartao hp-dash-grafico" data-dash="grafico" data-anima style={ordem(7)} aria-label="Evolução climática">
          <div className="hp-dash-cartao-cab">
            <div>
              <h2 className="hp-dash-cartao-tit"><span className="hp-ic" aria-hidden="true">show_chart</span>Evolução Climática</h2>
            </div>
            <div className="hp-dash-periodo" role="group" aria-label="Período do gráfico" data-dash="periodo">
              {(['24h', '7d', '30d'] as const).map((periodo) => (
                <button key={periodo} type="button" aria-pressed={periodoGrafico === periodo} onClick={() => { setPeriodoGrafico(periodo); setSelecao(null); setSobre(null); }}>
                  {periodo === '24h' ? '24 h' : periodo}
                </button>
              ))}
            </div>
          </div>

          {!grafico ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '40px 20px', color: 'var(--hp-text-2)' }}>
              <span aria-hidden="true" style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '40px', color: 'var(--hp-text-3)', marginBottom: '8px' }}>sensors</span>
              <div style={{ fontWeight: '600', fontSize: '15px', color: 'var(--hp-text)' }}>Aguardando telemetria do ESP-32</div>
              <div style={{ fontSize: '12px', marginTop: '4px', maxWidth: '420px' }}>
                Conecte seus sensores via HTTP <code>POST /api/sensores/leitura</code> para ver a evolução das leituras.
              </div>
            </div>
          ) : (
            (() => {
              const n = grafico.total;
              const ultimoCheio = grafico.pt[grafico.pt.length - 1].i;
              const iSel = selecao != null && selecao < n ? selecao : ultimoCheio;
              const pSel = pontos[iSel];
              const iPop = sobre;
              const pPop = iPop != null ? pontos[iPop] : null;
              const porHora = periodoGrafico === '24h';
              const unid = porHora ? 'nesta hora' : 'neste dia';
              const ultimo = porHora ? 'da última hora' : 'do último dia';
              const denso = n > 30;
              const mover = (d: number) => setSelecao(Math.min(n - 1, Math.max(0, iSel + d)));
              const varia = (d: number, un: string) => (d > 0.05 ? `▲ ${d.toFixed(1)} ${un}` : d < -0.05 ? `▼ ${Math.abs(d).toFixed(1)} ${un}` : 'estável');
              const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
              const puSel = grafico.pu.find((p) => p.i === iSel);
              return (
                <div className="hp-gc" key={periodoGrafico + n}>
                  <div className="hp-gc-agora-linha">
                    <div className="hp-gc-chip" data-dash="chip" style={{ borderColor: 'var(--hp-temp)' }}>
                      <span className="hp-ic" aria-hidden="true" style={{ color: 'var(--hp-temp)' }}>thermostat</span>
                      <span className="hp-gc-chip-txt"><span className="hp-gc-chip-nome">Temperatura · média {ultimo}</span><strong>{grafico.ultimo.temp.toFixed(1)} °C</strong></span>
                      <span className="hp-gc-chip-var">{varia(grafico.dT, '°C')}<small>no período</small></span>
                    </div>
                    <div className="hp-gc-chip" data-dash="chip" style={{ borderColor: 'var(--hp-info)' }}>
                      <span className="hp-ic" aria-hidden="true" style={{ color: 'var(--hp-info)' }}>humidity_percentage</span>
                      <span className="hp-gc-chip-txt"><span className="hp-gc-chip-nome">Umidade · média {ultimo}</span><strong>{grafico.ultimo.umid.toFixed(1)} %</strong></span>
                      <span className="hp-gc-chip-var">{varia(grafico.dU, 'pts')}<small>no período</small></span>
                    </div>
                  </div>

                  <div className="hp-gc-legenda" aria-hidden="true">
                    <span><i style={{ background: 'var(--hp-temp)' }} />Temperatura média (°C, à esquerda)</span>
                    <span><i style={{ borderTop: '2px dashed var(--hp-info)', height: 0 }} />Umidade média (%, à direita)</span>
                    {grafico.limiteY != null ? <span><i style={{ borderTop: '1px dashed var(--hp-selo-ambar)', height: 0 }} />Limite ideal {limiteTemp.toLocaleString('pt-BR')} °C{ultimaLeitura?.cultura ? ` (${ultimaLeitura.cultura})` : ''}</span> : null}
                  </div>

                  <div className="hp-gc-quadro" onMouseLeave={() => setSobre(null)}>
                    <span className="hp-gc-y" style={{ top: 0 }} aria-hidden="true">{grafico.et.hi.toFixed(0)}°</span>
                    <span className="hp-gc-y" style={{ top: '50%' }} aria-hidden="true">{((grafico.et.hi + grafico.et.lo) / 2).toFixed(0)}°</span>
                    <span className="hp-gc-y" style={{ top: '100%' }} aria-hidden="true">{grafico.et.lo.toFixed(0)}°</span>
                    <span className="hp-gc-y2" style={{ top: 0 }} aria-hidden="true">{grafico.eu.hi.toFixed(0)}%</span>
                    <span className="hp-gc-y2" style={{ top: '100%' }} aria-hidden="true">{grafico.eu.lo.toFixed(0)}%</span>
                    <div className="hp-gc-grade" style={{ top: '50%' }} aria-hidden="true" />
                    {grafico.limiteY != null ? <div className="hp-gc-limite" style={{ top: `${grafico.limiteY}%` }} aria-hidden="true" /> : null}
                    {grafico.lacunas.map((l) => {
                      const meia = n > 1 ? 50 / (n - 1) : 0;
                      const de = Math.max(grafico.x(l.de) - meia, 0), ate = Math.min(grafico.x(l.ate) + meia, 100);
                      return <div key={`l${l.de}`} className="hp-gc-lacuna" style={{ left: `${de}%`, width: `${ate - de}%` }} aria-hidden="true">{ate - de > 14 ? <span>Sem leituras</span> : null}</div>;
                    })}
                    <svg className="hp-dash-revela" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                      {grafico.areaT ? <path d={grafico.areaT} fill="var(--hp-temp)" fillOpacity="0.10" stroke="none" /> : null}
                      <path d={grafico.linhaT} fill="none" stroke="var(--hp-temp)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                      <path d={grafico.linhaU} fill="none" stroke="var(--hp-info)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                      {grafico.ponteT ? <path d={grafico.ponteT} fill="none" stroke="var(--hp-temp)" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null}
                      {grafico.ponteU ? <path d={grafico.ponteU} fill="none" stroke="var(--hp-info)" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" /> : null}
                    </svg>
                    <div className="hp-gc-guia" style={{ left: `${grafico.x(iPop ?? iSel)}%` }} aria-hidden="true" />
                    {grafico.pt.filter((p) => !denso || p.i === iSel).map((p) => (
                      <span key={`t${p.i}`} className={`hp-gc-ponto${p.i === iSel ? ' ativo' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, background: 'var(--hp-temp)' }} aria-hidden="true" />
                    ))}
                    {grafico.soltosT.filter((p) => denso && p.i !== iSel).map((p) => <span key={`st${p.i}`} className="hp-gc-ponto" style={{ left: `${p.x}%`, top: `${p.y}%`, background: 'var(--hp-temp)' }} aria-hidden="true" />)}
                    {grafico.soltosU.filter((p) => p.i !== iSel).map((p) => <span key={`su${p.i}`} className="hp-gc-ponto" style={{ left: `${p.x}%`, top: `${p.y}%`, background: 'var(--hp-info)' }} aria-hidden="true" />)}
                    {puSel ? <span className="hp-gc-ponto ativo" style={{ left: `${puSel.x}%`, top: `${puSel.y}%`, background: 'var(--hp-info)' }} aria-hidden="true" /> : null}
                    
                    {/* Pop-up ao passar o mouse ou focar um dia/horário */}
                    {pPop ? (
                      <div className={`hp-gc-pop${grafico.x(iPop!) > 60 ? ' esq' : ''}`} role="tooltip" data-dash="popup" style={{ left: `${grafico.x(iPop!)}%` }}>
                        <strong className="hp-gc-pop-tit">{maiuscula(pPop.titulo)}</strong>
                        {pPop.vazio ? (
                          <span className="hp-gc-pop-vazio">Sem leituras {unid}</span>
                        ) : (
                          <>
                            <span><i style={{ background: 'var(--hp-temp)' }} />Temperatura <b>{pPop.temp.toFixed(1)} °C</b> <em>mín {pPop.tMin?.toFixed(1)} · máx {pPop.tMax?.toFixed(1)}</em></span>
                            <span><i style={{ background: 'var(--hp-info)' }} />Umidade <b>{pPop.umid.toFixed(1)} %</b> <em>mín {pPop.uMin?.toFixed(0)} · máx {pPop.uMax?.toFixed(0)}</em></span>
                            <span className="hp-gc-pop-rodape">{pPop.n} {pPop.n === 1 ? 'leitura' : 'leituras'} {porHora ? 'na hora' : 'no dia'}{pPop.temp > 30 ? ' · média acima do ideal' : ''}</span>
                          </>
                        )}
                      </div>
                    ) : null}

                    {/* Uma faixa por dia/horário: mouse ou foco abre o pop-up; clique fixa a seleção; setas navegam */}
                    <div
                      className="hp-gc-alvos"
                      role="group"
                      aria-label={porHora ? 'Horas do período: use as setas para navegar' : 'Dias do período: use as setas para navegar'}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); setSobre(Math.min(n - 1, iSel + 1)); }
                        if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); setSobre(Math.max(0, iSel - 1)); }
                        if (e.key === 'Home') { e.preventDefault(); setSelecao(0); setSobre(0); }
                        if (e.key === 'End') { e.preventDefault(); setSelecao(n - 1); setSobre(n - 1); }
                        if (e.key === 'Escape') setSobre(null);
                      }}
                    >
                      {pontos.map((p, i) => (
                        <button
                          key={p.chave}
                          type="button"
                          tabIndex={i === iSel ? 0 : -1}
                          aria-pressed={i === iSel}
                          aria-label={p.vazio ? `${p.titulo}: sem leituras` : `${p.titulo}: ${p.temp.toFixed(1)} °C e ${p.umid.toFixed(1)} %`}
                          style={{ left: `${n === 1 ? 0 : grafico.x(i) - 50 / (n - 1)}%`, width: `${n === 1 ? 100 : 100 / (n - 1)}%` }}
                          onClick={() => setSelecao(i)}
                          onMouseEnter={() => setSobre(i)}
                          onFocus={() => setSobre(i)}
                          onBlur={() => setSobre(null)}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="hp-gc-x" aria-hidden="true">
                    {grafico.marcas.map((m) => <span key={m.i} style={{ left: `${grafico.x(m.i)}%` }}>{m.txt}</span>)}
                  </div>

                  <div className="hp-gc-detalhe" aria-live="polite" data-dash="detalhe">
                    <span className="hp-gc-detalhe-quando">
                      <span className="hp-ic" aria-hidden="true">{porHora ? 'schedule' : 'calendar_today'}</span>
                      {maiuscula(pSel.titulo)}
                      {iSel === ultimoCheio ? <span className="hp-gc-detalhe-tag">mais recente</span> : null}
                    </span>
                    <span className="hp-gc-detalhe-vals">
                      {pSel.vazio ? <span>Sem leituras {unid}</span> : (
                        <>
                          <span><i style={{ background: 'var(--hp-temp)' }} />Temperatura média <strong>{pSel.temp.toFixed(1)} °C</strong></span>
                          <span><i style={{ background: 'var(--hp-info)' }} />Umidade média <strong>{pSel.umid.toFixed(1)} %</strong></span>
                          <span>{pSel.n} {pSel.n === 1 ? 'leitura' : 'leituras'}</span>
                        </>
                      )}
                    </span>
                  </div>
                  <p className="hp-gc-comparativo" data-dash="comparativo">
                    <strong>No período:</strong> a temperatura média {grafico.dT > 0.05 ? `subiu ${grafico.dT.toFixed(1)} °C` : grafico.dT < -0.05 ? `caiu ${Math.abs(grafico.dT).toFixed(1)} °C` : 'ficou estável'} ({grafico.primeiro.temp.toFixed(1)} → {grafico.ultimo.temp.toFixed(1)} °C)
                    {' '}e a umidade {grafico.dU > 0.05 ? `subiu ${grafico.dU.toFixed(1)} pontos` : grafico.dU < -0.05 ? `caiu ${Math.abs(grafico.dU).toFixed(1)} pontos` : 'ficou estável'} ({grafico.primeiro.umid.toFixed(0)} → {grafico.ultimo.umid.toFixed(0)} %). Passe o mouse sobre {porHora ? 'uma hora' : 'um dia'} para ver os detalhes.
                  </p>
                  {chartData ? (
                    <div className="hp-dash-resumo hp-gc-resumo" data-dash="resumo" aria-label="Resumo do período">
                      <div><strong>{chartData.maxTemp.toFixed(1)}°</strong><span>máxima</span></div>
                      <div><strong>{chartData.minTemp.toFixed(1)}°</strong><span>mínima</span></div>
                      <div><strong>{chartData.amplitude}°</strong><span>amplitude</span></div>
                      <div><strong>{chartData.n}</strong><span>leituras</span></div>
                    </div>
                  ) : null}
                </div>
              );
            })()
          )}
        </section>

        <div className="hp-dash-lateral" data-dash="lateral">
          {/* Alertas ativos */}
          <section className="hp-dash-cartao" data-anima style={ordem(8)} aria-label="Alertas ativos">
            <div className="hp-dash-cartao-cab" style={{ alignItems: 'center' }}>
              <h2 className="hp-dash-cartao-tit"><span className="hp-ic" aria-hidden="true">warning</span>Alertas ativos ({alertas.length})</h2>
              <button type="button" className="hp-dash-link" onClick={() => navigate('/alertas')}>Ver todos ›</button>
            </div>
            <div className="hp-dash-alertas-corpo">
              {alertas.length === 0 ? (
                <div className="hp-dash-alertas-ok">
                  <span className="hp-ic" aria-hidden="true">verified</span>
                  <strong>Tudo certo</strong>
                  <span>Nenhum alerta pendente no momento.</span>
                </div>
              ) : (
                alertas.slice(0, 3).map((al) => {
                  const isCritico = (al.tipo || '').toLowerCase().includes('critico') || (al.tipo || '').toLowerCase().includes('alta');
                  return (
                    <div key={al.id} className="hp-dash-alerta">
                      <span><SeloStatus tipo={isCritico ? 'critico' : 'atencao'}>{al.tipo}</SeloStatus></span>
                      <div style={{ fontSize: '13px', fontWeight: '600' }}>{al.mensagem}</div>
                      <div style={{ fontSize: '12px', color: 'var(--hp-text-2)' }}>Sensor: {al.sensor_codigo || al.sensor_id} · {al.lote_nome || ''}</div>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Propriedade e atalho para exportação (antes era a faixa do rodapé) */}
          <section className="hp-dash-cartao" data-anima style={{ ...ordem(10), display: 'flex', flexDirection: 'column', gap: '10px' }} aria-label="Propriedade">
            <h2 className="hp-dash-cartao-tit"><span className="hp-ic" aria-hidden="true">location_on</span>{nomePropriedade}</h2>
            <div style={{ fontSize: '13px', color: 'var(--hp-text-2)' }}>{municipioPropriedade} · {sensoresAtivos} sensor(es) ESP-32 ativos</div>
            <dl className="hp-dash-ficha">
              <div><dt>Lotes</dt><dd>{totalLotes}</dd></div>
              <div><dt>Área monitorada</dt><dd>{areaTotal > 0 ? `${Number(areaTotal).toFixed(1)} ha` : '—'}</dd></div>
              <div><dt>Sensores</dt><dd>{sensoresAtivos} de {totalSensores}</dd></div>
              <div><dt>Última telemetria</dt><dd>{ultimaLeitura?.data_hora ? hora(ultimaLeitura.data_hora) : '—'}</dd></div>
            </dl>
            <button type="button" className="hp-dash-link" style={{ marginTop: 'auto', fontSize: '13px' }} onClick={() => navigate('/inteligencia/exportacao')}>
              Janela de exportação &amp; logística ›
            </button>
          </section>
        </div>
      </div>

      {/* Lotes cadastrados */}
      <section aria-label="Lotes monitorados" data-anima style={{ ...ordem(11), display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <h2 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '20px', lineHeight: '28px', fontWeight: '700' }}>Lotes monitorados ({lotesAtivos.length})</h2>
          <button type="button" className="hp-dash-link" style={{ fontSize: '13px' }} onClick={() => navigate('/lotes')}>Ver todos os lotes ›</button>
        </div>

        {lotesAtivos.length === 0 ? (
          <div style={{ background: 'var(--hp-surface)', border: '1px solid var(--hp-border)', borderRadius: '16px', padding: '28px', textAlign: 'center', color: 'var(--hp-text-2)' }}>
            Nenhum lote cadastrado nesta propriedade.{' '}
            <button type="button" className="hp-dash-link" style={{ fontSize: '14px' }} onClick={() => navigate('/lotes')}>Cadastrar primeiro lote ›</button>
          </div>
        ) : (
          <div className="hp-dash-lotes">
            {lotesAtivos.map((lote) => (
              <button key={lote.id} type="button" className="hp-dash-lote" data-dash="lote" onClick={() => navigate(`/lotes/${lote.id}`)}>
                <span style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                  <span style={{ display: 'flex', gap: '12px', minWidth: 0 }}>
                    <span className="hp-dash-kpi-ic" aria-hidden="true" style={{ background: 'var(--hp-accent-soft)', color: 'var(--hp-accent)' }}>eco</span>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '16px', lineHeight: '22px', fontWeight: '600' }}>{lote.codigo || lote.nome} · {lote.cultura || 'Cultura Geral'}</span>
                      <span style={{ display: 'block', fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '2px' }}>{lote.variedade || 'Variedade padrão'} · {lote.area_ha || lote.area || 0} ha</span>
                    </span>
                  </span>
                  <SeloStatus tipo={SELO_LOTE[(lote.status || '').toUpperCase()] ?? 'ativo'} />
                </span>
                <span style={{ display: 'flex', gap: '24px' }}>
                  <span>
                    <span style={{ display: 'block', fontSize: '20px', lineHeight: '26px', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>{lote.ultima_temperatura != null ? `${Number(lote.ultima_temperatura).toFixed(1)}°C` : '--'}</span>
                    <span style={{ fontSize: '12px', color: 'var(--hp-text-2)' }}>temperatura</span>
                  </span>
                  <span>
                    <span style={{ display: 'block', fontSize: '20px', lineHeight: '26px', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>{lote.ultima_umidade != null ? `${Number(lote.ultima_umidade).toFixed(1)}%` : '--'}</span>
                    <span style={{ fontSize: '12px', color: 'var(--hp-text-2)' }}>umidade do ar</span>
                  </span>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: 'var(--hp-text-2)', borderTop: '1px solid var(--hp-border)', paddingTop: '10px' }}>
                  <span>Sensor: {lote.sensor_vinculado || 'Nenhum'}</span>
                  <span style={{ color: 'var(--hp-accent)', fontWeight: '600' }}>Abrir lote ›</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Módulo de Data Science e Recomendações de Colheita e Exportação */}
      <div data-anima style={ordem(12)}>
        <PainelDataScience
          propriedades={propriedades}
          propriedadeSelecionadaId={selected?.id ?? null}
          lotes={lotes}
        />
      </div>
    </Animado>
  );
}
