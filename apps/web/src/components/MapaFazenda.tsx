// Mapa geral das fazendas (Leaflet): satélite para áreas rurais/remotas (Sentinel-2 + Esri), relevo ou ruas.
// Cada fazenda aparece com um marcador e o contorno do terreno (quadrado com a mesma área cadastrada).
// Só exibe; nenhum dado é enviado aos serviços de mapa além do pedido das imagens.
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapaFazenda.css';
import { criarMapa, SeletorCamada, type ControleCamadas } from './mapaCamadas';

export type PontoFazenda = { id: number; nome: string; lat: number; lon: number; areaHa: number; destaque?: boolean; legenda?: string };
const M_LAT = 111320;
const lado = (ha: number) => Math.sqrt(Math.max(ha, 0.1) * 10000);
function terreno(p: PontoFazenda): L.LatLngBoundsExpression {
  const meio = lado(p.areaHa) / 2, dLat = meio / M_LAT, dLon = meio / (M_LAT * Math.cos((p.lat * Math.PI) / 180));
  return [[p.lat - dLat, p.lon - dLon], [p.lat + dLat, p.lon + dLon]];
}

export default function MapaFazenda({ pontos, altura = 420, aoClicar, folgaEsquerda = 0 }: { pontos: PontoFazenda[]; altura?: number | string; aoClicar?: (id: number) => void; folgaEsquerda?: number }) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const grupo = useRef<L.FeatureGroup | null>(null);
  const clique = useRef(aoClicar);
  clique.current = aoClicar;
  const [controle, setControle] = useState<ControleCamadas | null>(null);
  const validos = pontos.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon) && !(p.lat === 0 && p.lon === 0));
  const chave = validos.map((p) => `${p.id}:${p.lat}:${p.lon}:${p.areaHa}`).join('|');

  useEffect(() => {
    if (!caixa.current || mapa.current) return;
    const ini = validos[0];
    const { m, controle: c, encerrar } = criarMapa(caixa.current, ini ? [ini.lat, ini.lon] : [-9.39, -40.5], ini ? 12 : 9);
    grupo.current = L.featureGroup().addTo(m);
    mapa.current = m;
    setControle(c);
    return () => { encerrar(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = mapa.current, g = grupo.current;
    if (!m || !g) return;
    g.clearLayers();
    validos.forEach((p) => {
      L.rectangle(terreno(p), { color: '#ffffff', weight: 2, opacity: 0.9, fillColor: '#6fbf8c', fillOpacity: p.destaque ? 0.22 : 0.14, dashArray: p.destaque ? undefined : '8 6', interactive: false }).addTo(g);
      const icone = L.divIcon({ className: 'hp-mapa-pino', html: `<span data-destaque="${p.destaque ? 1 : 0}"></span>`, iconSize: [26, 26], iconAnchor: [13, 13] });
      const mk = L.marker([p.lat, p.lon], { icon: icone, title: p.nome }).addTo(g);
      mk.bindTooltip(`<b>${p.nome.replace(/</g, '&lt;')}</b><br>${p.legenda ?? `${p.areaHa.toLocaleString('pt-BR')} ha`}`, { direction: 'top', offset: [0, -14], className: 'hp-mapa-dica' });
      mk.on('click', () => clique.current?.(p.id));
    });
    // enquadra pelos próprios pontos (não pelas camadas, que podem ainda não ter sido desenhadas)
    try {
      const op = { animate: false, paddingTopLeft: [folgaEsquerda, 0] as [number, number], maxZoom: 16 };
      if (validos.length) {
        const b = L.latLngBounds([]);
        validos.forEach((p) => b.extend(terreno(p) as L.LatLngBoundsLiteral));
        m.fitBounds(b.pad(validos.length > 1 ? 0.2 : 0.8), op);
      } else m.setView([-9.39, -40.5], 9);
    } catch { m.setView([-9.39, -40.5], 9); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, folgaEsquerda]);

  return (
    <div className="hp-mapa-caixa" style={{ height: altura }}>
      <div ref={caixa} className="hp-mapa" style={{ height: '100%' }} role="region" aria-label="Mapa das propriedades" />
      <SeletorCamada controle={controle} />
    </div>
  );
}
