// Detalhe de um sensor/lote: gráfico grande de temperatura e umidade (24 h, 7 dias ou 30 dias) com a faixa
// ideal marcada, régua e balão ao passar o mouse, números do período e as leituras desse sensor.
// Abre ao clicar num cartão de sensor ou numa linha da tabela (a leitura clicada fica marcada no gráfico).
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Gaveta from '@/components/ui/Gaveta';
import { listLeiturasHorario, type Leitura, type LeituraHoraria } from '@/lib/api';
import type { Contexto } from './contexto';
import { faixaOu, foraDaFaixa as fora_, type Faixa } from '@/lib/faixa';

const n1 = (v: number) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const PERIODOS = [
  { v: 24, r: '24 horas', passo: 1 },
  { v: 168, r: '7 dias', passo: 4 },
  { v: 720, r: '30 dias', passo: 24 },
] as const;
const rotuloX = (iso: string, horas: number) => {
  const d = new Date(iso.length <= 13 ? `${iso}:00` : iso);
  return horas <= 24 ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};
const quandoCompleto = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** gráfico de uma série (área + linha + mín/máx do bloco), com faixa ideal e régua compartilhada */
function Serie({ pontos, chave, unidade, cor, faixa, foco, setFoco, marca, horas }: {
  pontos: LeituraHoraria[]; chave: 'temperatura' | 'umidade'; unidade: string; cor: string; faixa: [number, number];
  foco: number | null; setFoco: (i: number | null) => void; marca: number | null; horas: number;
}) {
  const med = pontos.map((p) => (chave === 'temperatura' ? p.temperatura_media : p.umidade_media));
  const mins = pontos.map((p) => (chave === 'temperatura' ? p.temperatura_min : p.umidade_min));
  const maxs = pontos.map((p) => (chave === 'temperatura' ? p.temperatura_max : p.umidade_max));
  const lo = Math.min(...mins, faixa[0]) - 2, hi = Math.max(...maxs, faixa[1]) + 2;
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const x = (k: number) => (pontos.length < 2 ? 50 : (k / (pontos.length - 1)) * 100);
  const linha = med.map((v, k) => `${k ? 'L' : 'M'}${x(k)},${y(v)}`).join(' ');
  const banda = `${maxs.map((v, k) => `${k ? 'L' : 'M'}${x(k)},${y(v)}`).join(' ')} ${mins.map((_v, k) => `L${x(mins.length - 1 - k)},${y(mins[mins.length - 1 - k])}`).join(' ')} Z`;
  const grade = [lo + (hi - lo) * 0.2, lo + (hi - lo) * 0.5, lo + (hi - lo) * 0.8];
  const i = foco;
  return (
    <div className="hp-dl-serie">
      <div className="hp-dl-serie-cab"><b style={{ color: cor }}>{chave === 'temperatura' ? 'Temperatura' : 'Umidade do ar'}</b><small>faixa ideal {faixa[0]}–{faixa[1] > 99 ? 100 : faixa[1]} {unidade}</small></div>
      <div className="hp-dl-plot" onMouseLeave={() => setFoco(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setFoco(Math.max(0, Math.min(pontos.length - 1, Math.round(((e.clientX - r.left) / r.width) * (pontos.length - 1))))); }}>
        <span className="hp-dl-y" aria-hidden="true">{grade.map((g) => <em key={g} style={{ top: `${y(g)}%` }}>{Math.round(g)}</em>)}</span>
        <div className="hp-dl-area">
          {grade.map((g) => <span key={g} className="hp-dl-grade" style={{ top: `${y(g)}%` }} />)}
          <span className="hp-dl-faixa" style={{ top: `${y(Math.min(faixa[1], hi))}%`, height: `${y(Math.max(faixa[0], lo)) - y(Math.min(faixa[1], hi))}%` }} />
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={banda} fill={cor} opacity=".14" />
            <path d={linha} fill="none" stroke={cor} strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" pathLength={1} />
          </svg>
          {marca != null && marca >= 0 ? <span className="hp-dl-marca" style={{ left: `${x(marca)}%` }} title="Leitura escolhida" /> : null}
          {i != null ? (
            <>
              <span className="hp-dl-regua" style={{ left: `${x(i)}%` }} />
              <span className="hp-dl-ponto" style={{ left: `${x(i)}%`, top: `${y(med[i])}%`, background: cor }} />
              <span className="hp-dl-dica" style={{ left: `clamp(70px, ${x(i)}%, calc(100% - 70px))` }}>
                <b>{rotuloX(pontos[i].hora, horas)}</b>{n1(med[i])} {unidade}<small>mín {n1(mins[i])} · máx {n1(maxs[i])}</small>
              </span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function DetalheLeitura({ alvo, leituras, ctx, aoFechar }: {
  alvo: { codigo: string; leituraId?: number } | null; leituras: Leitura[]; ctx: (codigo: string) => Contexto; aoFechar: () => void;
}) {
  const [horas, setHoras] = useState<24 | 168 | 720>(24);
  const [dados, setDados] = useState<LeituraHoraria[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [foco, setFoco] = useState<number | null>(null);
  const c = alvo ? ctx(alvo.codigo) : null;
  const doSensor = useMemo(() => (alvo ? leituras.filter((l) => l.sensor_codigo === alvo.codigo) : []), [alvo, leituras]);
  const escolhida = alvo?.leituraId != null ? doSensor.find((l) => l.id === alvo.leituraId) : undefined;

  // ao abrir pela tabela, começa num período que inclua a leitura clicada
  useEffect(() => {
    if (!alvo) return;
    const ref = escolhida ?? doSensor[0];
    const h = ref ? (Date.now() - new Date(ref.data_hora).getTime()) / 3600e3 : 0;
    setHoras(h <= 23 ? 24 : h <= 160 ? 168 : 720);
    setFoco(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo?.codigo, alvo?.leituraId]);

  useEffect(() => {
    if (!alvo || !c?.loteId) { setDados([]); return; }
    let vivo = true;
    setCarregando(true); setErro('');
    const per = PERIODOS.find((p) => p.v === horas)!;
    listLeiturasHorario(horas, per.passo, c.loteId)
      .then((r) => { if (vivo) setDados(r.data ?? []); })
      .catch(() => { if (vivo) setErro('Não foi possível carregar o gráfico deste período.'); })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvo?.codigo, horas, c?.loteId]);

  const atual = doSensor[0];
  // faixa da cultura do lote (vem com as leituras); sem cultura usa a padrão
  const faixa: Faixa = faixaOu(atual?.faixa);
  const foraDaFaixa = (t: number, u: number) => fora_(t, u, faixa);
  const temps = dados.map((d) => d.temperatura_media), umids = dados.map((d) => d.umidade_media);
  const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
  const foraPct = dados.length ? Math.round((dados.filter((d) => foraDaFaixa(d.temperatura_media, d.umidade_media)).length / dados.length) * 100) : 0;
  // posição da leitura escolhida no gráfico (bloco de tempo mais próximo)
  const marca = escolhida && dados.length ? dados.reduce((m, d, k) => (Math.abs(new Date(`${d.hora}:00`).getTime() - new Date(escolhida.data_hora).getTime()) < Math.abs(new Date(`${dados[m].hora}:00`).getTime() - new Date(escolhida.data_hora).getTime()) ? k : m), 0) : null;

  return (
    <Gaveta aberta={!!alvo} titulo={c ? `${c.lote} · ${c.fazenda}` : 'Leituras'} aoFechar={aoFechar} largura={780}>
      {c ? (
        <div className="hp-dl">
          <div className="hp-dl-quem">
            <span className="hp-dl-quem-ic"><span className="hp-ic" aria-hidden="true">potted_plant</span></span>
            <div>
              <b>{c.lote}{c.cultura ? <i>{c.cultura}</i> : null}</b>
              <small><span className="hp-ic" aria-hidden="true">home_work</span>{c.fazenda}{c.municipio ? ` · ${c.municipio}` : ''}</small>
              <small><span className="hp-ic" aria-hidden="true">person</span>{c.produtor ? `Produtor: ${c.produtor}` : 'Produtor não informado'}<span className="hp-dl-cod">Sensor {c.codigo}</span></small>
            </div>
            {c.loteId ? <Link className="hp-dl-link" to={`/lotes/${c.loteId}`}>Abrir o lote<span className="hp-ic" aria-hidden="true">arrow_forward</span></Link> : null}
          </div>

          {escolhida ? (
            <div className="hp-dl-escolhida" data-fora={foraDaFaixa(escolhida.temperatura, escolhida.umidade) || undefined}>
              <span className="hp-ic" aria-hidden="true">push_pin</span>
              <span>Leitura de <b>{quandoCompleto(escolhida.data_hora)}</b>: <b>{n1(escolhida.temperatura)} °C</b> e <b>{n1(escolhida.umidade)} %</b>{foraDaFaixa(escolhida.temperatura, escolhida.umidade) ? ' · fora da faixa ideal' : ' · dentro da faixa ideal'}</span>
            </div>
          ) : null}

          <div className="hp-dl-nums">
            <span><small>Agora</small><strong>{atual ? `${n1(atual.temperatura)} °C` : '—'}</strong><em>{atual ? `${n1(atual.umidade)} % umidade` : 'sem leitura'}</em></span>
            <span><small>Mín · máx</small><strong>{temps.length ? `${n1(Math.min(...dados.map((d) => d.temperatura_min)))}–${n1(Math.max(...dados.map((d) => d.temperatura_max)))} °C` : '—'}</strong><em>no período</em></span>
            <span><small>Média</small><strong>{temps.length ? `${n1(media(temps))} °C` : '—'}</strong><em>{umids.length ? `${n1(media(umids))} % umidade` : ''}</em></span>
            <span data-ruim={foraPct > 30 || undefined}><small>Fora da faixa</small><strong>{dados.length ? `${foraPct}%` : '—'}</strong><em>do tempo no período</em></span>
          </div>

          <div className="hp-dl-periodos" role="tablist" aria-label="Período do gráfico">
            {PERIODOS.map((p) => <button key={p.v} type="button" role="tab" aria-selected={horas === p.v} onClick={() => { setHoras(p.v); setFoco(null); }}>{p.r}</button>)}
          </div>

          <div className="hp-dl-graficos" aria-busy={carregando}>
            {erro ? <p className="hp-dl-vazio">{erro}</p>
              : !c.loteId ? <p className="hp-dl-vazio">Este sensor não está ligado a um lote, então não há histórico para o gráfico.</p>
              : dados.length < 2 && !carregando ? <p className="hp-dl-vazio">Poucas leituras neste período. Tente 7 ou 30 dias.</p>
              : dados.length >= 2 ? (
                <>
                  <Serie pontos={dados} chave="temperatura" unidade="°C" cor="var(--hp-temp, #e8875a)" faixa={[faixa.temperatura_min, faixa.temperatura_max]} foco={foco} setFoco={setFoco} marca={marca} horas={horas} />
                  <Serie pontos={dados} chave="umidade" unidade="%" cor="var(--hp-precip)" faixa={[faixa.umidade_min, faixa.umidade_max]} foco={foco} setFoco={setFoco} marca={marca} horas={horas} />
                  <div className="hp-dl-eixo" aria-hidden="true">{[0, Math.floor((dados.length - 1) / 2), dados.length - 1].map((k) => <em key={k}>{rotuloX(dados[k].hora, horas)}</em>)}</div>
                  <small className="hp-dl-nota">Média por bloco de {PERIODOS.find((p) => p.v === horas)!.passo} h · faixa sombreada = mínimo e máximo do bloco · histórico do lote</small>
                </>
              ) : <p className="hp-dl-vazio">Carregando o gráfico...</p>}
          </div>

          <h3 className="hp-dl-tit">Últimas leituras deste sensor</h3>
          <ul className="hp-dl-lista">
            {doSensor.slice(0, 12).map((l) => (
              <li key={l.id} data-escolhida={l.id === escolhida?.id || undefined} data-fora={foraDaFaixa(l.temperatura, l.umidade) || undefined}>
                <span>{quandoCompleto(l.data_hora)}</span><b>{n1(l.temperatura)} °C</b><b>{n1(l.umidade)} %</b>
                <em>{foraDaFaixa(l.temperatura, l.umidade) ? 'Fora da faixa' : 'Normal'}</em>
              </li>
            ))}
            {doSensor.length === 0 ? <li className="hp-dl-vazio">Nenhuma leitura recente deste sensor.</li> : null}
          </ul>
        </div>
      ) : null}
    </Gaveta>
  );
}
