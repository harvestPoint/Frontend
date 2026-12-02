// Camadas de mapa para áreas rurais e remotas de todo o Brasil + seletor no estilo do site.
// - Satélite: Sentinel-2 sem nuvens (EOX, país todo, até zoom 14) por baixo e Esri World Imagery em alta
//   resolução por cima. O Esri é pedido com blankTile=false: onde ele não tem imagem o pedaço fica
//   transparente e aparece o Sentinel-2, em vez do aviso cinza "Map data not yet available".
// Carregamento: o mapa já nasce no lugar certo (não baixa uma vista e depois pula), guarda pedaços em volta
// (keepBuffer) e recalcula o tamanho sempre que a caixa muda (ResizeObserver), evitando os buracos pretos.
// - Relevo (OpenTopoMap): relevo, rios e estradas de terra. Ruas (OpenStreetMap).
// - Nomes (Esri): cidades e divisas por cima.
import { useState } from 'react';
import L from 'leaflet';

const EOX = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg';
const EOX_ATRIB = 'Sentinel-2 cloudless 2024 · <a href="https://s2maps.eu" target="_blank" rel="noreferrer">s2maps.eu</a> by EOX';
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?blankTile=false';
const ESRI_ATRIB = 'Powered by Esri · Esri, Maxar, Earthstar Geographics';
// nomes de cidades e divisas da Esri (a camada só de nomes da CARTO passou a exigir chave e mostrava
// "API KEY REQUIRED" por cima do mapa)
const ROTULOS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const TOPO = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
const RUAS = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

export type Base = 'sat' | 'relevo' | 'ruas';
export type ControleCamadas = { trocar: (b: Base) => void; nomes: (ligado: boolean) => void };

/** cria o mapa já no lugar certo, com camadas, zoom, escala e ajuste automático de tamanho */
export function criarMapa(div: HTMLElement, centro: [number, number], zoom: number, opcoes: { rolagem?: boolean } = {}) {
  const m = L.map(div, { zoomControl: false, scrollWheelZoom: !!opcoes.rolagem, maxZoom: 19, zoomSnap: 0.5, attributionControl: false, center: centro, zoom });
  const controle = criarCamadas(m);
  L.control.attribution({ position: 'bottomright', prefix: false }).addTo(m);
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(m);
  L.control.scale({ imperial: false, position: 'bottomright', maxWidth: 90 }).addTo(m);
  if (!opcoes.rolagem) {
    m.on('click', () => m.scrollWheelZoom.enable()); // roda do mouse só depois de clicar no mapa
    m.on('mouseout', () => m.scrollWheelZoom.disable());
  }
  const obs = new ResizeObserver(() => m.invalidateSize({ pan: false }));
  obs.observe(div);
  return { m, controle, encerrar: () => { obs.disconnect(); m.remove(); } };
}

/** monta as camadas no mapa (sem o painel do Leaflet) e devolve o controle para o seletor do site */
export function criarCamadas(m: L.Map, inicial: Base = 'sat'): ControleCamadas {
  const op = { maxZoom: 19, keepBuffer: 4, updateWhenZooming: false, crossOrigin: true } as const;
  const bases: Record<Base, L.Layer> = {
    sat: L.layerGroup([
      L.tileLayer(EOX, { ...op, maxNativeZoom: 14, attribution: EOX_ATRIB }),
      L.tileLayer(ESRI, { ...op, maxNativeZoom: 18, attribution: ESRI_ATRIB }),
    ]),
    relevo: L.tileLayer(TOPO, { ...op, maxNativeZoom: 17, attribution: '© OpenTopoMap · © OpenStreetMap' }),
    ruas: L.tileLayer(RUAS, { ...op, maxNativeZoom: 19, attribution: '© OpenStreetMap' }),
  };
  const rotulos = L.tileLayer(ROTULOS, { ...op, maxNativeZoom: 18, attribution: ESRI_ATRIB, pane: 'shadowPane' });
  let atual: Base = inicial;
  bases[atual].addTo(m);
  rotulos.addTo(m);
  return {
    trocar: (b) => { if (b === atual) return; m.removeLayer(bases[atual]); bases[b].addTo(m); atual = b; rotulos.bringToFront?.(); },
    nomes: (ligado) => { if (ligado) rotulos.addTo(m); else m.removeLayer(rotulos); },
  };
}

const OPCOES: { v: Base; r: string; i: string }[] = [
  { v: 'sat', r: 'Satélite', i: 'satellite_alt' },
  { v: 'relevo', r: 'Relevo', i: 'landscape' },
  { v: 'ruas', r: 'Ruas', i: 'map' },
];

/** seletor de camada no estilo do site (botões sempre visíveis, sem abrir ao passar o mouse) */
export function SeletorCamada({ controle, compacto = false }: { controle: ControleCamadas | null; compacto?: boolean }) {
  const [base, setBase] = useState<Base>('sat');
  const [nomes, setNomes] = useState(true);
  if (!controle) return null;
  return (
    <div className="hp-mapa-seletor" data-compacto={compacto || undefined} role="group" aria-label="Tipo de mapa"
      onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onWheel={(e) => e.stopPropagation()}>
      {OPCOES.map((o) => (
        <button key={o.v} type="button" aria-pressed={base === o.v} title={o.r} onClick={() => { controle.trocar(o.v); setBase(o.v); }}>
          <span className="hp-ic" aria-hidden="true">{o.i}</span>{compacto ? null : o.r}
        </button>
      ))}
      <i aria-hidden="true" />
      <button type="button" aria-pressed={nomes} title="Nomes de cidades e divisas" onClick={() => { controle.nomes(!nomes); setNomes(!nomes); }}>
        <span className="hp-ic" aria-hidden="true">label</span>{compacto ? null : 'Nomes'}
      </button>
    </div>
  );
}

/** caixa aproximada do território brasileiro */
export function dentroDoBrasil(lat: number, lon: number) {
  return Number.isFinite(lat) && Number.isFinite(lon) && lat <= 5.6 && lat >= -34 && lon >= -74.2 && lon <= -28.6;
}

/** distância em linha reta (km) */
export function distanciaKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

export type Lugar = { lat: number; lon: number; nome: string };

/** busca coordenadas de um lugar (município, distrito, sítio) no OpenStreetMap (Nominatim), só no Brasil */
export async function buscarLugar(texto: string): Promise<Lugar[]> {
  const q = texto.trim();
  if (q.length < 3) return [];
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=br&limit=5&accept-language=pt-BR&q=${encodeURIComponent(q)}`;
  const r = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('Busca de lugar indisponível no momento.');
  const js = (await r.json()) as { lat: string; lon: string; display_name: string }[];
  return js.map((x) => ({ lat: Number(x.lat), lon: Number(x.lon), nome: x.display_name }));
}

/** CEP → endereço (ViaCEP) → coordenadas (Nominatim). CEP rural costuma valer para o município todo. */
export async function buscarCep(cep: string): Promise<{ municipio: string; endereco: string; lugar: Lugar | null }> {
  const d = cep.replace(/\D/g, '');
  if (d.length !== 8) throw new Error('CEP deve ter 8 números.');
  const r = await fetch(`https://viacep.com.br/ws/${d}/json/`, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('Serviço de CEP indisponível no momento.');
  const j = (await r.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
  if (j.erro || !j.localidade) throw new Error('CEP não encontrado.');
  const municipio = `${j.localidade} - ${j.uf}`;
  const endereco = [j.logradouro, j.bairro, municipio].filter(Boolean).join(', ');
  const tentativas = [[j.logradouro, j.localidade, j.uf].filter(Boolean).join(', '), `${j.localidade}, ${j.uf}`];
  for (const t of tentativas) {
    const [l] = await buscarLugar(t).catch(() => [] as Lugar[]);
    if (l) return { municipio, endereco, lugar: l };
  }
  return { municipio, endereco, lugar: null };
}
