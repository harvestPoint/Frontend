// Sensores — mesmos dados e ações da base (código/MAC, lote, status ATIVO/MANUTENÇÃO/INATIVO; cadastrar,
// editar, excluir, simular leitura), com a "saúde" de cada sensor calculada das leituras.
//   A · Console de frota: contadores por estado (filtram), grade de cartões com LED, valores e mini-barra de 7 dias
// Os dois abrem o mesmo painel de detalhe (diagnóstico, disponibilidade, leituras, ficha técnica).
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import Gaveta from '@/components/ui/Gaveta';
import Botao from '@/components/ui/Botao';
import Selecao from '@/components/Selecao';
import type { Lote, Sensor } from '@/lib/api';
import { LIMITES, quando, ROTULO_CONEXAO, type Conexao, type SaudeSensor } from './saude';
import './sensores.css';

gsap.registerPlugin(Flip);
const n1 = (v: number) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nomeLote = (x: SaudeSensor) => x.lote?.nome || x.lote?.codigo || x.s.lote_nome || `Lote #${x.s.lote_id}`;
export type FiltroEstado = 'todos' | Conexao | 'problema';
export const casa = (x: SaudeSensor, f: FiltroEstado) => f === 'todos' || (f === 'problema' ? x.diags.some((d) => d.tipo !== 'ok') : x.conexao === f);

function Led({ c }: { c: Conexao }) { return <span className="hp-se-led" data-c={c} aria-hidden="true"><i /></span>; }
function Estado({ x }: { x: SaudeSensor }) {
  return <span className="hp-se-estado" data-c={x.conexao}><Led c={x.conexao} />{ROTULO_CONEXAO[x.conexao]}{x.minDesde != null && x.conexao !== 'aovivo' ? ` · ${quando(x.minDesde)}` : ''}</span>;
}
/** barras de disponibilidade: 1 por bloco de 6 h nos últimos 7 dias */
export function Barras({ x, grandes = false }: { x: SaudeSensor; grandes?: boolean }) {
  const max = Math.max(1, ...x.blocos);
  return (
    <span className="hp-se-barras" data-g={grandes || undefined} role="img" aria-label={`Disponibilidade de ${x.disponibilidade}% nos últimos ${LIMITES.dias} dias`}>
      {x.blocos.map((b, k) => {
        const h = new Date(Date.now() - (x.blocos.length - k) * LIMITES.blocoH * 3600e3);
        return <i key={k} data-gsap="barra" data-n={b === 0 ? 0 : b < max * 0.4 ? 1 : 2} title={`${h.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} ${h.getHours()}h–${(h.getHours() + LIMITES.blocoH) % 24}h: ${b} leitura(s)`} />;
      })}
    </span>
  );
}

type Comum = { lista: SaudeSensor[]; aoAbrir: (x: SaudeSensor) => void; filtro: FiltroEstado };

/** anima a reorganização quando o filtro muda (GSAP Flip) */
function useFlip(chave: string, ref: React.RefObject<HTMLElement | null>) {
  const estado = useRef<Flip.FlipState | null>(null);
  const ant = useRef(chave);
  if (ant.current !== chave && ref.current) { estado.current = Flip.getState(ref.current.querySelectorAll('[data-flip-id]')); ant.current = chave; }
  useLayoutEffect(() => {
    if (!estado.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { estado.current = null; return; }
    Flip.from(estado.current, { duration: 0.45, ease: 'power2.inOut', absolute: true, stagger: 0.02,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.3 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.95, duration: 0.2 }) });
    estado.current = null;
  });
}

export function Contadores({ todos, filtro, setFiltro }: { todos: SaudeSensor[]; filtro: FiltroEstado; setFiltro: (f: FiltroEstado) => void }) {
  const c = (f: FiltroEstado) => todos.filter((x) => casa(x, f)).length;
  const itens: { f: FiltroEstado; r: string; i: string; pe: string }[] = [
    { f: 'todos', r: 'Todos', i: 'sensors', pe: `${todos.length} cadastrados` },
    { f: 'aovivo', r: 'Ao vivo', i: 'wifi', pe: 'enviando no ritmo normal' },
    { f: 'atrasado', r: 'Atrasados', i: 'schedule', pe: 'mais de 2× o intervalo' },
    { f: 'semsinal', r: 'Sem sinal', i: 'wifi_off', pe: 'mais de 3 envios perdidos' },
    { f: 'problema', r: 'Precisam de atenção', i: 'build', pe: 'diagnóstico com aviso' },
  ];
  return (
    <div className="hp-se-cont" role="group" aria-label="Filtrar por estado">
      {itens.map((x) => (
        <button key={x.f} type="button" aria-pressed={filtro === x.f} data-f={x.f} onClick={() => setFiltro(x.f)}>
          <span className="hp-se-cont-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
          <strong>{c(x.f)}</strong><small>{x.pe}</small>
        </button>
      ))}
    </div>
  );
}

// ---------- A: console de frota ----------
export function Console({ lista, aoAbrir, filtro }: Comum) {
  const ref = useRef<HTMLDivElement>(null);
  useFlip(filtro + lista.length, ref);
  const vis = lista.filter((x) => casa(x, filtro));
  return (
    <div className="hp-se-grade" ref={ref}>
      {vis.length === 0 ? <p className="hp-se-vazio">Nenhum sensor neste estado.</p> : null}
      {vis.map((x) => {
        const u = x.leituras[0];
        return (
          <button key={x.s.id} type="button" data-flip-id={x.s.id} className="hp-se-cartao" data-c={x.conexao} onClick={() => aoAbrir(x)} aria-label={`Abrir ${x.s.codigo}`}>
            <span className="hp-se-cartao-topo"><Estado x={x} />{x.diags.some((d) => d.tipo === 'erro') ? <span className="hp-ic hp-se-aviso" data-t="erro" aria-hidden="true">error</span> : x.diags.some((d) => d.tipo === 'atencao') ? <span className="hp-ic hp-se-aviso" aria-hidden="true">warning</span> : null}</span>
            <span className="hp-se-cartao-quem"><b>{nomeLote(x)}</b><small>{x.fazenda}{x.produtor && x.produtor !== x.fazenda ? ` · ${x.produtor}` : ''}</small></span>
            <span className="hp-se-vals">
              <span><span className="hp-ic" aria-hidden="true">thermostat</span>{u ? `${n1(u.temperatura)} °C` : '—'}</span>
              <span><span className="hp-ic" aria-hidden="true">humidity_percentage</span>{u ? `${n1(u.umidade)} %` : '—'}</span>
            </span>
            <span className="hp-se-disp"><small>Últimos {LIMITES.dias} dias</small><Barras x={x} /><em>{x.disponibilidade}%</em></span>
            <span className="hp-se-cartao-pe"><code>{x.s.codigo}</code><span>{(x.s.total_leituras ?? x.leituras.length).toLocaleString('pt-BR')} leituras</span>{x.intervaloMin ? <span>a cada ~{Math.round(x.intervaloMin)} min</span> : null}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- painel de detalhe (comum) ----------
export function Detalhe({ x, aoFechar, aoEditar, aoExcluir, aoSimular, simulando, simMsg }: {
  x: SaudeSensor | null; aoFechar: () => void; aoEditar: (s: Sensor) => void; aoExcluir: (s: Sensor) => void;
  aoSimular: (codigo: string) => void; simulando: boolean; simMsg: string;
}) {
  return (
    <Gaveta aberta={!!x} titulo={x ? `Sensor ${x.s.codigo}` : 'Sensor'} aoFechar={aoFechar} largura={620}
      rodape={x ? <><Botao variante="perigo" icone="delete" onClick={() => aoExcluir(x.s)}>Remover</Botao><Botao variante="secundario" icone="edit" onClick={() => aoEditar(x.s)}>Editar</Botao></> : null}>
      {x ? (
        <div className="hp-se-det">
          <div className="hp-se-det-topo">
            <span className="hp-se-det-ic" data-c={x.conexao}><span className="hp-ic" aria-hidden="true">memory</span></span>
            <span><b>{nomeLote(x)}</b><small>{x.fazenda}{x.produtor && x.produtor !== x.fazenda ? ` · ${x.produtor}` : ''}</small><Estado x={x} /></span>
            {x.lote ? <Link to={`/lotes/${x.lote.id}`} className="hp-se-det-link">Abrir lote<span className="hp-ic" aria-hidden="true">arrow_forward</span></Link> : null}
          </div>
          <div className="hp-se-det-nums">
            <span><small>Temperatura</small><strong>{x.leituras[0] ? `${n1(x.leituras[0].temperatura)} °C` : '—'}</strong></span>
            <span><small>Umidade</small><strong>{x.leituras[0] ? `${n1(x.leituras[0].umidade)} %` : '—'}</strong></span>
            <span><small>Última leitura</small><strong>{quando(x.minDesde)}</strong></span>
            <span><small>Intervalo normal</small><strong>{x.intervaloMin ? `~${Math.round(x.intervaloMin)} min` : '—'}</strong></span>
          </div>
          <section><h3>Diagnóstico</h3>
            <ul className="hp-se-diag">{x.diags.map((d) => <li key={d.texto} data-t={d.tipo}><span className="hp-ic" aria-hidden="true">{d.icone}</span>{d.texto}</li>)}</ul>
          </section>
          <section><h3>Disponibilidade · {x.disponibilidade}% nos últimos {LIMITES.dias} dias</h3>
            <Barras x={x} grandes />
            <span className="hp-se-linha-esc"><em>{LIMITES.dias} dias atrás</em><em>cada barra = {LIMITES.blocoH} h · cinza = nenhuma leitura</em><em>agora</em></span>
          </section>
          <section><h3>Últimas leituras</h3>
            <ul className="hp-se-ult">{x.leituras.slice(0, 8).map((l) => <li key={l.id}><span>{new Date(l.data_hora).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><b>{n1(l.temperatura)} °C</b><b>{n1(l.umidade)} %</b></li>)}
              {x.leituras.length === 0 ? <li className="hp-se-vazio">Nenhuma leitura ainda.</li> : null}</ul>
          </section>
          <section className="hp-se-teste"><h3>Testar envio</h3>
            <p>Envia uma leitura simulada com o código deste sensor, como se o ESP-32 tivesse mandado.</p>
            <Botao tamanho="p" variante="primario" icone="bolt" carregando={simulando} onClick={() => aoSimular(x.s.codigo)}>Simular leitura agora</Botao>
            {simMsg ? <small>{simMsg}</small> : null}
            <code>POST /api/sensores/leitura {'{ "codigo": "'}{x.s.codigo}{'", "temperatura": 28.5, "umidade": 65 }'}</code>
          </section>
          <section><h3>Ficha técnica (ESP-32 + DHT22)</h3>
            <dl className="hp-se-ficha">
              <div><dt>Precisão</dt><dd>±0,5 °C · ±2 % UR (máx. ±5 %)</dd></div>
              <div><dt>Faixa</dt><dd>−40 a 80 °C · 0 a 100 % UR</dd></div>
              <div><dt>Intervalo mínimo</dt><dd>1 leitura a cada 2 s</dd></div>
              <div><dt>Alcance Wi-Fi</dt><dd>até ~300 m em campo aberto</dd></div>
            </dl>
            <small className="hp-se-fonte">Fontes: datasheet AM2302/DHT22 (Adafruit); teste de alcance do ESP32, SBrT 2022. Para mais distância: ESP-NOW (~150 m com ~100 % de entrega) ou LoRa (km).</small>
          </section>
        </div>
      ) : null}
    </Gaveta>
  );
}

// ---------- formulário (gaveta) ----------
export function FormSensor({ aberta, editando, codigo, setCodigo, loteId, setLoteId, status, setStatus, lotes, erro, salvando, aoFechar, aoSalvar }: {
  aberta: boolean; editando: Sensor | null; codigo: string; setCodigo: (v: string) => void; loteId: number | ''; setLoteId: (v: number) => void;
  status: string; setStatus: (v: string) => void; lotes: Lote[]; erro: string; salvando: boolean; aoFechar: () => void; aoSalvar: () => void;
}) {
  return (
    <Gaveta aberta={aberta} titulo={editando ? `Editar ${editando.codigo}` : 'Novo sensor ESP-32'} aoFechar={aoFechar} largura={480}
      rodape={<><Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" icone="check" carregando={salvando} onClick={aoSalvar}>{editando ? 'Salvar alterações' : 'Cadastrar sensor'}</Botao></>}>
      <form className="hp-se-form" noValidate onSubmit={(e) => { e.preventDefault(); aoSalvar(); }}>
        {erro ? <div role="alert" className="hp-se-form-erro">{erro}</div> : null}
        <label><span>Código ou MAC do ESP-32</span><input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Ex.: ESP32-01 ou 24:6F:28:A1:B2:C3" /><small>Precisa ser igual ao código configurado no firmware.</small></label>
        <label><span>Lote onde está instalado</span>
          <Selecao altura={42} value={String(loteId)} onChange={(v) => setLoteId(Number(v))} placeholder="Escolha o lote"
            opcoes={lotes.map((l) => ({ value: String(l.id), label: `${l.nome || l.codigo} · ${l.propriedade}${l.cultura ? ` · ${l.cultura}` : ''}` }))} />
        </label>
        <div className="hp-se-form-st" role="radiogroup" aria-label="Situação">
          {[['ATIVO', 'Ativo', 'Enviando leituras', 'sensors'], ['MANUTENCAO', 'Manutenção', 'Temporariamente parado', 'build'], ['INATIVO', 'Inativo', 'Desligado do campo', 'block']].map(([v, r, d, i]) => (
            <button key={v} type="button" role="radio" aria-checked={status === v} onClick={() => setStatus(v)} style={{ '--c': v === 'ATIVO' ? 'var(--hp-selo-verde)' : v === 'MANUTENCAO' ? 'var(--hp-selo-ambar)' : 'var(--hp-text-3)' } as CSSProperties}>
              <span className="hp-ic" aria-hidden="true">{i}</span><b>{r}</b><small>{d}</small>
            </button>
          ))}
        </div>
        <button type="submit" hidden />
      </form>
    </Gaveta>
  );
}
