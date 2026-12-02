// Detalhe da propriedade: mapa interativo (satélite/ruas) com a área desenhada, painel flutuante com o resumo,
// ocupação por cultura, lotes com link para o detalhe do lote, previsão do tempo e dados de localização.
// O técnico desenha no mapa o contorno real da fazenda e a área de plantio de cada lote.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { buscarClimaRegiao } from '@/lib/clima';
import { listLotes, listPropriedades, listSensores, readApiError, salvarContornoLote, salvarContornoPropriedade, salvarPosicaoSensor, type Clima, type Lote, type Ponto, type Propriedade, type Sensor } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { areaHa, contornoOk, perimetroM, pontoDentro, pontosFora } from '@/lib/geo';
import Animado from '@/components/ui/Animado';
import MapaPropriedade, { type Camadas, type Edicao, type Posicionar } from '@/components/MapaPropriedade';
import LimiteErro from '@/components/ui/LimiteErro';
import { dentroDoBrasil } from '@/components/mapaCamadas';
import { montarFazendas, num } from './propriedades/PropriedadesCorpo';
import './propriedades/propriedades.css';
import './propriedades/detalhe.css';

const ha = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`;
const CORES = ['var(--hp-accent)', 'var(--hp-selo-azul)', 'var(--hp-selo-ambar)', 'var(--hp-selo-verm)', '#7b6aa6', '#4f8f8f'];
const diaSemana = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' }).replace('.', '');
const campos = (n: number) => Math.round(n / 0.714); // 1 campo de futebol ≈ 0,714 ha
const quando = (iso: string) => { const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} dias`; };
/** on-line = leitura nas últimas 2 h; alerta = tem alerta pendente */
const estadoSensor = (s: Sensor) => ((s.alertas_pendentes_count ?? 0) > 0 ? 'alerta' : s.ultima_leitura_em && Date.now() - new Date(s.ultima_leitura_em).getTime() < 2 * 3600e3 ? 'ok' : 'off');
const rotuloEstado = (s: Sensor) => ({ alerta: 'Com alerta', ok: 'On-line', off: 'Sem leitura recente' }[estadoSensor(s)]);
const CORES_MAPA = ['#6fbf8c', '#5aa0e0', '#e0a85a', '#d9736b', '#9b8ad6', '#4fb0b0'];
const temDesenho = (c?: Ponto[] | null): c is Ponto[] => (c?.length ?? 0) >= 3;
const ha2 = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ha`;
/** desenho em andamento: o que está sendo desenhado e os passos para desfazer */
type Desenho = { tipo: 'propriedade' | 'lote'; id: number; nome: string; cor: string; areaCad: number; original: Ponto[] | null; pontos: Ponto[]; historico: Ponto[][] };

export default function PropriedadeDetalhePage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [props, setProps] = useState<Propriedade[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [clima, setClima] = useState<Clima[]>([]);
  const [sensoresTodos, setSensoresTodos] = useState<Sensor[]>([]);
  const [camadas, setCamadas] = useState<Camadas>({ lotes: true, sensores: true, alcance: true });
  const [alcance, setAlcance] = useState(100);
  const [sensorAtivo, setSensorAtivoRaw] = useState<number | null>(null);
  /** sensor sendo posicionado no mapa: ponto novo (ainda não salvo) */
  const [posicao, setPosicao] = useState<{ sensorId: number; ponto: Ponto | null } | null>(null);
  // trocar de sensor (ou fechar o painel) cancela uma marcação de posição em andamento
  const setSensorAtivo = useCallback((v: number | null) => { setSensorAtivoRaw(v); setPosicao(null); }, []);
  const [erro, setErro] = useState('');
  const [correcao] = useState('');
  const [carregando, setCarregando] = useState(true);
  const { isTecnico } = useAuth();
  const [desenho, setDesenho] = useState<Desenho | null>(null);
  const [usarArea, setUsarArea] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, l] = await Promise.all([listPropriedades(), listLotes().catch(() => [] as Lote[])]);
        setProps(Array.isArray(p) ? p : []); setLotes(Array.isArray(l) ? l : []);
      } catch (e) { setErro(readApiError(e).message || 'Falha ao carregar a propriedade.'); }
      finally { setCarregando(false); }
    })();
    listSensores().then((x) => setSensoresTodos(Array.isArray(x) ? x : [])).catch(() => undefined);
  }, [id]);

  const f = useMemo(() => montarFazendas(props, lotes).find((x) => String(x.p.id) === id), [props, lotes, id]);
  // previsão real do Open-Meteo no ponto da fazenda (a mesma do Dashboard). Antes lia uma tabela antiga
  // que só tinha dados de exemplo, e a tela dizia "Sem previsão cadastrada".
  const latC = f ? num(f.p.latitude) : NaN, lonC = f ? num(f.p.longitude) : NaN;
  useEffect(() => {
    if (!dentroDoBrasil(latC, lonC)) return;
    let vivo = true;
    buscarClimaRegiao(latC, lonC)
      .then((r) => { if (vivo) setClima(r.dias.map((d, k) => ({ id: k, data_previsao: d.data, temperatura_max: d.temp_max, temperatura_min: d.temp_min, chance_chuva_percentual: d.chance_chuva }) as Clima)); })
      .catch(() => undefined);
    return () => { vivo = false; };
  }, [latC, lonC]);
  const sensores = useMemo(() => (f ? sensoresTodos.filter((x) => f.lotes.some((l) => l.id === x.lote_id)) : []), [f, sensoresTodos]);
  const lotesMapa = useMemo(() => (f ? f.lotes.map((l, k) => ({ id: l.id, nome: l.nome || l.codigo, cultura: l.cultura, areaHa: Number(l.area_ha || l.area || 0), cor: CORES_MAPA[k % 6], alertas: l.alertas_ativos_count ?? 0, contorno: l.contorno })) : []), [f]);
  const sensoresMapa = useMemo(() => sensores.map((x) => ({ id: x.id, codigo: x.codigo, loteId: x.lote_id, online: estadoSensor(x) !== 'off', alerta: estadoSensor(x) === 'alerta', legenda: `${rotuloEstado(x)}${x.ultima_temperatura != null ? ` · ${Number(x.ultima_temperatura).toFixed(1)} °C` : ''}`, ponto: x.latitude != null && x.longitude != null ? ([Number(x.latitude), Number(x.longitude)] as Ponto) : null })), [sensores]);
  const sAtivo = sensores.find((x) => x.id === sensorAtivo) ?? null;

  const mudarPontos = useCallback((p: Ponto[]) => setDesenho((d) => (d ? { ...d, historico: [...d.historico, d.pontos].slice(-100), pontos: p } : d)), []);
  const mudarPosicao = useCallback((p: Ponto) => setPosicao((x) => (x ? { ...x, ponto: p } : x)), []);
  const posicionar = useMemo<Posicionar | null>(() => (posicao ? { sensorId: posicao.sensorId, ponto: posicao.ponto, aoMudar: mudarPosicao } : null), [posicao, mudarPosicao]);

  const salvarPosicao = async (voltarAoCentro = false) => {
    if (!posicao) return;
    const ponto = voltarAoCentro ? null : posicao.ponto;
    if (!voltarAoCentro && !ponto) { setAviso({ tipo: 'erro', texto: 'Clique no mapa onde o kit está instalado.' }); return; }
    setSalvando(true); setAviso(null);
    try {
      const novo = await salvarPosicaoSensor(posicao.sensorId, ponto);
      setSensoresTodos((ss) => ss.map((x) => (x.id === novo.id ? { ...x, ...novo } : x)));
      setAviso({ tipo: 'ok', texto: voltarAoCentro ? `${novo.codigo} voltou para o centro do lote.` : novo.dentro_do_lote === false ? `Posição de ${novo.codigo} salva, mas fora da área desenhada do lote.` : `Posição de ${novo.codigo} salva.` });
      setPosicao(null);
    } catch (e) { setAviso({ tipo: 'erro', texto: readApiError(e).message || 'Não foi possível salvar a posição.' }); }
    finally { setSalvando(false); }
  };

  const edicao = useMemo<Edicao | null>(() => (desenho ? { pontos: desenho.pontos, cor: desenho.cor, aoMudar: mudarPontos, idLote: desenho.tipo === 'lote' ? desenho.id : undefined } : null), [desenho, mudarPontos]);

  const comecar = (tipo: Desenho['tipo'], id: number) => {
    if (!f) return;
    const l = f.lotes.find((x) => x.id === id);
    const original = (tipo === 'propriedade' ? f.p.contorno : l?.contorno) ?? null;
    setDesenho({
      tipo, id, original, pontos: original ? [...original] : [], historico: [],
      nome: tipo === 'propriedade' ? f.p.nome : l?.nome || l?.codigo || 'Lote',
      cor: tipo === 'propriedade' ? '#ffffff' : lotesMapa.find((x) => x.id === id)?.cor ?? '#6fbf8c',
      areaCad: tipo === 'propriedade' ? Number(f.p.area_total || 0) : Number(l?.area_ha || l?.area || 0),
    });
    setSensorAtivo(null); setPosicao(null); setAviso(null); setUsarArea(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const salvar = async (apagar = false) => {
    if (!desenho) return;
    const pontos = apagar ? null : desenho.pontos;
    if (!apagar && !contornoOk(pontos)) { setAviso({ tipo: 'erro', texto: 'Marque pelo menos 3 pontos para fechar o desenho.' }); return; }
    if (apagar && !window.confirm(`Apagar o desenho de ${desenho.nome}? O mapa volta ao esquema.`)) return;
    setSalvando(true); setAviso(null);
    try {
      if (desenho.tipo === 'propriedade') {
        const p = await salvarContornoPropriedade(desenho.id, pontos, !apagar && usarArea);
        setProps((ps) => ps.map((x) => (x.id === p.id ? { ...x, ...p } : x)));
      } else {
        const l = await salvarContornoLote(desenho.id, pontos, !apagar && usarArea);
        setLotes((ls) => ls.map((x) => (x.id === l.id ? { ...x, ...l } : x)));
      }
      setAviso({ tipo: 'ok', texto: apagar ? `Desenho de ${desenho.nome} apagado.` : `Desenho de ${desenho.nome} salvo.` });
      setDesenho(null);
    } catch (e) { setAviso({ tipo: 'erro', texto: readApiError(e).message || 'Não foi possível salvar o desenho.' }); }
    finally { setSalvando(false); }
  };

  if (carregando) return <div style={{ padding: 24, fontSize: 14, color: 'var(--hp-text-2)' }}>Carregando propriedade...</div>;
  if (erro || !f) return <div style={{ padding: 16, background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: 12 }}>{erro || 'Propriedade não encontrada.'} <Link to="/cadastros/propriedades">Voltar</Link></div>;

  const total = Number(f.p.area_total || 0);
  const latF = num(f.p.latitude), lonF = num(f.p.longitude);
  const foraDoBrasil = !dentroDoBrasil(latF, lonF);
  const pct = total ? Math.min(100, (f.plantada / total) * 100) : 0;
  const porCultura = Object.entries(f.lotes.reduce<Record<string, number>>((a, l) => { const c = l.cultura && l.cultura !== 'Não definida' ? l.cultura : 'Sem cultura'; a[c] = (a[c] ?? 0) + Number(l.area_ha || l.area || 0); return a; }, {})).sort((a, b) => b[1] - a[1]);
  const prox = [...clima].sort((a, b) => a.data_previsao.localeCompare(b.data_previsao)).slice(0, 5);
  const raioM = Math.sqrt((total * 10000) / Math.PI);

  return (
    <Animado>
      <div className="hp-pd-voltar"><button type="button" onClick={() => nav('/cadastros/propriedades')}><span className="hp-ic" aria-hidden="true">arrow_back</span>Propriedades</button></div>

      {foraDoBrasil || correcao ? (
        <div className="hp-pd-coord" role="status">
          <span className="hp-ic" aria-hidden="true">{foraDoBrasil ? 'wrong_location' : 'check_circle'}</span>
          <span>{correcao || <>As coordenadas desta fazenda (<b>{Number.isFinite(latF) ? latF.toFixed(4) : '—'}, {Number.isFinite(lonF) ? lonF.toFixed(4) : '—'}</b>) ficam fora do Brasil ou estão vazias. Latitude e longitude podem ter sido trocadas. Marque a sede no mapa pelo CEP ou pelo nome do lugar.</>}</span>
          {foraDoBrasil ? <button type="button" onClick={() => nav(`/cadastros/propriedades?editar=${f.p.id}`)}><span className="hp-ic" aria-hidden="true">edit_location_alt</span>Marcar o local certo no mapa</button> : null}
        </div>
      ) : null}

      <section className="hp-pd-hero" aria-label="Mapa da propriedade com lotes e sensores">
        <LimiteErro titulo="Não foi possível carregar o mapa." altura="100%"><MapaPropriedade lat={num(f.p.latitude)} lon={num(f.p.longitude)} areaHa={total} nome={f.p.nome} contorno={f.p.contorno} lotes={lotesMapa} sensores={sensoresMapa}
          camadas={camadas} alcanceM={alcance} sensorAtivo={sensorAtivo} aoEscolherSensor={setSensorAtivo} edicao={edicao} posicionar={posicionar} folgaEsquerda={window.innerWidth > 767 ? 380 : 0} /></LimiteErro>
        <div className="hp-pd-painel">
          {desenho ? (
            <PainelDesenho desenho={desenho} contornoFazenda={f.p.contorno} outrosLotes={f.lotes.filter((l) => l.id !== desenho.id).map((l) => l.contorno)}
              usarArea={usarArea} setUsarArea={setUsarArea} salvando={salvando} erro={aviso?.tipo === 'erro' ? aviso.texto : ''}
              desfazer={() => setDesenho((d) => (d && d.historico.length ? { ...d, pontos: d.historico[d.historico.length - 1], historico: d.historico.slice(0, -1) } : d))}
              limpar={() => mudarPontos([])} apagar={() => salvar(true)} cancelar={() => { setDesenho(null); setAviso(null); }} salvar={() => salvar()} />
          ) : sAtivo ? (
            <>
              <button type="button" className="hp-pd-painel-voltar" onClick={() => { setSensorAtivo(null); setPosicao(null); setAviso(null); }}><span className="hp-ic" aria-hidden="true">arrow_back</span>{f.p.nome}</button>
              <span className="hp-pd-tag" data-estado={estadoSensor(sAtivo)}><span className="hp-ic" aria-hidden="true">sensors</span>{rotuloEstado(sAtivo)}</span>
              <h1 className="hp-pd-mono">{sAtivo.codigo}</h1>
              <p>Lote: <b>{sAtivo.lote_nome || f.lotes.find((l) => l.id === sAtivo.lote_id)?.nome || `#${sAtivo.lote_id}`}</b></p>
              <div className="hp-pd-painel-num">
                <span><strong>{sAtivo.ultima_temperatura != null ? `${Number(sAtivo.ultima_temperatura).toFixed(1)} °C` : '—'}</strong><small>temperatura</small></span>
                <span><strong>{sAtivo.ultima_umidade != null ? `${Number(sAtivo.ultima_umidade).toFixed(0)} %` : '—'}</strong><small>umidade do ar</small></span>
              </div>
              <dl className="hp-pd-sensor-dados">
                <div><dt>Última leitura</dt><dd>{sAtivo.ultima_leitura_em ? quando(sAtivo.ultima_leitura_em) : 'nunca enviou'}</dd></div>
                <div><dt>Leituras recebidas</dt><dd>{(sAtivo.total_leituras ?? 0).toLocaleString('pt-BR')}</dd></div>
                <div><dt>Alertas pendentes</dt><dd>{sAtivo.alertas_pendentes_count ?? 0}</dd></div>
                <div><dt>Raio de alcance</dt><dd>{alcance} m · cobre ≈ {ha(Math.PI * alcance * alcance / 10000)}</dd></div>
              </dl>
              {posicao?.sensorId === sAtivo.id ? (() => {
                const loteS = f.lotes.find((l) => l.id === sAtivo.lote_id);
                const dentro = posicao.ponto && temDesenho(loteS?.contorno) ? pontoDentro(posicao.ponto, loteS.contorno) : null;
                return (
                  <div className="hp-pd-ed">
                    <ol className="hp-pd-ed-passos">
                      <li>Clique no mapa no ponto exato onde o kit está instalado.</li>
                      <li>Se precisar, arraste o pino para ajustar.</li>
                    </ol>
                    <small className="hp-pd-ed-info">{posicao.ponto ? `Ponto: ${posicao.ponto[0].toFixed(6)}, ${posicao.ponto[1].toFixed(6)}` : 'Nenhum ponto marcado ainda.'}</small>
                    {dentro === false ? <p className="hp-pd-ed-alerta" role="status"><span className="hp-ic" aria-hidden="true">warning</span>O ponto ficou fora da área desenhada do {loteS?.nome || 'lote'}.</p> : null}
                    {dentro === true ? <p className="hp-pd-ed-ok" role="status"><span className="hp-ic" aria-hidden="true">check_circle</span>Dentro da área do {loteS?.nome || 'lote'}.</p> : null}
                    {!temDesenho(loteS?.contorno) ? <p className="hp-pd-ed-dica"><span className="hp-ic" aria-hidden="true">info</span>Desenhe a área do lote para conferir se o sensor fica dentro dela.</p> : null}
                    {aviso?.tipo === 'erro' ? <p className="hp-pd-ed-alerta" role="alert"><span className="hp-ic" aria-hidden="true">error</span>{aviso.texto}</p> : null}
                    {sAtivo.latitude != null ? <div className="hp-pd-ed-ferr"><button type="button" onClick={() => salvarPosicao(true)} disabled={salvando}><span className="hp-ic" aria-hidden="true">center_focus_strong</span>Voltar ao centro do lote</button></div> : null}
                    <div className="hp-pd-ed-acoes">
                      <button type="button" onClick={() => { setPosicao(null); setAviso(null); }} disabled={salvando}>Cancelar</button>
                      <button type="button" className="hp-pd-ed-salvar" onClick={() => salvarPosicao()} disabled={salvando || !posicao.ponto}>{salvando ? 'Salvando...' : 'Salvar posição'}</button>
                    </div>
                  </div>
                );
              })() : (
                <>
                  {aviso?.tipo === 'ok' ? <p className="hp-pd-ed-ok" role="status"><span className="hp-ic" aria-hidden="true">check_circle</span>{aviso.texto}</p> : null}
                  <p className="hp-pd-sensor-pos"><span className="hp-ic" aria-hidden="true">{sAtivo.latitude != null ? 'my_location' : 'location_searching'}</span>{sAtivo.latitude != null ? 'Posição marcada no mapa pelo técnico.' : 'Posição aproximada: aparece no centro do lote.'}</p>
                  {isTecnico ? (
                    <div className="hp-pd-desenhar">
                      <button type="button" onClick={() => { setAviso(null); setPosicao({ sensorId: sAtivo.id, ponto: sAtivo.latitude != null && sAtivo.longitude != null ? [Number(sAtivo.latitude), Number(sAtivo.longitude)] : null }); }}>
                        <span className="hp-ic" aria-hidden="true">pin_drop</span>{sAtivo.latitude != null ? 'Mover no mapa' : 'Marcar posição no mapa'}
                      </button>
                    </div>
                  ) : null}
                  <div className="hp-pd-painel-acoes">
                    <Link to={`/lotes/${sAtivo.lote_id}`}><span className="hp-ic" aria-hidden="true">potted_plant</span>Abrir o lote</Link>
                    <Link to="/leituras"><span className="hp-ic" aria-hidden="true">monitoring</span>Leituras</Link>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <span className="hp-pd-tag"><span className="hp-ic" aria-hidden="true">location_on</span>{f.p.municipio}</span>
              <h1>{f.p.nome}</h1>
              {f.p.produtor ? <p>Produtor: <b>{f.p.produtor}</b></p> : null}
              <div className="hp-pd-painel-num">
                <span><strong>{ha(total)}</strong><small>área total · ≈ {campos(total)} campos de futebol</small></span>
                <span><strong>{Math.round(pct)}%</strong><small>em lotes ({ha(f.plantada)})</small></span>
              </div>
              <div className="hp-pd-anel"><i><b data-gsap="faixa" style={{ width: `${pct}%` }} /></i><small>{ha(Math.max(0, total - f.plantada))} livres para novos lotes</small></div>
              <div className="hp-pd-cobertura">
                <span><strong>{sensores.length}</strong><small>sensores</small></span>
                <span><strong>{sensores.filter((s) => estadoSensor(s) === 'ok').length}</strong><small>on-line</small></span>
                <span><strong>{total ? Math.min(100, Math.round(((sensores.length * Math.PI * alcance * alcance) / 10000 / total) * 100)) : 0}%</strong><small>área coberta*</small></span>
              </div>
              {aviso?.tipo === 'ok' ? <p className="hp-pd-ed-ok" role="status"><span className="hp-ic" aria-hidden="true">check_circle</span>{aviso.texto}</p> : null}
              {isTecnico ? (
                <div className="hp-pd-desenhar">
                  <button type="button" onClick={() => comecar('propriedade', f.p.id)}><span className="hp-ic" aria-hidden="true">{temDesenho(f.p.contorno) ? 'edit' : 'draw'}</span>{temDesenho(f.p.contorno) ? 'Editar contorno da propriedade' : 'Desenhar contorno da propriedade'}</button>
                  {f.lotes.length ? <small>Para a área de plantio, use “Desenhar área” na lista de lotes abaixo.</small> : null}
                </div>
              ) : null}
              <p className="hp-pd-dica"><span className="hp-ic" aria-hidden="true">touch_app</span>Clique num sensor no mapa para ver a leitura dele.</p>
            </>
          )}
          {!desenho ? (
            <small className="hp-pd-nota">
              {temDesenho(f.p.contorno) || f.lotes.some((l) => temDesenho(l.contorno))
                ? `Contorno desenhado no mapa${f.lotes.some((l) => !temDesenho(l.contorno)) ? ` · ${f.lotes.filter((l) => !temDesenho(l.contorno)).length} lote(s) ainda sem área desenhada` : ''}. Os sensores aparecem no centro do lote.`
                : `Divisão dos lotes ilustrativa: ainda não há contorno desenhado.${isTecnico ? ' Desenhe o formato real da fazenda acima.' : ' Um técnico pode desenhar o formato real.'} O centro da fazenda é real.`}
            </small>
          ) : null}
        </div>
        <div className="hp-pd-barra" role="group" aria-label="Mostrar no mapa" hidden={!!desenho || !!posicao}>
          {([['lotes', 'Lotes', 'grid_view'], ['sensores', 'Sensores', 'sensors'], ['alcance', 'Alcance', 'wifi_tethering']] as const).map(([k, r, i]) => (
            <button key={k} type="button" aria-pressed={camadas[k]} onClick={() => setCamadas((c) => ({ ...c, [k]: !c[k] }))}><span className="hp-ic" aria-hidden="true">{i}</span>{r}</button>
          ))}
          <i aria-hidden="true" />
          <label><span className="hp-ic" aria-hidden="true">settings_input_antenna</span>
            <select value={alcance} onChange={(e) => setAlcance(Number(e.target.value))} aria-label="Alcance do sinal">
              <option value={50}>50 m · Wi-Fi com obstáculos</option>
              <option value={100}>100 m · Wi-Fi ESP32</option>
              <option value={300}>300 m · antena externa</option>
              <option value={1000}>1 km · LoRa</option>
            </select>
          </label>
        </div>
      </section>

      <section className="hp-pr-kpis" aria-label="Números da propriedade">
        {[
          { i: 'grid_view', tom: 'verde', r: 'Lotes', v: String(f.lotes.length), pe: `${porCultura.length} cultura(s)` },
          { i: 'sensors', tom: 'azul', r: 'Sensores', v: String(f.sensores), pe: f.lotes.length ? `${(f.sensores / f.lotes.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} por lote` : 'sem lotes' },
          { i: 'warning', tom: f.alertas ? 'ambar' : 'verde', r: 'Alertas ativos', v: String(f.alertas), pe: f.alertas ? 'veja em Alertas' : 'nenhum no momento' },
          { i: 'straighten', tom: 'verde', r: 'Raio equivalente', v: `${Math.round(raioM).toLocaleString('pt-BR')} m`, pe: 'círculo com a mesma área' },
        ].map((x) => (
          <div key={x.r} className="hp-pr-kpi" data-tom={x.tom}>
            <span className="hp-pr-kpi-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
            <strong>{x.v}</strong><span className="hp-pr-kpi-pe">{x.pe}</span>
          </div>
        ))}
      </section>

      <div className="hp-pd-grade">
        <section className="hp-pd-card" aria-label="Ocupação por cultura">
          <header><h2>Ocupação por cultura</h2><small>área dos lotes</small></header>
          <div className="hp-pd-barra-uso">
            {porCultura.map(([c, a], k) => <i key={c} data-gsap="faixa" style={{ width: `${total ? (a / total) * 100 : 0}%`, background: CORES[k % CORES.length] }} title={`${c}: ${ha(a)}`} />)}
          </div>
          <ul className="hp-pd-legenda">
            {porCultura.map(([c, a], k) => <li key={c}><i style={{ background: CORES[k % CORES.length] }} /><b>{c}</b><span>{ha(a)}</span><em>{total ? Math.round((a / total) * 100) : 0}%</em></li>)}
            <li><i className="livre" /><b>Área livre</b><span>{ha(Math.max(0, total - f.plantada))}</span><em>{Math.round(100 - pct)}%</em></li>
          </ul>
        </section>

        <section className="hp-pd-card" aria-label="Previsão do tempo">
          <header><h2>Previsão do tempo</h2><small>{f.p.municipio} · Open-Meteo</small></header>
          {prox.length === 0 ? <p className="hp-pr-vazio">Previsão indisponível no momento (sem conexão com o Open-Meteo ou coordenadas inválidas).</p> : (
            <ul className="hp-pd-clima">{prox.map((c) => (
              <li key={c.id}>
                <small>{diaSemana(c.data_previsao)}</small>
                <span className="hp-ic" aria-hidden="true">{c.chance_chuva_percentual >= 60 ? 'rainy' : c.chance_chuva_percentual >= 30 ? 'partly_cloudy_day' : 'sunny'}</span>
                <b>{Math.round(c.temperatura_max)}°</b><em>{Math.round(c.temperatura_min)}°</em>
                <span className="hp-pd-chuva"><span className="hp-ic" aria-hidden="true">water_drop</span>{c.chance_chuva_percentual}%</span>
              </li>
            ))}</ul>
          )}
        </section>
      </div>

      <section className="hp-pd-card" aria-label="Lotes da propriedade">
        <header><h2>Lotes desta propriedade</h2><small>clique para abrir o lote</small></header>
        {f.lotes.length === 0 ? <p className="hp-pr-vazio">Nenhum lote cadastrado aqui ainda.</p> : (
          <ul className="hp-pd-lotes">{f.lotes.map((l) => {
            const a = Number(l.area_ha || l.area || 0);
            return (
              <li key={l.id}>
                <Link to={`/lotes/${l.id}`}>
                  <span className="hp-pd-lote-ic"><span className="hp-ic" aria-hidden="true">potted_plant</span></span>
                  <span className="hp-pd-lote-txt"><b>{l.nome || l.codigo}</b><small>{l.cultura}{l.variedade ? ` · ${l.variedade}` : ''}</small></span>
                  <span className="hp-pd-lote-area"><i><b data-gsap="faixa" style={{ width: `${total ? (a / total) * 100 : 0}%` }} /></i><em>{ha(a)}</em></span>
                  <span className="hp-pd-lote-leit">{l.ultima_temperatura != null ? `${Number(l.ultima_temperatura).toFixed(1)} °C · ${Number(l.ultima_umidade ?? 0).toFixed(0)} %` : 'sem leitura'}</span>
                  {(l.alertas_ativos_count ?? 0) > 0 ? <span className="hp-selo hp-selo--verm">{l.alertas_ativos_count} alerta(s)</span> : <span className="hp-selo hp-selo--verde">Normal</span>}
                  <span className="hp-ic hp-pd-seta" aria-hidden="true">chevron_right</span>
                </Link>
                {isTecnico ? (
                  <button type="button" className="hp-pd-lote-desenhar" onClick={() => comecar('lote', l.id)} aria-label={`${temDesenho(l.contorno) ? 'Editar' : 'Desenhar'} a área do ${l.nome || l.codigo} no mapa`}>
                    <span className="hp-ic" aria-hidden="true">{temDesenho(l.contorno) ? 'edit' : 'draw'}</span>{temDesenho(l.contorno) ? 'Editar área' : 'Desenhar área'}
                  </button>
                ) : null}
              </li>
            );
          })}</ul>
        )}
      </section>

      <section className="hp-pd-card" aria-label="Sensores da propriedade">
        <header><h2>Sensores da propriedade</h2><small>clique para localizar no mapa</small></header>
        {sensores.length === 0 ? <p className="hp-pr-vazio">Nenhum sensor instalado nos lotes desta propriedade.</p> : (
          <ul className="hp-pd-sensores">{sensores.map((x) => (
            <li key={x.id}>
              <button type="button" aria-pressed={sensorAtivo === x.id} onClick={() => { setSensorAtivo(x.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                <span className="hp-pd-sensor-led" data-estado={estadoSensor(x)} />
                <span className="hp-pd-sensor-txt"><b>{x.codigo}</b><small>{x.lote_nome || f.lotes.find((l) => l.id === x.lote_id)?.nome}</small></span>
                <span className="hp-pd-sensor-val">{x.ultima_temperatura != null ? `${Number(x.ultima_temperatura).toFixed(1)} °C · ${Number(x.ultima_umidade ?? 0).toFixed(0)} %` : '—'}</span>
                <small>{x.ultima_leitura_em ? quando(x.ultima_leitura_em) : 'sem leitura'}{x.latitude != null ? ' · ponto marcado' : ''}</small>
                <span className="hp-ic" aria-hidden="true">my_location</span>
              </button>
            </li>
          ))}</ul>
        )}
      </section>

      <section className="hp-pd-card hp-pd-local" aria-label="Localização">
        <header><h2>Localização</h2><small>coordenadas cadastradas</small></header>
        <dl>
          <div><dt>Latitude</dt><dd>{Number.isFinite(num(f.p.latitude)) ? num(f.p.latitude).toFixed(5) : '—'}</dd></div>
          <div><dt>Longitude</dt><dd>{Number.isFinite(num(f.p.longitude)) ? num(f.p.longitude).toFixed(5) : '—'}</dd></div>
          <div><dt>Município</dt><dd>{f.p.municipio}</dd></div>
          <div><dt>Área cadastrada</dt><dd>{ha(total)} · {(total / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km²</dd></div>
          {temDesenho(f.p.contorno) ? <div><dt>Área desenhada</dt><dd>{ha2(areaHa(f.p.contorno))} · perímetro {Math.round(perimetroM(f.p.contorno)).toLocaleString('pt-BR')} m</dd></div> : null}
        </dl>
      </section>
    </Animado>
  );
}

/** painel lateral enquanto o técnico desenha: passos, área ao vivo, conferências e botões */
function PainelDesenho({ desenho, contornoFazenda, outrosLotes, usarArea, setUsarArea, salvando, erro, desfazer, limpar, apagar, cancelar, salvar }: {
  desenho: Desenho; contornoFazenda?: Ponto[] | null; outrosLotes: (Ponto[] | null | undefined)[]; usarArea: boolean; setUsarArea: (v: boolean) => void;
  salvando: boolean; erro: string; desfazer: () => void; limpar: () => void; apagar: () => void; cancelar: () => void; salvar: () => void;
}) {
  const ehLote = desenho.tipo === 'lote';
  const a = areaHa(desenho.pontos);
  const pronto = contornoOk(desenho.pontos);
  const fora = ehLote ? pontosFora(desenho.pontos, contornoFazenda) : 0;
  const limite = ehLote && temDesenho(contornoFazenda) ? areaHa(contornoFazenda) : null;
  const ocupado = outrosLotes.filter(temDesenho).reduce((s, c) => s + areaHa(c), 0) + a;
  const dif = pronto && desenho.areaCad ? Math.round(((a - desenho.areaCad) / desenho.areaCad) * 100) : null;
  return (
    <div className="hp-pd-ed">
      <span className="hp-pd-tag"><span className="hp-ic" aria-hidden="true">draw</span>{ehLote ? 'Área de plantio do lote' : 'Contorno da propriedade'}</span>
      <h1>{desenho.nome}</h1>
      <ol className="hp-pd-ed-passos">
        <li>Clique no mapa em cada canto {ehLote ? 'do talhão' : 'da fazenda'}, na ordem. Com o desenho fechado, o clique cria um ponto no lado mais perto.</li>
        <li>Arraste um ponto para ajustar. Clique nele para tirar.</li>
        <li>Arraste o <b>+</b> no meio de um lado para seguir curvas.</li>
      </ol>
      <div className="hp-pd-painel-num">
        <span><strong>{pronto ? ha2(a) : '—'}</strong><small>área desenhada · {desenho.pontos.length} ponto(s)</small></span>
        <span><strong>{ha2(desenho.areaCad)}</strong><small>área cadastrada{dif != null ? ` · desenho ${dif >= 0 ? '+' : ''}${dif}%` : ''}</small></span>
      </div>
      {pronto ? <small className="hp-pd-ed-info">Perímetro de {Math.round(perimetroM(desenho.pontos)).toLocaleString('pt-BR')} m{limite ? ` · os lotes desenhados ocupam ${Math.round((ocupado / limite) * 100)}% da fazenda` : ''}</small> : null}
      {fora > 0 ? <p className="hp-pd-ed-alerta" role="status"><span className="hp-ic" aria-hidden="true">warning</span>{fora} ponto(s) ficaram fora do contorno da propriedade.</p> : null}
      {ehLote && !temDesenho(contornoFazenda) ? <p className="hp-pd-ed-dica"><span className="hp-ic" aria-hidden="true">info</span>Desenhe antes o contorno da propriedade para conferir se o lote fica dentro dela.</p> : null}
      <label className="hp-pd-ed-check"><input type="checkbox" checked={usarArea} onChange={(e) => setUsarArea(e.target.checked)} disabled={!pronto} />Usar a área desenhada{pronto ? ` (${ha2(a)})` : ''} como área cadastrada</label>
      {erro ? <p className="hp-pd-ed-alerta" role="alert"><span className="hp-ic" aria-hidden="true">error</span>{erro}</p> : null}
      <div className="hp-pd-ed-ferr">
        <button type="button" onClick={desfazer} disabled={!desenho.historico.length}><span className="hp-ic" aria-hidden="true">undo</span>Desfazer</button>
        <button type="button" onClick={limpar} disabled={!desenho.pontos.length}><span className="hp-ic" aria-hidden="true">delete_sweep</span>Limpar</button>
        {desenho.original ? <button type="button" onClick={apagar} disabled={salvando}><span className="hp-ic" aria-hidden="true">delete</span>Apagar</button> : null}
      </div>
      <div className="hp-pd-ed-acoes">
        <button type="button" onClick={cancelar} disabled={salvando}>Cancelar</button>
        <button type="button" className="hp-pd-ed-salvar" onClick={salvar} disabled={salvando || !pronto}>{salvando ? 'Salvando...' : 'Salvar desenho'}</button>
      </div>
    </div>
  );
}
