// Gráfico do lote no estilo do Dashboard: temperatura (curva + área, °C à esquerda) e umidade
// (tracejada, % à direita) no mesmo quadro, linha do limite da cultura, pop-up ao passar o mouse
// (ou focar com o teclado) e eixo de horários bem marcado na base do cartão.
import { useMemo, useState } from 'react';
import type { Cultura, Leitura } from '@/lib/api';

const num = (v: number, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const diaHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

type P = { x: number; y: number };
// curva suave (Catmull-Rom) passando por todos os pontos
const suave = (ps: P[]) => {
  if (ps.length < 2) return '';
  let d = `M${ps[0].x},${ps[0].y}`;
  for (let k = 0; k < ps.length - 1; k++) {
    const p0 = ps[k - 1] ?? ps[k], p1 = ps[k], p2 = ps[k + 1], p3 = ps[k + 2] ?? p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return d;
};
const escala = (vals: number[], vaoMin: number) => {
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const vao = Math.max(hi - lo, vaoMin), meio = (hi + lo) / 2;
  return { lo: meio - vao / 2 - vao * 0.12, hi: meio + vao / 2 + vao * 0.12 };
};

export default function GraficoLote({ leituras, cultura }: { leituras: Leitura[]; cultura?: Cultura }) {
  const pontos = useMemo(() => [...leituras].filter((l) => l.temperatura != null).reverse(), [leituras]);
  const [sobre, setSobre] = useState<number | null>(null);
  const [sel, setSel] = useState<number | null>(null);

  const g = useMemo(() => {
    if (pontos.length < 2) return null;
    const temps = pontos.map((p) => Number(p.temperatura));
    const umids = pontos.map((p) => Number(p.umidade ?? 0));
    const limite = cultura?.temperatura_max;
    const et = escala(limite != null ? [...temps, limite] : temps, 6);
    const eu = escala(umids, 20);
    const n = pontos.length;
    const x = (i: number) => (i / (n - 1)) * 100;
    const yT = (v: number) => (1 - (v - et.lo) / (et.hi - et.lo)) * 100;
    const yU = (v: number) => (1 - (v - eu.lo) / (eu.hi - eu.lo)) * 100;
    const pt = temps.map((v, i) => ({ x: x(i), y: yT(v) }));
    const pu = umids.map((v, i) => ({ x: x(i), y: yU(v) }));
    const linhaT = suave(pt);
    // 5 marcas no eixo, igualmente espaçadas (sempre a primeira e a última)
    const passos = Math.min(5, n);
    const marcas = Array.from({ length: passos }, (_, k) => Math.round((k * (n - 1)) / (passos - 1)));
    const variosDias = new Date(pontos[0].data_hora).toDateString() !== new Date(pontos[n - 1].data_hora).toDateString();
    return {
      et, eu, pt, pu, x, n, marcas, variosDias,
      linhaT, area: `${linhaT} L100,100 L0,100 Z`, linhaU: suave(pu),
      limiteY: limite != null ? yT(limite) : null,
    };
  }, [pontos, cultura?.temperatura_max]);

  if (!g) return <p className="hp-lg-vazio">Ainda não há leituras suficientes para o gráfico (mínimo de 2).</p>;

  const iAtivo = sobre ?? sel ?? g.n - 1;
  const p = pontos[iAtivo];
  const t = Number(p.temperatura), u = Number(p.umidade ?? 0);
  const foraT = cultura ? (t > cultura.temperatura_max ? 'acima' : t < cultura.temperatura_min ? 'abaixo' : null) : null;
  const mover = (d: number) => { const k = Math.min(g.n - 1, Math.max(0, iAtivo + d)); setSel(k); setSobre(k); };

  return (
    <div className="hp-lg" data-ld="grafico">
      <div className="hp-lg-quadro" onMouseLeave={() => setSobre(null)}>
        <span className="hp-lg-y" style={{ top: 0 }}>{num(g.et.hi, 0)}°</span>
        <span className="hp-lg-y" style={{ top: '50%' }}>{num((g.et.hi + g.et.lo) / 2, 0)}°</span>
        <span className="hp-lg-y" style={{ top: '100%' }}>{num(g.et.lo, 0)}°</span>
        <span className="hp-lg-y2" style={{ top: 0 }}>{num(g.eu.hi, 0)}%</span>
        <span className="hp-lg-y2" style={{ top: '100%' }}>{num(g.eu.lo, 0)}%</span>
        <div className="hp-lg-grade" style={{ top: '50%' }} aria-hidden="true" />
        {g.limiteY != null && g.limiteY > 0 && g.limiteY < 100 ? (
          <div className="hp-lg-limite" style={{ top: `${g.limiteY}%` }} aria-hidden="true"><span>limite {cultura?.nome.toLowerCase()} {num(cultura!.temperatura_max)} °C</span></div>
        ) : null}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d={g.area} fill="var(--hp-temp)" fillOpacity="0.10" />
          <path d={g.linhaT} fill="none" stroke="var(--hp-temp)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={g.linhaU} fill="none" stroke="var(--hp-info)" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="hp-lg-guia" style={{ left: `${g.x(iAtivo)}%` }} aria-hidden="true" />
        <span className="hp-lg-ponto" style={{ left: `${g.pt[iAtivo].x}%`, top: `${g.pt[iAtivo].y}%`, background: 'var(--hp-temp)' }} aria-hidden="true" />
        <span className="hp-lg-ponto" style={{ left: `${g.pu[iAtivo].x}%`, top: `${g.pu[iAtivo].y}%`, background: 'var(--hp-info)' }} aria-hidden="true" />

        {sobre != null || sel != null ? (
          <div className={`hp-lg-pop${g.x(iAtivo) > 60 ? ' esq' : ''}`} role="tooltip" data-ld="popup" style={{ left: `${g.x(iAtivo)}%` }}>
            <strong>{diaHora(p.data_hora)}</strong>
            <span><i style={{ background: 'var(--hp-temp)' }} />Temperatura <b>{num(t)} °C</b>{foraT ? <em> {foraT} da faixa</em> : null}</span>
            <span><i style={{ background: 'var(--hp-info)' }} />Umidade <b>{num(u)} %</b></span>
            <small>Sensor {p.sensor_codigo || '—'}{cultura ? ` · faixa ${num(cultura.temperatura_min, 0)}–${num(cultura.temperatura_max, 0)} °C` : ''}</small>
          </div>
        ) : null}

        {/* uma faixa por leitura: mouse ou foco abre o pop-up; clique fixa; setas navegam */}
        <div className="hp-lg-alvos" role="group" aria-label="Leituras do gráfico: use as setas para navegar"
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); }
            if (e.key === 'Escape') { setSobre(null); setSel(null); }
          }}>
          {pontos.map((l, i) => (
            <button key={l.id} type="button" tabIndex={i === iAtivo ? 0 : -1} aria-pressed={i === sel}
              aria-label={`${diaHora(l.data_hora)}: ${num(Number(l.temperatura))} °C e ${num(Number(l.umidade ?? 0))} %`}
              style={{ left: `${g.x(i) - 50 / (g.n - 1)}%`, width: `${100 / (g.n - 1)}%` }}
              onMouseEnter={() => setSobre(i)} onFocus={() => setSobre(i)} onClick={() => setSel(i)} />
          ))}
        </div>
      </div>

      {/* eixo dos horários: régua com marcas, na base do cartão */}
      <div className="hp-lg-x" aria-hidden="true">
        {g.marcas.map((i, k) => (
          <span key={i} style={{ left: `${g.x(i)}%` }} data-pos={k === 0 ? 'ini' : k === g.marcas.length - 1 ? 'fim' : undefined}>
            <i />{g.variosDias ? new Date(pontos[i].data_hora).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : hora(pontos[i].data_hora)}
          </span>
        ))}
      </div>
    </div>
  );
}
