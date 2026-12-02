// Propriedades — mesmos dados e ações da base (nome, município, área, coordenadas; criar, editar, excluir),
// cruzados com os lotes já cadastrados para mostrar ocupação da área, culturas e alertas.
//   Mapa geral + cartões com foto de satélite; cada cartão abre a página de detalhes
// A foto de satélite vem do serviço público World Imagery (Esri), só para exibir; nada é enviado.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import MapaFazenda from '@/components/MapaFazenda';
import LimiteErro from '@/components/ui/LimiteErro';
import MapaEscolher from '@/components/MapaEscolher';
import { dentroDoBrasil } from '@/components/mapaCamadas';
import type { Lote, Propriedade } from '@/lib/api';
import Gaveta from '@/components/ui/Gaveta';
import Botao from '@/components/ui/Botao';
import '../produtores/produtores.css';
import './propriedades.css';

export type Fazenda = { p: Propriedade; lotes: Lote[]; plantada: number; culturas: string[]; alertas: number; sensores: number };
const ha = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`;
/** número a partir do cadastro; vazio/null vira NaN (antes virava 0 e a fazenda ia parar no meio do oceano) */
export const num = (v: unknown) => { if (v == null || String(v).trim() === '') return NaN; const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN; };
const coordOk = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

export function montarFazendas(ps: Propriedade[], lotes: Lote[]): Fazenda[] {
  return ps.map((p) => {
    const ls = lotes.filter((l) => l.propriedade_id === p.id || (l.propriedade_id == null && l.propriedade === p.nome));
    return {
      p, lotes: ls,
      plantada: ls.reduce((a, l) => a + Number(l.area_ha || l.area || 0), 0),
      culturas: Array.from(new Set(ls.map((l) => l.cultura).filter((c) => c && c !== 'Não definida'))),
      alertas: ls.reduce((a, l) => a + (l.alertas_ativos_count ?? 0), 0),
      sensores: ls.reduce((a, l) => a + (l.sensores_count ?? 0), 0),
    };
  });
}

/** foto de satélite em volta do ponto (raio ~ em graus) */
export function Satelite({ lat, lon, raio = 0.012, larg = 640, alt = 360, className = '' }: { lat: number; lon: number; raio?: number; larg?: number; alt?: number; className?: string }) {
  const [erro, setErro] = useState(false);
  if (!coordOk(lat, lon) || !dentroDoBrasil(lat, lon) || erro) return <div className={`hp-pp-sat hp-pp-sat--vazio ${className}`}><span className="hp-ic" aria-hidden="true">satellite_alt</span><small>{!coordOk(lat, lon) ? 'Sem coordenadas válidas' : !dentroDoBrasil(lat, lon) ? 'Coordenadas fora do Brasil · edite a propriedade' : 'Imagem indisponível'}</small></div>;
  const r2 = raio * (larg / alt);
  const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${lon - r2},${lat - raio},${lon + r2},${lat + raio}&bboxSR=4326&imageSR=3857&size=${larg},${alt}&format=jpg&f=image`;
  return (
    <div className={`hp-pp-sat ${className}`}>
      <img src={url} alt="" loading="lazy" onError={() => setErro(true)} />
      <span className="hp-pp-alvo" aria-hidden="true" />
      <small className="hp-pp-cred">Imagens © Esri</small>
    </div>
  );
}

function Ocupacao({ f }: { f: Fazenda }) {
  const total = Number(f.p.area_total || 0);
  const pct = total > 0 ? Math.min(100, (f.plantada / total) * 100) : 0;
  return (
    <div className="hp-pp-ocup" title={`${ha(f.plantada)} em lotes de ${ha(total)}`}>
      <span><small>Área em lotes</small><b>{Math.round(pct)}%</b></span>
      <i><b data-gsap="faixa" style={{ width: `${pct}%` }} /></i>
      <small>{ha(f.plantada)} de {ha(total)} · {ha(Math.max(0, total - f.plantada))} livres</small>
    </div>
  );
}
function Situacao({ f }: { f: Fazenda }) {
  return f.alertas > 0
    ? <span className="hp-selo hp-selo--verm"><span className="hp-ic" aria-hidden="true">warning</span>{f.alertas} alerta(s)</span>
    : <span className="hp-selo hp-selo--verde"><span className="hp-ic" aria-hidden="true">check_circle</span>Tudo certo</span>;
}

export function Indicadores({ fs }: { fs: Fazenda[] }) {
  const area = fs.reduce((a, f) => a + Number(f.p.area_total || 0), 0);
  const plantada = fs.reduce((a, f) => a + f.plantada, 0);
  const lotes = fs.reduce((a, f) => a + f.lotes.length, 0);
  const comAlerta = fs.filter((f) => f.alertas > 0).length;
  const itens = [
    { i: 'home_work', tom: 'verde', r: 'Propriedades', v: String(fs.length), pe: `${new Set(fs.map((f) => f.p.municipio)).size} município(s)` },
    { i: 'square_foot', tom: 'azul', r: 'Área total', v: ha(area), pe: `${area ? Math.round((plantada / area) * 100) : 0}% ocupada por lotes` },
    { i: 'grid_view', tom: 'verde', r: 'Lotes', v: String(lotes), pe: `${fs.reduce((a, f) => a + f.sensores, 0)} sensores instalados` },
    { i: 'warning', tom: comAlerta ? 'ambar' : 'verde', r: 'Com alerta ativo', v: String(comAlerta), pe: comAlerta ? 'propriedade(s) pedem atenção' : 'nenhuma no momento' },
  ];
  return (
    <section className="hp-pr-kpis" aria-label="Resumo das propriedades">
      {itens.map((x) => (
        <div key={x.r} className="hp-pr-kpi" data-tom={x.tom}>
          <span className="hp-pr-kpi-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
          <strong>{x.v}</strong><span className="hp-pr-kpi-pe">{x.pe}</span>
        </div>
      ))}
    </section>
  );
}

type Acoes = { aoEditar: (p: Propriedade) => void; aoExcluir: (p: Propriedade) => void };
function BotoesAcao({ p, aoEditar, aoExcluir }: { p: Propriedade } & Acoes) {
  return (
    <span className="hp-pr-acoes">
      <button type="button" onClick={() => aoEditar(p)} title="Editar" aria-label={`Editar ${p.nome}`}><span className="hp-ic" aria-hidden="true">edit</span></button>
      <button type="button" className="perigo" onClick={() => aoExcluir(p)} title="Excluir" aria-label={`Excluir ${p.nome}`}><span className="hp-ic" aria-hidden="true">delete</span></button>
    </span>
  );
}

/** mapa geral com todas as propriedades */
export function MapaGeral({ fs, aoAbrir }: { fs: Fazenda[]; aoAbrir: (id: number) => void }) {
  const pontos = fs.filter((f) => dentroDoBrasil(num(f.p.latitude), num(f.p.longitude))).map((f) => ({ id: f.p.id, nome: f.p.nome, lat: num(f.p.latitude), lon: num(f.p.longitude), areaHa: Number(f.p.area_total || 0), legenda: `${f.p.municipio} · ${ha(Number(f.p.area_total || 0))} · ${f.lotes.length} lotes` }));
  return (
    <section className="hp-pp-mapa-geral" aria-label="Mapa das propriedades">
      <LimiteErro titulo="Não foi possível carregar o mapa." altura={340}><MapaFazenda pontos={pontos} altura={340} aoClicar={aoAbrir} /></LimiteErro>
    </section>
  );
}

// ---------- cartões com satélite ----------
export function CartoesFazendas({ fs, ...a }: { fs: Fazenda[] } & Acoes) {
  if (!fs.length) return <p className="hp-pr-vazio">Nenhuma propriedade encontrada.</p>;
  return (
    <div className="hp-pp-cartoes">
      {fs.map((f) => (
        <article key={f.p.id} className="hp-pp-cartao">
          <Link to={`/cadastros/propriedades/${f.p.id}`} className="hp-pp-cartao-foto" aria-label={`Ver detalhes de ${f.p.nome}`}>
            <Satelite lat={num(f.p.latitude)} lon={num(f.p.longitude)} />
            <span className="hp-pp-ver"><span className="hp-ic" aria-hidden="true">open_in_full</span>Ver detalhes</span>
          </Link>
          <div className="hp-pp-corpo">
            <header><span><Link to={`/cadastros/propriedades/${f.p.id}`} className="hp-pp-nome">{f.p.nome}</Link><small><span className="hp-ic" aria-hidden="true">location_on</span>{f.p.municipio}{f.p.produtor ? ` · ${f.p.produtor}` : ''}</small></span><Situacao f={f} /></header>
            <Ocupacao f={f} />
            <div className="hp-pr-cult">{f.culturas.map((c) => <i key={c}>{c}</i>)}{!f.culturas.length ? <small>Sem lotes com cultura</small> : null}</div>
            <footer><span className="hp-pp-mini"><span><b>{f.lotes.length}</b> lotes</span><span><b>{f.sensores}</b> sensores</span></span><BotoesAcao p={f.p} {...a} /></footer>
          </div>
        </article>
      ))}
    </div>
  );
}

// ---------- formulário numa gaveta, com prévia de satélite ao vivo ----------
export type FormVals = { nome: string; municipio: string; area: string; latitude: string; longitude: string };
export function FormFazenda({ aberta, editando, vals, setVal, erro, salvando, aoFechar, aoSalvar }: {
  aberta: boolean; editando: Propriedade | null; vals: FormVals; setVal: (k: keyof FormVals, v: string) => void;
  erro: string; salvando: boolean; aoFechar: () => void; aoSalvar: () => void;
}) {
  const [geo, setGeo] = useState('');
  const lat = num(vals.latitude), lon = num(vals.longitude);
  const usarLocal = () => {
    if (!navigator.geolocation) { setGeo('Seu navegador não permite pegar a localização.'); return; }
    setGeo('Buscando sua localização...');
    navigator.geolocation.getCurrentPosition(
      (pos) => { setVal('latitude', pos.coords.latitude.toFixed(5)); setVal('longitude', pos.coords.longitude.toFixed(5)); setGeo('Localização preenchida.'); },
      () => setGeo('Não foi possível pegar a localização. Digite as coordenadas.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  return (
    <Gaveta aberta={aberta} titulo={editando ? `Editar ${editando.nome}` : 'Nova propriedade'} aoFechar={aoFechar} largura={520}
      rodape={<><Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" icone="check" carregando={salvando} onClick={aoSalvar}>{editando ? 'Salvar alterações' : 'Salvar propriedade'}</Botao></>}>
      <form className="hp-pp-form" noValidate onSubmit={(e) => { e.preventDefault(); aoSalvar(); }}>
        {erro ? <div role="alert" className="hp-pp-form-erro">{erro}</div> : null}
        <label><span>Nome da fazenda / propriedade</span><input value={vals.nome} onChange={(e) => setVal('nome', e.target.value)} placeholder="Ex.: Fazenda Boa Vista" /></label>
        <div className="hp-pp-form-2">
          <label><span>Município / UF</span><input value={vals.municipio} onChange={(e) => setVal('municipio', e.target.value)} /></label>
          <label><span>Área total (ha)</span><input type="number" step="0.1" value={vals.area} onChange={(e) => setVal('area', e.target.value)} /></label>
        </div>
        <div className="hp-pp-form-2">
          <label><span>Latitude</span><input inputMode="decimal" value={vals.latitude} onChange={(e) => setVal('latitude', e.target.value)} /></label>
          <label><span>Longitude</span><input inputMode="decimal" value={vals.longitude} onChange={(e) => setVal('longitude', e.target.value)} /></label>
        </div>
        <div className="hp-pp-form-geo"><Botao tamanho="p" variante="secundario" icone="my_location" onClick={usarLocal}>Usar minha localização</Botao>{geo ? <small>{geo}</small> : null}</div>
        <div className="hp-pp-form-previa"><span>Local exato da sede · busque pelo CEP ou pelo nome e marque no mapa</span>
          <LimiteErro titulo="Não foi possível carregar o mapa." altura={300}>
<MapaEscolher lat={lat} lon={lon} municipio={vals.municipio} aoMunicipio={(m) => setVal('municipio', m)} aoEscolher={(la, lo) => { setVal('latitude', la.toFixed(6)); setVal('longitude', lo.toFixed(6)); setGeo(''); }} />
          </LimiteErro>
        </div>
        <button type="submit" hidden />
      </form>
    </Gaveta>
  );
}
