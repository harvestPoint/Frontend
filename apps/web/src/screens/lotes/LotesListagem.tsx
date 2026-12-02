// Listagem de Lotes (mesma base: código, propriedade, cultura, área, plantio, status e ações ver/editar/excluir).
// Resumo no topo + duas propostas:
//   A · tabela enriquecida (condições agora e ciclo em cada linha)
//   B · cartões por talhão (leitura em destaque, barra do ciclo e colheita estimada)
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { corStatusLote, statusLoteLabel, type Cultura, type Lote } from '@/lib/api';

/** "2026-08-17" → "17/08/2026" sem passar por Date (evita mostrar o dia anterior por causa do fuso) */
function formatDate(value?: string | null) {
  if (!value) return '—';
  const [y, m, d] = value.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : value;
}
import './lotes.css';

const ordem = (i: number) => ({ '--i': i }) as CSSProperties;
const num = (v: number, c = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: c });

/** Dia do ciclo, total e % (a partir do plantio e do ciclo médio da cultura) */
function ciclo(lote: Lote, cultura?: Cultura) {
  if (!lote.data_plantio) return null;
  const dia = Math.max(0, Math.floor((Date.now() - new Date(lote.data_plantio).getTime()) / 864e5));
  const total = cultura?.ciclo_medio_dias || lote.recomendacao_atual?.ciclo_medio_dias || null;
  return { dia, total, pct: total ? Math.min(100, Math.round((dia / total) * 100)) : null, faltam: total ? Math.max(0, total - dia) : null };
}

/** Leitura atual × faixa da cultura: dentro / acima / abaixo */
function faixa(valor: number | null | undefined, min?: number, max?: number): 'dentro' | 'acima' | 'abaixo' | null {
  if (valor == null || min == null || max == null) return null;
  return valor > max ? 'acima' : valor < min ? 'abaixo' : 'dentro';
}

function SeloStatusLote({ status }: { status: string }) {
  const { fundo, texto } = corStatusLote(status);
  return (
    <span className="hp-lt-status" style={{ background: fundo, color: texto }}>
      <i style={{ background: texto }} />{statusLoteLabel(status)}
    </span>
  );
}

function Leitura({ valor, un, estado, grande = false }: { valor?: number | null; un: string; estado: ReturnType<typeof faixa>; grande?: boolean }) {
  if (valor == null) return <span className="hp-lt-leitura vazio">—</span>;
  return (
    <span className={`hp-lt-leitura${grande ? ' grande' : ''}`} data-estado={estado ?? undefined} title={estado ? `${estado} da faixa da cultura` : undefined}>
      {num(valor)}{un}
      {estado && estado !== 'dentro' ? <span className="hp-ic" aria-label={`${estado} da faixa`}>{estado === 'acima' ? 'arrow_upward' : 'arrow_downward'}</span> : null}
    </span>
  );
}

function BarraCiclo({ c }: { c: ReturnType<typeof ciclo> }) {
  if (!c) return <span className="hp-lt-sem">Sem plantio</span>;
  return (
    <span className="hp-lt-ciclo" title={c.total ? `Dia ${c.dia} de ${c.total}` : `Dia ${c.dia}`}>
      <span className="hp-lt-ciclo-barra"><i style={{ width: `${c.pct ?? 0}%` }} /></span>
      <span className="hp-lt-ciclo-txt">{c.total ? `dia ${c.dia} de ${c.total}` : `dia ${c.dia}`}</span>
    </span>
  );
}

type Acoes = { aoVer: (l: Lote) => void; aoEditar: (l: Lote) => void; aoExcluir: (l: Lote) => void };
const culturaDe = (l: Lote, culturas: Cultura[]) => culturas.find((c) => c.id === l.cultura_id);

// ---------- Resumo (igual nas duas propostas) ----------
export function LotesResumo({ lotes, culturas }: { lotes: Lote[]; culturas: Cultura[] }) {
  const ativos = lotes.filter((l) => (l.status || '').toUpperCase() !== 'FINALIZADO');
  const area = ativos.reduce((t, l) => t + Number(l.area_ha || l.area || 0), 0);
  const comAlerta = ativos.filter((l) => (l.alertas_ativos_count ?? 0) > 0).length;
  const foraFaixa = ativos.filter((l) => { const c = culturaDe(l, culturas); return faixa(l.ultima_temperatura, c?.temperatura_min, c?.temperatura_max) === 'acima' || faixa(l.ultima_umidade, c?.umidade_min, c?.umidade_max) === 'abaixo'; }).length;
  const proxima = ativos.map((l) => ({ l, r: l.recomendacao_atual })).filter((x) => x.r?.data_inicio).sort((a, b) => a.r!.data_inicio.localeCompare(b.r!.data_inicio))[0];
  const itens = [
    { chave: 'ativos', icone: 'grid_view', tom: 'verde', rotulo: 'Lotes em andamento', valor: String(ativos.length), pe: `${num(area)} ha monitorados` },
    { chave: 'alertas', icone: 'warning', tom: comAlerta ? 'ambar' : 'verde', rotulo: 'Com alerta aberto', valor: String(comAlerta), pe: comAlerta ? 'veja em Alertas' : 'nenhum lote com alerta' },
    { chave: 'faixa', icone: 'thermostat', tom: foraFaixa ? 'verm' : 'azul', rotulo: 'Fora da faixa agora', valor: String(foraFaixa), pe: foraFaixa ? 'temperatura ou umidade' : 'todos dentro da faixa' },
    { chave: 'colheita', icone: 'event_available', tom: 'azul', rotulo: 'Próxima colheita', valor: proxima ? formatDate(proxima.r!.data_inicio) : '—', pe: proxima ? `${proxima.l.codigo} · ${proxima.l.cultura}` : 'sem recomendação' },
  ];
  return (
    <section className="hp-lt-resumo" aria-label="Resumo dos lotes" data-lotes="resumo" data-anima style={ordem(1)}>
      {itens.map((i) => (
        <div key={i.chave} className="hp-lt-card" data-chave={i.chave} data-tom={i.tom}>
          <span className="hp-lt-card-cab"><span className="hp-ic" aria-hidden="true">{i.icone}</span>{i.rotulo}</span>
          <strong>{i.valor}</strong>
          <span className="hp-lt-card-pe">{i.pe}</span>
        </div>
      ))}
    </section>
  );
}

// ---------- Proposta A: tabela enriquecida ----------
export function LotesTabela({ filtrados, total, culturas, compacto, acoes }: { filtrados: Lote[]; total: number; culturas: Cultura[]; compacto: boolean } & { acoes: Acoes }) {
  return (
    <div className="hp-lt-tabela-caixa" data-anima style={ordem(3)}>
      <div className="hp-lt-rolagem">
        <table className="hp-lt-tabela" data-compacto={compacto || undefined}>
          <caption className="hp-sr">Lotes</caption>
          <thead>
            <tr>
              <th scope="col">Lote</th>
              <th scope="col">Propriedade</th>
              <th scope="col" className="num">Área</th>
              <th scope="col">Plantio</th>
              <th scope="col">Condições agora</th>
              <th scope="col">Ciclo</th>
              <th scope="col">Status</th>
              <th scope="col" className="acoes">Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.length === 0 ? (
              <tr><td colSpan={8} className="hp-lt-vazio">Nenhum lote encontrado com os filtros aplicados.</td></tr>
            ) : filtrados.map((l) => {
              const c = culturaDe(l, culturas);
              return (
                <tr key={l.id} data-lote={l.id}>
                  <td>
                    <Link className="hp-lt-codigo" to={`/lotes/${l.id}`}>{l.codigo}</Link>
                    <span className="hp-lt-sub">{l.cultura}{l.variedade && l.variedade !== l.cultura ? ` · ${l.variedade}` : ''}</span>
                  </td>
                  <td>{l.propriedade}</td>
                  <td className="num">{num(Number(l.area_ha))} ha</td>
                  <td>{formatDate(l.data_plantio)}</td>
                  <td>
                    <span className="hp-lt-cond">
                      <span className="hp-ic" aria-hidden="true">thermostat</span><Leitura valor={l.ultima_temperatura} un=" °C" estado={faixa(l.ultima_temperatura, c?.temperatura_min, c?.temperatura_max)} />
                      <span className="hp-ic" aria-hidden="true">humidity_percentage</span><Leitura valor={l.ultima_umidade} un=" %" estado={faixa(l.ultima_umidade, c?.umidade_min, c?.umidade_max)} />
                    </span>
                  </td>
                  <td><BarraCiclo c={ciclo(l, c)} /></td>
                  <td>
                    <span className="hp-lt-status-celula">
                      <SeloStatusLote status={l.status} />
                      {(l.alertas_ativos_count ?? 0) > 0 ? <span className="hp-lt-alerta" title="Alertas abertos"><span className="hp-ic" aria-hidden="true">warning</span>{l.alertas_ativos_count}</span> : null}
                    </span>
                  </td>
                  <td className="acoes">
                    <BotoesAcao l={l} acoes={acoes} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="hp-lt-rodape">Mostrando {filtrados.length} de {total}</div>
    </div>
  );
}

function BotoesAcao({ l, acoes }: { l: Lote; acoes: Acoes }) {
  return (
    <span className="hp-lt-acoes">
      <button type="button" onClick={() => acoes.aoVer(l)} aria-label={`Ver detalhes de ${l.codigo}`} title="Ver detalhes"><span className="hp-ic" aria-hidden="true">visibility</span></button>
      <button type="button" onClick={() => acoes.aoEditar(l)} aria-label={`Editar ${l.codigo}`} title="Editar"><span className="hp-ic" aria-hidden="true">edit</span></button>
      <button type="button" className="perigo" onClick={() => acoes.aoExcluir(l)} aria-label={`Excluir ${l.codigo}`} title="Excluir"><span className="hp-ic" aria-hidden="true">delete</span></button>
    </span>
  );
}

// ---------- Proposta B: cartões por talhão ----------
export function LotesCartoes({ filtrados, total, culturas, acoes }: { filtrados: Lote[]; total: number; culturas: Cultura[]; acoes: Acoes }) {
  if (filtrados.length === 0) return <div className="hp-lt-tabela-caixa"><p className="hp-lt-vazio">Nenhum lote encontrado com os filtros aplicados.</p></div>;
  const n = filtrados.length;
  const cols = n <= 2 ? n : n === 4 ? 2 : 3;
  return (
    <>
      <div className="hp-lt-cartoes" style={{ '--cols': cols } as CSSProperties}>
        {filtrados.map((l, i) => {
          const c = culturaDe(l, culturas);
          const cl = ciclo(l, c);
          const r = l.recomendacao_atual;
          const alertas = l.alertas_ativos_count ?? 0;
          return (
            <article key={l.id} className="hp-lt-cartao" data-lote={l.id} data-anima style={ordem(3 + i)}>
              <header className="hp-lt-cartao-topo">
                <span className="hp-lt-cartao-ic" aria-hidden="true"><span className="hp-ic">eco</span></span>
                <span className="hp-lt-cartao-tit">
                  <Link className="hp-lt-codigo" to={`/lotes/${l.id}`}>{l.codigo}</Link>
                  <span className="hp-lt-sub">{l.cultura}{l.variedade && l.variedade !== l.cultura ? ` · ${l.variedade}` : ''}</span>
                </span>
                <SeloStatusLote status={l.status} />
              </header>

              <div className="hp-lt-cartao-leituras">
                <div><span className="hp-lt-rot"><span className="hp-ic" aria-hidden="true">thermostat</span>Temperatura</span><Leitura grande valor={l.ultima_temperatura} un=" °C" estado={faixa(l.ultima_temperatura, c?.temperatura_min, c?.temperatura_max)} />{c ? <small>faixa {num(c.temperatura_min)}–{num(c.temperatura_max)} °C</small> : null}</div>
                <div><span className="hp-lt-rot"><span className="hp-ic" aria-hidden="true">humidity_percentage</span>Umidade</span><Leitura grande valor={l.ultima_umidade} un=" %" estado={faixa(l.ultima_umidade, c?.umidade_min, c?.umidade_max)} />{c ? <small>faixa {num(c.umidade_min, 0)}–{num(c.umidade_max, 0)} %</small> : null}</div>
              </div>

              <div className="hp-lt-cartao-ciclo">
                <span className="hp-lt-rot">Ciclo da cultura</span>
                <BarraCiclo c={cl} />
                <small>{r?.data_inicio ? `Colheita estimada ${formatDate(r.data_inicio)} – ${formatDate(r.data_fim)}` : cl?.faltam != null ? `faltam ~${cl.faltam} dias` : 'sem previsão de colheita'}</small>
              </div>

              <dl className="hp-lt-cartao-ficha">
                <div><dt>Propriedade</dt><dd>{l.propriedade}</dd></div>
                <div><dt>Área</dt><dd>{num(Number(l.area_ha))} ha</dd></div>
                <div><dt>Plantio</dt><dd>{formatDate(l.data_plantio)}</dd></div>
              </dl>

              <footer className="hp-lt-cartao-pe">
                {alertas > 0
                  ? <Link className="hp-lt-alerta" to="/alertas"><span className="hp-ic" aria-hidden="true">warning</span>{alertas} alerta{alertas > 1 ? 's' : ''} aberto{alertas > 1 ? 's' : ''}</Link>
                  : <span className="hp-lt-ok"><span className="hp-ic" aria-hidden="true">check_circle</span>Sem alertas</span>}
                <BotoesAcao l={l} acoes={acoes} />
              </footer>
            </article>
          );
        })}
      </div>
      <div className="hp-lt-rodape solto">Mostrando {filtrados.length} de {total}</div>
    </>
  );
}
