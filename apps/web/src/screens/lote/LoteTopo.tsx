// Detalhe do lote — partes novas das duas propostas (mesmos dados da base, organizados melhor).
//   A · Painel do talhão: faixa de 5 indicadores + gráfico ao lado do ciclo (anel) e alertas recentes
import type { CSSProperties, ReactNode } from 'react';
import type { Alerta, Cultura, Lote, Recomendacao } from '@/lib/api';
import './lote.css';

const num = (v: number, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: c });
const dataBr = (v?: string | null) => { if (!v) return '—'; const [y, m, d] = v.slice(0, 10).split('-'); return y && m && d ? `${d}/${m}/${y}` : v; };
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
type Estado = 'dentro' | 'acima' | 'abaixo' | null;
const faixa = (v?: number | null, min?: number, max?: number): Estado => (v == null || min == null || max == null ? null : v > max ? 'acima' : v < min ? 'abaixo' : 'dentro');
const TXT_ESTADO = { dentro: 'dentro da faixa', acima: 'acima da faixa', abaixo: 'abaixo da faixa' } as const;

export type DadosLote = { lote: Lote; cultura?: Cultura; rec?: Recomendacao | null; diasPlantio: number | null; ciclo?: number | null; progresso: number | null; alertasAbertos: Alerta[] };

/** Anel de progresso do ciclo (SVG; anima ao entrar) */
export function AnelCiclo({ pct, tamanho = 112, children }: { pct: number | null; tamanho?: number; children?: ReactNode }) {
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div className="hp-ld-anel" style={{ width: tamanho, height: tamanho }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={r} className="fundo" />
        <circle cx="50" cy="50" r={r} className="valor" style={{ strokeDasharray: c, strokeDashoffset: c * (1 - (pct ?? 0) / 100), '--c': c } as CSSProperties} />
      </svg>
      <div className="hp-ld-anel-txt">{children}</div>
    </div>
  );
}

function Indicador({ icone, rotulo, valor, sub, estado, tom }: { icone: string; rotulo: string; valor: ReactNode; sub: ReactNode; estado?: Estado; tom?: string }) {
  return (
    <div className="hp-ld-ind" data-estado={estado ?? undefined} data-tom={tom}>
      <span className="hp-ld-ind-cab"><span className="hp-ic" aria-hidden="true">{icone}</span>{rotulo}</span>
      <strong>{valor}</strong>
      <span className="hp-ld-ind-sub">{sub}</span>
    </div>
  );
}

// ---------- A: faixa de indicadores ----------
export function FaixaIndicadores({ d }: { d: DadosLote }) {
  const { lote, cultura: c, rec, diasPlantio, ciclo, alertasAbertos } = d;
  const eT = faixa(lote.ultima_temperatura, c?.temperatura_min, c?.temperatura_max);
  const eU = faixa(lote.ultima_umidade, c?.umidade_min, c?.umidade_max);
  return (
    <section className="hp-ld-faixa" aria-label="Indicadores do lote" data-ld="indicadores">
      <Indicador icone="thermostat" rotulo="Temperatura do ar" estado={eT}
        valor={lote.ultima_temperatura != null ? `${num(lote.ultima_temperatura)} °C` : '—'}
        sub={c ? `${eT ? TXT_ESTADO[eT] + ' · ' : ''}${num(c.temperatura_min)}–${num(c.temperatura_max)} °C` : 'sem faixa'} />
      <Indicador icone="humidity_percentage" rotulo="Umidade do ar" estado={eU}
        valor={lote.ultima_umidade != null ? `${num(lote.ultima_umidade)} %` : '—'}
        sub={c ? `${eU ? TXT_ESTADO[eU] + ' · ' : ''}${num(c.umidade_min, 0)}–${num(c.umidade_max, 0)} %` : 'sem faixa'} />
      <Indicador icone="timelapse" rotulo="Ciclo da cultura" tom="verde"
        valor={diasPlantio != null ? `dia ${diasPlantio}` : '—'}
        sub={ciclo && diasPlantio != null ? (diasPlantio >= ciclo ? `ciclo de ${ciclo} dias completo` : `de ${ciclo} · faltam ~${ciclo - diasPlantio} dias`) : 'sem plantio'} />
      <Indicador icone="event_available" rotulo="Colheita estimada" tom="azul"
        valor={rec ? dataBr(rec.data_inicio).slice(0, 5) + ' – ' + dataBr(rec.data_fim).slice(0, 5) : '—'}
        sub={rec ? `${dataBr(rec.data_inicio).slice(6)} · ${num(rec.grau_confianca, 0)} % de confiança` : 'sem recomendação ainda'} />
      <Indicador icone={alertasAbertos.length ? 'warning' : 'verified'} rotulo="Alertas" tom={alertasAbertos.length ? 'ambar' : 'verde'}
        valor={alertasAbertos.length ? `${alertasAbertos.length} em aberto` : 'Tudo certo'}
        sub={`${lote.alertas_recentes?.length ?? 0} no histórico recente`} />
    </section>
  );
}

// ---------- A: coluna do ciclo + alertas recentes (ao lado do gráfico) ----------
export function ColunaCiclo({ d, aoVerAlertas }: { d: DadosLote; aoVerAlertas: () => void }) {
  const { lote, rec, diasPlantio, ciclo, progresso } = d;
  const recentes = (lote.alertas_recentes ?? []).slice(0, 3);
  return (
    <div className="hp-ld-coluna">
      <section className="hp-ld-cartao" aria-label="Ciclo da cultura">
        <h2 className="hp-ld-tit"><span className="hp-ic" aria-hidden="true">timelapse</span>Ciclo da cultura</h2>
        <div className="hp-ld-ciclo">
          <AnelCiclo pct={progresso}><strong>{progresso != null ? `${progresso}%` : '—'}</strong><small>{diasPlantio != null ? `dia ${diasPlantio}` : 'sem plantio'}</small></AnelCiclo>
          <ol className="hp-ld-marcos">
            <li data-ok><span />Plantio<b>{dataBr(lote.data_plantio)}</b></li>
            <li data-ok={progresso != null && progresso >= 50 ? true : undefined}><span />Metade do ciclo<b>{ciclo ? `dia ${Math.round(ciclo / 2)}` : '—'}</b></li>
            <li data-ok={progresso === 100 ? true : undefined}><span />Colheita estimada<b>{rec ? `${dataBr(rec.data_inicio)} – ${dataBr(rec.data_fim)}` : '—'}</b></li>
          </ol>
        </div>
        <p className="hp-ld-rodape">{rec ? `${num(rec.grau_confianca, 0)} % de confiança na janela de colheita` : 'Ainda sem recomendação de colheita para este lote.'}</p>
      </section>
      <section className="hp-ld-cartao" aria-label="Alertas recentes">
        <h2 className="hp-ld-tit"><span className="hp-ic" aria-hidden="true">warning</span>Alertas recentes
          <button type="button" className="hp-ld-link" onClick={aoVerAlertas}>Ver todos ({lote.alertas_recentes?.length ?? 0}) ›</button></h2>
        {recentes.length === 0 ? <p className="hp-ld-vazio"><span className="hp-ic" aria-hidden="true">verified</span>Nenhum alerta registrado.</p> : (
          <ul className="hp-ld-alertas">
            {recentes.map((a) => (
              <li key={a.id} data-aberto={!a.resolvido || undefined}>
                <span className="hp-ld-alerta-msg">{a.mensagem}</span>
                <span className="hp-ld-alerta-meta">{dataHora(a.data_hora)} · {a.resolvido ? 'resolvido' : 'em aberto'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
