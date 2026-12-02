// Detalhe do lote. Antes era um protótipo com números fixos (31,9 °C,
// "dia 98 de 120", gráfico desenhado à mão); agora tudo vem de GET /lotes/:id
// e da cultura do lote (para os limites de temperatura e umidade).
import Animado from '@/components/ui/Animado';
import { ColunaCiclo, FaixaIndicadores } from './lote/LoteTopo';
import GraficoLote from './lote/GraficoLote';
import { useEffect, useState, type CSSProperties } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  formatDate,
  formatDateTime,
  getLote,
  listCulturas,
  readApiError,
  statusLoteLabel,
  corStatusLote,
  type Cultura,
  type Lote,
} from '@/lib/api';
import { fmtNum } from '@/lib/uiHelpers';

const cartao: CSSProperties = { background: 'var(--hp-surface)', border: '1px solid var(--hp-border)', borderRadius: '16px', padding: '20px' };
const icone = (nome: string, extra?: CSSProperties) => (
  <span aria-hidden="true" style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1', ...extra }}>{nome}</span>
);

type Aba = 'leituras' | 'alertas';

export default function LoteDetalhePage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [lote, setLote] = useState<Lote | null>(null);
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState<Aba>('leituras');
  const [agora] = useState(() => Date.now()); // fixo durante a visita, para o "dia N" não oscilar

  useEffect(() => {
    if (!id) return;
    setErro('');
    getLote(id)
      .then(setLote)
      .catch((err) => setErro(readApiError(err).status === 404 ? 'Lote não encontrado.' : readApiError(err).message || 'Não foi possível carregar o lote.'));
    listCulturas().then(setCulturas).catch(() => setCulturas([]));
  }, [id]);

  const cultura = culturas.find((c) => c.id === lote?.cultura_id);
  const alertasAbertos = (lote?.alertas_recentes ?? []).filter((a) => !a.resolvido);
  const rec = lote?.recomendacao_atual;
  const diasPlantio = lote?.data_plantio ? Math.max(0, Math.floor((agora - new Date(`${lote.data_plantio}T00:00:00`).getTime()) / 86400000)) : null;
  const ciclo = cultura?.ciclo_medio_dias ?? rec?.ciclo_medio_dias;
  const progresso = diasPlantio != null && ciclo ? Math.min(100, Math.round((diasPlantio / ciclo) * 100)) : null;

  const voltar = (
    <button type="button" onClick={() => navigate('/lotes')} style={{ alignSelf: 'flex-start', border: 'none', background: 'transparent', padding: 0, fontSize: '13px', fontWeight: 600, color: 'var(--hp-accent)', cursor: 'pointer' }}>
      ‹ Lotes
    </button>
  );

  if (erro) {
    return (
      <>
        {voltar}
        <div role="alert" style={{ ...cartao, color: 'var(--hp-critico)', background: 'var(--hp-critico-bg)' }}>{erro}</div>
      </>
    );
  }
  if (!lote) {
    return (
      <>
        {voltar}
        <div style={{ fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando lote...</div>
      </>
    );
  }

  const dados = { lote, cultura, rec, diasPlantio, ciclo, progresso, alertasAbertos };

  const abaBtn = (valor: Aba, rotulo: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={aba === valor}
      onClick={() => setAba(valor)}
      style={{ padding: '12px 2px', border: 'none', borderBottom: `2px solid ${aba === valor ? 'var(--hp-accent)' : 'transparent'}`, background: 'transparent', fontSize: '13px', fontWeight: 600, color: aba === valor ? 'var(--hp-text)' : 'var(--hp-text-2)', cursor: 'pointer' }}
    >
      {rotulo}
    </button>
  );

  return (
    <Animado chave={!!lote}>
      {voltar}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '24px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <h1 style={{ margin: '0', fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: '700', letterSpacing: '-.01em' }}>
              {lote.codigo} · {lote.cultura}
            </h1>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '24px', padding: '0 10px', borderRadius: '12px', background: corStatusLote(lote.status).fundo, color: corStatusLote(lote.status).texto, fontSize: '12px', fontWeight: '600' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: corStatusLote(lote.status).texto }} />
              {statusLoteLabel(lote.status)}
            </span>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '6px' }}>
            {lote.propriedade} · {fmtNum(lote.area_ha ?? 0)} ha · plantio {formatDate(lote.data_plantio)} · sensor {lote.sensor_vinculado || '—'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/lotes?editar=${lote.id}`)}
          style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-surface)', color: 'var(--hp-text)', border: '1px solid var(--hp-input-border)', borderRadius: '12px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
        >
          {icone('edit')}
          Editar
        </button>
      </div>

      {alertasAbertos.length > 0 ? (
        <div role="status" style={{ background: 'var(--hp-critico-bg)', borderLeft: '3px solid var(--hp-critico)', borderRadius: '16px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          {icone('warning', { fontSize: '22px', color: 'var(--hp-critico)' })}
          <div style={{ flex: 1, minWidth: '220px', fontSize: '14px', lineHeight: '20px', color: 'var(--hp-text)' }}>
            <b>{alertasAbertos.length} alerta(s) em aberto.</b> {alertasAbertos[0].mensagem}
          </div>
          <button type="button" onClick={() => navigate('/alertas')} style={{ height: '36px', padding: '0 14px', border: 'none', borderRadius: '10px', background: 'var(--hp-accent)', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
            Ver alertas
          </button>
        </div>
      ) : null}

      {/* Painel do talhão: indicadores, gráfico e ciclo/alertas */}
      {(
        <>
          <FaixaIndicadores d={dados} />
          <div className="hp-ld-meio">
            <section className="hp-ld-cartao" aria-label="Últimas leituras do lote">
              <h2 className="hp-ld-tit"><span className="hp-ic" aria-hidden="true">show_chart</span>Últimas leituras do lote</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--hp-text-4)' }}><span style={{ width: '10px', height: '3px', background: 'var(--hp-temp)', borderRadius: '2px' }} /> Temperatura</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--hp-text-4)' }}><span style={{ width: '10px', height: '3px', background: 'var(--hp-info)', borderRadius: '2px' }} /> Umidade do ar</span>
              </div>
              <GraficoLote leituras={lote.leituras ?? []} cultura={cultura} />
            </section>
            <ColunaCiclo d={dados} aoVerAlertas={() => { setAba('alertas'); document.getElementById('abas-lote')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />
          </div>
        </>
      )}
      <div id="abas-lote" role="tablist" aria-label="Dados do lote" style={{ display: 'flex', alignItems: 'center', gap: '24px', borderBottom: '1px solid var(--hp-border)' }}>
        {abaBtn('leituras', `Leituras (${lote.leituras?.length ?? 0})`)}
        {abaBtn('alertas', `Alertas (${lote.alertas_recentes?.length ?? 0})`)}
      </div>

      {aba === 'leituras' ? (
        <div role="tabpanel" style={cartao}>
          <div style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '16px', lineHeight: '22px', fontWeight: '600' }}>
            Histórico de leituras
          </div>
          {(lote.leituras?.length ?? 0) > 0 ? (
            <div style={{ overflowX: 'auto', borderTop: '1px solid var(--hp-border)', marginTop: '12px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', tableLayout: 'fixed', minWidth: '520px' }}>
                <colgroup>
                  <col style={{ width: '30%' }} />
                  <col style={{ width: '30%' }} />
                  <col style={{ width: '20%' }} />
                  <col style={{ width: '20%' }} />
                </colgroup>
                <thead>
                  <tr style={{ height: '40px', color: 'var(--hp-text-2)', textAlign: 'left' }}>
                    <th style={{ padding: '0 8px', fontWeight: 600 }}>Data/hora</th>
                    <th style={{ padding: '0 8px', fontWeight: 600 }}>Sensor</th>
                    <th style={{ padding: '0 8px', fontWeight: 600, textAlign: 'right' }}>Temperatura</th>
                    <th style={{ padding: '0 8px', fontWeight: 600, textAlign: 'right' }}>Umidade</th>
                  </tr>
                </thead>
                <tbody>
                  {lote.leituras!.map((l) => (
                    <tr key={l.id} style={{ height: '40px', borderTop: '1px solid var(--hp-border)' }}>
                      <td style={{ padding: '0 8px' }}>{formatDateTime(l.data_hora)}</td>
                      <td style={{ padding: '0 8px', color: 'var(--hp-text-2)' }}>{l.sensor_codigo}</td>
                      <td style={{ padding: '0 8px', textAlign: 'right' }}>{fmtNum(l.temperatura)} °C</td>
                      <td style={{ padding: '0 8px', textAlign: 'right' }}>{fmtNum(l.umidade)} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : (
        <div role="tabpanel" style={{ ...cartao, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {(lote.alertas_recentes?.length ?? 0) === 0 ? (
            <div style={{ fontSize: '13px', color: 'var(--hp-text-2)' }}>Nenhum alerta registrado para este lote.</div>
          ) : (
            lote.alertas_recentes!.map((a) => (
              <div key={a.id} style={{ border: '1px solid var(--hp-border)', borderLeft: `3px solid ${a.resolvido ? 'var(--hp-border)' : 'var(--hp-critico)'}`, borderRadius: '12px', padding: '12px 14px' }}>
                <div style={{ fontSize: '13px', lineHeight: '19px' }}>{a.mensagem}</div>
                <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>
                  {formatDateTime(a.data_hora)} · {a.sensor_codigo} · {a.resolvido ? 'resolvido' : 'em aberto'}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </Animado>
  );
}
