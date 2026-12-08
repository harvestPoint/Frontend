import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAnaliseInteligencia,
  formatDate,
  formatDateTime,
  listCulturas,
  readApiError,
  type AnaliseInteligenciaResponse,
  type Cultura,
  type Lote,
  type Propriedade,
} from '@/lib/api';
import {
  formatarNumero,
  montarPontosGraficoSerie,
  seloClassificacaoColheita,
  seloCompatibilidadeExportacao,
  seloSeveridadeRisco,
} from '@/lib/inteligencia';
import Botao from './ui/Botao';
import Esqueleto from './ui/Esqueleto';
import SeloStatus from './ui/SeloStatus';
import Selecao from './Selecao';
import './PainelDataScience.css';

interface PainelDataScienceProps {
  propriedades: Propriedade[];
  propriedadeSelecionadaId: number | null;
  lotes: Lote[];
}

type AbaDS = 'clima' | 'colheita' | 'exportacao';

export default function PainelDataScience({
  propriedades,
  propriedadeSelecionadaId,
  lotes,
}: PainelDataScienceProps) {
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [propOverride, setPropOverride] = useState<{ base: number | null; valor: string } | null>(null);
  const [culturaFiltro, setCulturaFiltro] = useState<string>('');
  const [loteOverride, setLoteOverride] = useState<{ baseProp: string; baseCult: string; valor: string } | null>(null);
  const [diasFiltro, setDiasFiltro] = useState<string>('30');
  const [modoSintetico, setModoSintetico] = useState<boolean>(false);
  const [recarregarSeq, setRecarregarSeq] = useState<number>(0);

  const propFiltro =
    propOverride && propOverride.base === propriedadeSelecionadaId
      ? propOverride.valor
      : propriedadeSelecionadaId
        ? String(propriedadeSelecionadaId)
        : '';
  const loteFiltro =
    loteOverride && loteOverride.baseProp === propFiltro && loteOverride.baseCult === culturaFiltro
      ? loteOverride.valor
      : '';

  const [aba, setAba] = useState<AbaDS>('clima');
  const [analise, setAnalise] = useState<AnaliseInteligenciaResponse | null>(null);
  const [carregando, setCarregando] = useState<boolean>(true);
  const [erro, setErro] = useState<string>('');

  useEffect(() => {
    listCulturas()
      .then((lista) => setCulturas(Array.isArray(lista) ? lista : []))
      .catch(() => setCulturas([]));
  }, []);

  const lotesDisponiveis = useMemo(() => {
    return lotes.filter((l) => {
      if (propFiltro && String(l.propriedade_id ?? '') !== propFiltro) return false;
      if (culturaFiltro && String(l.cultura_id ?? '') !== culturaFiltro) return false;
      return true;
    });
  }, [lotes, propFiltro, culturaFiltro]);

  useEffect(() => {
    let cancelado = false;
    fetchAnaliseInteligencia({
      propriedade_id: propFiltro ? Number(propFiltro) : null,
      cultura_id: culturaFiltro ? Number(culturaFiltro) : null,
      lote_id: loteFiltro ? Number(loteFiltro) : null,
      dias: diasFiltro ? Number(diasFiltro) : 30,
      modo: modoSintetico ? 'sintetico' : 'real',
    })
      .then((resp) => {
        if (!cancelado) {
          setAnalise(resp);
          setErro('');
        }
      })
      .catch((err) => {
        if (!cancelado) {
          setAnalise(null);
          setErro(readApiError(err).message || 'Serviço de Data Science indisponível no momento.');
        }
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [propFiltro, culturaFiltro, loteFiltro, diasFiltro, modoSintetico, recarregarSeq]);

  const carregarAnalise = useCallback(() => {
    setCarregando(true);
    setErro('');
    setRecarregarSeq((n) => n + 1);
  }, []);

  const graficoSerie = useMemo(
    () => (analise ? montarPontosGraficoSerie(analise.analise_climatica.serie_diaria) : null),
    [analise],
  );

  const opcoesProp = [
    { value: '', label: 'Todas as propriedades' },
    ...propriedades.map((p) => ({ value: String(p.id), label: p.nome })),
  ];
  const opcoesCultura = [
    { value: '', label: 'Todas as culturas' },
    ...culturas.map((c) => ({ value: String(c.id), label: c.nome })),
  ];
  const opcoesLote = [
    { value: '', label: 'Todos os lotes' },
    ...lotesDisponiveis.map((l) => ({ value: String(l.id), label: `${l.nome || l.codigo} (${l.cultura})` })),
  ];
  const opcoesPeriodo = [
    { value: '7', label: 'Últimos 7 dias' },
    { value: '30', label: 'Últimos 30 dias' },
    { value: '90', label: 'Últimos 90 dias' },
  ];

  return (
    <section className="hp-ds" aria-label="Análises de Data Science e Recomendações">
      <div className="hp-ds-cab">
        <div>
          <h2 className="hp-ds-tit">
            <span className="hp-ic" aria-hidden="true" style={{ color: 'var(--hp-accent)' }}>analytics</span>
            Inteligência Agrícola · Data Science &amp; Recomendações
          </h2>
          <div className="hp-ds-sub">
            Pipeline de limpeza, análise climática exploratória e recomendações interpretáveis de colheita e exportação
            {analise?.data_analise ? ` · atualizado em ${formatDateTime(analise.data_analise)}` : ''}
          </div>
        </div>

        <div className="hp-ds-acoes-filtro">
          <Botao
            tamanho="p"
            variante={modoSintetico ? 'primario' : 'secundario'}
            icone="science"
            onClick={() => setModoSintetico((v) => !v)}
          >
            {modoSintetico ? 'Usando simulação sintética' : 'Simular demonstração'}
          </Botao>
          <Botao tamanho="p" variante="fantasma" icone="refresh" onClick={() => void carregarAnalise()}>
            Atualizar análise
          </Botao>
        </div>
      </div>

      {/* Filtros coerentes com o sistema */}
      <div className="hp-ds-filtros" role="region" aria-label="Filtros de análise">
        <div className="hp-ds-campo">
          <label htmlFor="ds-prop">Propriedade</label>
          <Selecao
            id="ds-prop"
            variante="filtro"
            altura={38}
            value={propFiltro}
            onChange={(v) => {
              setCarregando(true);
              setPropOverride({ base: propriedadeSelecionadaId, valor: v });
              setLoteOverride(null);
            }}
            opcoes={opcoesProp}
          />
        </div>
        <div className="hp-ds-campo">
          <label htmlFor="ds-cult">Cultura</label>
          <Selecao
            id="ds-cult"
            variante="filtro"
            altura={38}
            value={culturaFiltro}
            onChange={(v) => {
              setCarregando(true);
              setCulturaFiltro(v);
              setLoteOverride(null);
            }}
            opcoes={opcoesCultura}
          />
        </div>
        <div className="hp-ds-campo">
          <label htmlFor="ds-lote">Lote</label>
          <Selecao
            id="ds-lote"
            variante="filtro"
            altura={38}
            value={loteFiltro}
            onChange={(v) => {
              setCarregando(true);
              setLoteOverride({ baseProp: propFiltro, baseCult: culturaFiltro, valor: v });
            }}
            opcoes={opcoesLote}
          />
        </div>
        <div className="hp-ds-campo">
          <label htmlFor="ds-periodo">Período</label>
          <Selecao
            id="ds-periodo"
            variante="filtro"
            altura={38}
            value={diasFiltro}
            onChange={(v) => {
              setCarregando(true);
              setDiasFiltro(v);
            }}
            opcoes={opcoesPeriodo}
          />
        </div>
      </div>

      {analise?.dados_sinteticos ? (
        <div className="hp-ds-banner-sim" role="status">
          <span>
            <strong>Modo Simulação (Dados Sintéticos):</strong> os números exibidos abaixo são demonstrativos e não representam leituras reais das fazendas no PostgreSQL.
          </span>
          <Botao tamanho="p" variante="secundario" onClick={() => setModoSintetico(false)}>
            Voltar aos dados reais
          </Botao>
        </div>
      ) : null}

      {erro ? (
        <div className="hp-ds-card" role="alert" style={{ borderColor: 'var(--hp-critico)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div>
              <strong>Análise avançada indisponível</strong>
              <div style={{ fontSize: '13px', color: 'var(--hp-text-2)', marginTop: '4px' }}>{erro}</div>
            </div>
            <Botao tamanho="p" variante="secundario" onClick={() => void carregarAnalise()}>
              Tentar novamente
            </Botao>
          </div>
        </div>
      ) : null}

      {carregando ? (
        <div className="hp-ds-card" aria-busy="true">
          <Esqueleto linhas={4} altura={24} />
        </div>
      ) : analise ? (
        <>
          <div className="hp-ds-abas" role="tablist" aria-label="Seções de Data Science">
            <button type="button" role="tab" aria-selected={aba === 'clima'} onClick={() => setAba('clima')}>
              <span className="hp-ic" aria-hidden="true">thermostat</span>
              Análise Climática ({analise.analise_climatica.riscos_identificados.length} riscos)
            </button>
            <button type="button" role="tab" aria-selected={aba === 'colheita'} onClick={() => setAba('colheita')}>
              <span className="hp-ic" aria-hidden="true">agriculture</span>
              Recomendação de Colheita ({analise.recomendacoes_colheita.length})
            </button>
            <button type="button" role="tab" aria-selected={aba === 'exportacao'} onClick={() => setAba('exportacao')}>
              <span className="hp-ic" aria-hidden="true">public</span>
              Recomendação de Exportação ({analise.recomendacoes_exportacao.length})
            </button>
          </div>

          {aba === 'clima' && (
            <>
              <div className="hp-ds-kpis">
                <div className="hp-ds-kpi">
                  <span className="hp-ds-kpi-rot">Temperatura média</span>
                  <strong className="hp-ds-kpi-val" style={{ color: 'var(--hp-temp)' }}>
                    {formatarNumero(analise.analise_climatica.temperatura.media, 1, ' °C')}
                  </strong>
                  <span className="hp-ds-kpi-det">
                    Mín {formatarNumero(analise.analise_climatica.temperatura.minima, 1, '°')} · Máx{' '}
                    {formatarNumero(analise.analise_climatica.temperatura.maxima, 1, '°')} · Amp{' '}
                    {formatarNumero(analise.analise_climatica.temperatura.amplitude, 1, '°')}
                  </span>
                </div>
                <div className="hp-ds-kpi">
                  <span className="hp-ds-kpi-rot">Umidade média</span>
                  <strong className="hp-ds-kpi-val" style={{ color: 'var(--hp-info)' }}>
                    {formatarNumero(analise.analise_climatica.umidade.media, 1, ' %')}
                  </strong>
                  <span className="hp-ds-kpi-det">
                    Mín {formatarNumero(analise.analise_climatica.umidade.minima, 0, '%')} · Máx{' '}
                    {formatarNumero(analise.analise_climatica.umidade.maxima, 0, '%')}
                  </span>
                </div>
                <div className="hp-ds-kpi">
                  <span className="hp-ds-kpi-rot">Conforto climático da cultura</span>
                  <strong className="hp-ds-kpi-val">
                    {formatarNumero(analise.analise_climatica.pct_conforto_geral, 1, '%')}
                  </strong>
                  <span className="hp-ds-kpi-det">
                    {analise.analise_climatica.periodos_atipicos.length} dia(s) com comportamento atípico
                  </span>
                </div>
                <div className="hp-ds-kpi">
                  <span className="hp-ds-kpi-rot">Qualidade do pipeline</span>
                  <strong className="hp-ds-kpi-val">
                    {analise.qualidade_dados.total_leituras_filtradas} válidas
                  </strong>
                  <span className="hp-ds-kpi-det">
                    {analise.qualidade_dados.total_leituras_descartadas} descartada(s) ·{' '}
                    {analise.qualidade_dados.eventos_extremos_preservados} extremo(s) preservado(s)
                  </span>
                </div>
              </div>

              <div className="hp-ds-grade">
                <div className="hp-ds-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3>Histórico diário (média de temperatura e umidade)</h3>
                    <span style={{ fontSize: '12px', color: 'var(--hp-text-2)' }}>
                      {analise.analise_climatica.periodo_analisado.dias_com_leitura} dia(s) com leitura
                    </span>
                  </div>
                  {graficoSerie ? (
                    <>
                      <div className="hp-ds-graf">
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Série diária de temperatura e umidade">
                          <path d={graficoSerie.linhaT} fill="none" stroke="var(--hp-temp)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
                          <path d={graficoSerie.linhaU} fill="none" stroke="var(--hp-info)" strokeWidth="1.8" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
                          {graficoSerie.pontosT.map((pt) => (
                            <circle
                              key={pt.p.dia}
                              cx={pt.x}
                              cy={pt.y}
                              r={pt.p.atipico ? 2.4 : 1.5}
                              fill={pt.p.atipico ? 'var(--hp-critico)' : 'var(--hp-temp)'}
                            >
                              <title>{`${formatDate(pt.p.dia)}: ${pt.p.temperatura_media.toFixed(1)} °C · ${pt.p.umidade_media.toFixed(1)}%${pt.p.atipico ? ' (atípico)' : ''}`}</title>
                            </circle>
                          ))}
                        </svg>
                      </div>
                      <div className="hp-ds-meta">
                        <span>Linha contínua: Temperatura (°C)</span>
                        <span>Linha tracejada: Umidade (%)</span>
                        <span>Ponto vermelho: Dia atípico</span>
                      </div>
                    </>
                  ) : (
                    <div className="hp-ds-aviso">Nenhuma leitura válida encontrada para os filtros selecionados.</div>
                  )}
                </div>

                <div className="hp-ds-card">
                  <h3>Situações de risco identificadas</h3>
                  {analise.analise_climatica.riscos_identificados.length === 0 ? (
                    <div className="hp-ds-aviso">Nenhum risco climático relevante identificado para o recorte atual.</div>
                  ) : (
                    <div className="hp-ds-lista">
                      {analise.analise_climatica.riscos_identificados.map((r, i) => {
                        const s = seloSeveridadeRisco(r.severidade);
                        return (
                          <div key={`${r.tipo}-${r.lote_id ?? i}`} className="hp-ds-item">
                            <div className="hp-ds-item-topo">
                              <strong>{r.lote_nome || 'Lote'} · {r.tipo.replaceAll('_', ' ')}</strong>
                              <SeloStatus tipo={s.tipo}>{s.rotulo}</SeloStatus>
                            </div>
                            <div style={{ fontSize: '12px', color: 'var(--hp-text-2)' }}>{r.indicador_observado}</div>
                            <div style={{ fontSize: '13px' }}>{r.descricao}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {analise.analise_climatica.comparativo_lotes.length > 0 && (
                <div className="hp-ds-card">
                  <h3>Comparativo por lote</h3>
                  <div className="hp-ds-tabela-wrap">
                    <table className="hp-ds-tabela">
                      <thead>
                        <tr>
                          <th>Lote</th>
                          <th>Cultura</th>
                          <th>Leituras</th>
                          <th>Temp. média (mín–máx)</th>
                          <th>Umid. média (mín–máx)</th>
                          <th>Dentro da faixa</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analise.analise_climatica.comparativo_lotes.map((l) => (
                          <tr key={l.id}>
                            <td><strong>{l.nome}</strong></td>
                            <td>{l.contexto || '—'}</td>
                            <td>{l.total_leituras}</td>
                            <td>
                              {formatarNumero(l.temperatura_media, 1, '°C')} ({formatarNumero(l.temperatura_min, 1, '°')}–{formatarNumero(l.temperatura_max, 1, '°')})
                            </td>
                            <td>
                              {formatarNumero(l.umidade_media, 1, '%')} ({formatarNumero(l.umidade_min, 0, '%')}–{formatarNumero(l.umidade_max, 0, '%')})
                            </td>
                            <td>{formatarNumero(l.pct_dentro_faixa, 1, '%')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          {aba === 'colheita' && (
            <div className="hp-ds-lista">
              {analise.recomendacoes_colheita.length === 0 ? (
                <div className="hp-ds-card">Nenhum lote encontrado para os filtros informados.</div>
              ) : (
                analise.recomendacoes_colheita.map((rec) => {
                  const selo = seloClassificacaoColheita(rec.classificacao);
                  return (
                    <article key={rec.lote_id} className="hp-ds-card">
                      <div className="hp-ds-item-topo">
                        <div>
                          <h3 style={{ fontSize: '16px' }}>{rec.lote_nome} · {rec.cultura}</h3>
                          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '2px' }}>
                            {rec.propriedade_nome || 'Propriedade'} · Plantio: {formatDate(rec.data_plantio)} · Análise: {formatDate(rec.data_analise)}
                          </div>
                        </div>
                        <SeloStatus tipo={selo.tipo}>{selo.rotulo}</SeloStatus>
                      </div>

                      <div className="hp-ds-meta">
                        <span>
                          <strong>Período recomendado:</strong>{' '}
                          {rec.periodo_recomendado.data_inicio && rec.periodo_recomendado.data_fim
                            ? `${formatDate(rec.periodo_recomendado.data_inicio)} – ${formatDate(rec.periodo_recomendado.data_fim)}`
                            : rec.periodo_recomendado.situacao}
                        </span>
                        <span>
                          <strong>Situação:</strong> {rec.periodo_recomendado.situacao}
                        </span>
                        <span>
                          <strong>Índice climático:</strong> {rec.score_climatico != null ? `${rec.score_climatico}%` : 'Insuficiente'}
                        </span>
                        <span>
                          <strong>Leituras válidas:</strong> {String(rec.indicadores_utilizados.leituras_validas ?? 0)}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>{rec.justificativa}</p>

                      {rec.limitacoes.length > 0 && (
                        <div className="hp-ds-aviso">
                          <strong>Limitações e ressalvas:</strong> {rec.limitacoes.join(' ')}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {aba === 'exportacao' && (
            <div className="hp-ds-lista">
              {analise.recomendacoes_exportacao.length === 0 ? (
                <div className="hp-ds-card">Nenhum lote disponível para análise de exportação com os filtros atuais.</div>
              ) : (
                analise.recomendacoes_exportacao.map((exp) => {
                  const selo = seloCompatibilidadeExportacao(exp.compatibilidade);
                  return (
                    <article key={exp.lote_id} className="hp-ds-card">
                      <div className="hp-ds-item-topo">
                        <div>
                          <h3 style={{ fontSize: '16px' }}>{exp.produto_analisado} · {exp.lote_nome}</h3>
                          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '2px' }}>
                            {exp.propriedade_nome || 'Propriedade'} · Área: {formatarNumero(exp.area_ha, 1, ' ha')} · Previsão colheita: {formatDate(exp.previsao_colheita)}
                          </div>
                        </div>
                        <SeloStatus tipo={selo.tipo}>{selo.rotulo}</SeloStatus>
                      </div>

                      <div className="hp-ds-meta">
                        <span>
                          <strong>Destino considerado:</strong> {exp.mercado_destino_considerado || 'Não disponível'}
                        </span>
                        <span>
                          <strong>Preço local:</strong>{' '}
                          {exp.preco_referencia_local
                            ? `${exp.preco_referencia_local.moeda} ${exp.preco_referencia_local.preco_medio.toFixed(2)}/kg`
                            : 'Não cadastrado'}
                        </span>
                        <span>
                          <strong>Preço FOB exportação:</strong>{' '}
                          {exp.preco_referencia_exportacao
                            ? `US$ ${exp.preco_referencia_exportacao.preco_usd_kg.toFixed(2)}/kg${
                                exp.preco_referencia_exportacao.preco_brl_kg != null
                                  ? ` (R$ ${exp.preco_referencia_exportacao.preco_brl_kg.toFixed(2)}/kg)`
                                  : ''
                              }`
                            : 'Indisponível'}
                        </span>
                        <span>
                          <strong>Modalidade logística:</strong> {exp.modalidade_logistica || 'Não disponível'}
                        </span>
                        <span>
                          <strong>Custo estimado:</strong>{' '}
                          {exp.custo_estimado?.custo_brl_kg != null
                            ? `R$ ${exp.custo_estimado.custo_brl_kg.toFixed(2)}/kg`
                            : 'Não cadastrado'}
                        </span>
                        <span>
                          <strong>Prazo estimado:</strong>{' '}
                          {exp.prazo_estimado_dias != null ? `${exp.prazo_estimado_dias} dias` : 'Não cadastrado'}
                        </span>
                      </div>

                      <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>{exp.justificativa}</p>

                      {exp.informacoes_ausentes.length > 0 && (
                        <div className="hp-ds-aviso">
                          <strong>Dados ausentes (não estimados artificialmente):</strong>{' '}
                          {exp.informacoes_ausentes.join(' · ')}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}
        </>
      ) : null}
    </section>
  );
}
