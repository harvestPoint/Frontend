// Mapa da propriedade (Leaflet).
// - Com contorno desenhado pelo técnico: mostra o formato real da fazenda e a área de plantio de cada lote.
// - Sem contorno: esquema calculado (quadrado com a área cadastrada dividido em talhões proporcionais),
//   só o centro da fazenda é coordenada real.
// - Modo edição: o técnico clica no mapa para pôr pontos, arrasta para ajustar, clica no ponto para tirar
//   e arrasta o "+" do meio de um lado para criar um ponto novo.
// - Sensores: no ponto marcado pelo técnico; sem ele, no centro do lote desenhado (ou no talhão do esquema).
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapaFazenda.css';
import { criarMapa, SeletorCamada, type ControleCamadas } from './mapaCamadas';
import type { Ponto } from '@/lib/api';
import { areaHa, centro } from '@/lib/geo';

export type LoteMapa = { id: number; nome: string; cultura: string; areaHa: number; cor: string; alertas: number; contorno?: Ponto[] | null };
/** ponto = posição marcada pelo técnico (sem ela o sensor aparece no centro do lote) */
export type SensorMapa = { id: number; codigo: string; loteId: number; online: boolean; alerta: boolean; legenda: string; ponto?: Ponto | null };
/** sensor sendo posicionado: clique no mapa ou arraste o pino para mudar o ponto */
export type Posicionar = { sensorId: number; ponto: Ponto | null; aoMudar: (p: Ponto) => void };
export type Camadas = { lotes: boolean; sensores: boolean; alcance: boolean };
/** desenho em andamento: pontos, cor da linha e o que fica de fundo para referência */
export type Edicao = { pontos: Ponto[]; cor: string; aoMudar: (p: Ponto[]) => void; idLote?: number };

const M_LAT = 111320; // metros por grau de latitude
const esc = (s: string) => s.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!));
const haTxt = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`;
type Ret = { x: number; y: number; w: number; h: number }; // metros, a partir do canto noroeste
type Peca = { id: number | 'livre'; area: number };

/** divide o retângulo em pedaços proporcionais às áreas (bissecção alternada, como um "treemap") */
function dividir(pecas: Peca[], r: Ret, saida: Map<Peca['id'], Ret>) {
  if (!pecas.length) return;
  if (pecas.length === 1) { saida.set(pecas[0].id, r); return; }
  const total = pecas.reduce((a, p) => a + p.area, 0) || 1;
  let acum = 0, corte = 1;
  for (let k = 0; k < pecas.length - 1; k++) { acum += pecas[k].area; corte = k + 1; if (acum >= total / 2) break; }
  const a = pecas.slice(0, corte), b = pecas.slice(corte);
  const fa = a.reduce((s, p) => s + p.area, 0) / total;
  if (r.w >= r.h) { dividir(a, { ...r, w: r.w * fa }, saida); dividir(b, { ...r, x: r.x + r.w * fa, w: r.w * (1 - fa) }, saida); }
  else { dividir(a, { ...r, h: r.h * fa }, saida); dividir(b, { ...r, y: r.y + r.h * fa, h: r.h * (1 - fa) }, saida); }
}

/** posições de n sensores em grade pequena em volta de um ponto (passo em metros) */
function espalhar(c: Ponto, n: number, passo: number): Ponto[] {
  const cols = Math.ceil(Math.sqrt(n));
  const mLon = M_LAT * Math.cos((c[0] * Math.PI) / 180);
  return Array.from({ length: n }, (_, k) => {
    const dx = ((k % cols) - (cols - 1) / 2) * passo, dy = (Math.floor(k / cols) - (Math.ceil(n / cols) - 1) / 2) * passo;
    return [c[0] - dy / M_LAT, c[1] + dx / mLon] as Ponto;
  });
}

export default function MapaPropriedade({ lat, lon, areaHa: areaCad, nome, contorno, lotes, sensores, camadas, alcanceM, sensorAtivo, aoEscolherSensor, edicao, posicionar, folgaEsquerda = 0 }: {
  lat: number; lon: number; areaHa: number; nome: string; contorno?: Ponto[] | null; lotes: LoteMapa[]; sensores: SensorMapa[]; camadas: Camadas; alcanceM: number;
  sensorAtivo: number | null; aoEscolherSensor: (id: number | null) => void; edicao?: Edicao | null; posicionar?: Posicionar | null; folgaEsquerda?: number;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const grupo = useRef<L.FeatureGroup | null>(null);
  const grupoEd = useRef<L.FeatureGroup | null>(null);
  const edRef = useRef<Edicao | null | undefined>(edicao);
  edRef.current = edicao;
  const posRef = useRef<Posicionar | null | undefined>(posicionar);
  posRef.current = posicionar;
  const [controle, setControle] = useState<ControleCamadas | null>(null);
  const valido = Number.isFinite(lat) && Number.isFinite(lon);
  const lado = Math.sqrt(Math.max(areaCad, 0.1) * 10000); // lado do quadrado com a mesma área (m)
  const real = (contorno?.length ?? 0) >= 3 || lotes.some((l) => (l.contorno?.length ?? 0) >= 3);
  const editando = !!edicao;
  const marcando = !!posicionar;

  useEffect(() => {
    if (!caixa.current || mapa.current) return;
    const { m, controle: c, encerrar } = criarMapa(caixa.current, valido ? [lat, lon] : [-9.39, -40.5], valido ? 15 : 9);
    grupo.current = L.featureGroup().addTo(m);
    grupoEd.current = L.featureGroup().addTo(m);
    // clique no mapa durante a edição: até fechar o desenho o ponto vai para o fim; com o desenho fechado
    // ele entra no lado mais perto do clique (assim o contorno não se cruza)
    m.on('click', (e: L.LeafletMouseEvent) => {
      const novo: Ponto = [Number(e.latlng.lat.toFixed(7)), Number(e.latlng.lng.toFixed(7))];
      // posicionando um sensor: o clique leva o pino para o ponto clicado
      if (posRef.current) { posRef.current.aoMudar(novo); return; }
      const ed = edRef.current;
      if (!ed) return;
      if (ed.pontos.length < 3) { ed.aoMudar([...ed.pontos, novo]); return; }
      const px = ed.pontos.map((p) => m.latLngToLayerPoint(p));
      const c = m.latLngToLayerPoint(e.latlng);
      let melhor = 0, menor = Infinity;
      px.forEach((a, i) => {
        const d = L.LineUtil.pointToSegmentDistance(c, a, px[(i + 1) % px.length]);
        if (d < menor) { menor = d; melhor = i; }
      });
      const n = [...ed.pontos];
      n.splice(melhor + 1, 0, novo);
      ed.aoMudar(n);
    });
    mapa.current = m;
    setControle(c);
    return () => { encerrar(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // enquadra o que existe de real (contorno da fazenda ou dos lotes) ou o quadrado do esquema
  useEffect(() => {
    const m = mapa.current;
    if (!m || !valido) return;
    const formas = [contorno, ...lotes.map((l) => l.contorno)].filter((c): c is Ponto[] => (c?.length ?? 0) >= 3);
    try {
      const marcados = sensores.map((x) => x.ponto).filter((p): p is Ponto => !!p);
      if (formas.length) m.fitBounds(L.latLngBounds([...formas.flat(), ...marcados]), { animate: false, paddingTopLeft: [folgaEsquerda + 40, 96], paddingBottomRight: [70, 80] });
      else m.fitBounds(L.latLng(lat, lon).toBounds(lado * 1.9), { animate: false, paddingTopLeft: [folgaEsquerda, 0] });
    } catch { m.setView([lat, lon], 15); }
    // enquadra só ao abrir, ao trocar de fazenda ou ao salvar um desenho (não a cada ponto)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lon, lado, folgaEsquerda, valido, JSON.stringify(contorno), lotes.map((l) => l.contorno?.length ?? 0).join(), sensores.filter((x) => x.ponto).length]);

  useEffect(() => { if (caixa.current) caixa.current.dataset.editando = editando ? '1' : ''; }, [editando]);

  // desenho normal (fazenda, lotes, sensores); na edição vira fundo apagado para referência
  useEffect(() => {
    const g = grupo.current;
    if (!g || !valido) return;
    g.clearLayers();
    const fundo = editando;
    const posSensor = new Map<number, Ponto>();

    if (real) {
      if (contorno && contorno.length >= 3) {
        L.polygon(contorno, { color: '#ffffff', weight: 2.5, opacity: fundo ? 0.7 : 0.95, fill: true, fillColor: '#ffffff', fillOpacity: 0.04, dashArray: '10 6', interactive: false }).addTo(g);
        const topo = contorno.reduce((a, p) => (p[0] > a[0] ? p : a), contorno[0]);
        if (!fundo) L.marker(topo, { icon: L.divIcon({ className: 'hp-rotulo-faz', html: `<span>${esc(nome)} · ${haTxt(areaHa(contorno))}</span>`, iconSize: [0, 0] }), interactive: false }).addTo(g);
      }
      const semDesenho: LoteMapa[] = [];
      lotes.forEach((l) => {
        if (!l.contorno || l.contorno.length < 3) { semDesenho.push(l); return; }
        if (fundo && edicao?.idLote === l.id) return; // o lote em edição aparece só no desenho novo
        if (camadas.lotes || fundo) {
          const pol = L.polygon(l.contorno, { color: l.cor, weight: 2, opacity: fundo ? 0.55 : 1, fillColor: l.cor, fillOpacity: fundo ? 0.12 : 0.28, lineJoin: 'round', interactive: !fundo });
          if (!fundo) pol.bindTooltip(`<b>${esc(l.nome)}</b><br>${esc(l.cultura)} · ${haTxt(areaHa(l.contorno))} desenhados${l.alertas ? `<br>⚠ ${l.alertas} alerta(s)` : ''}`, { sticky: true, className: 'hp-mapa-dica' });
          pol.addTo(g);
          if (!fundo) L.marker(centro(l.contorno), { icon: L.divIcon({ className: 'hp-rotulo-lote hp-rotulo-lote--centro', html: `<span style="--cor:${l.cor}">${esc(l.nome)}</span>`, iconSize: [0, 0] }), interactive: false }).addTo(g);
        }
        const ss = sensores.filter((s) => s.loteId === l.id);
        espalhar(centro(l.contorno), ss.length, 18).forEach((p, k) => posSensor.set(ss[k].id, p));
      });
      // lotes ainda sem desenho: sensores juntos perto do centro da fazenda
      const base = contorno && contorno.length >= 3 ? centro(contorno) : ([lat, lon] as Ponto);
      const resto = sensores.filter((s) => semDesenho.some((l) => l.id === s.loteId));
      espalhar(base, resto.length, 22).forEach((p, k) => posSensor.set(resto[k].id, p));
    } else if (!fundo) {
      // o esquema não aparece durante o desenho (atrapalharia ver o terreno real)
      const mLon = M_LAT * Math.cos((lat * Math.PI) / 180);
      const pt = (x: number, y: number): Ponto => [lat + (lado / 2 - y) / M_LAT, lon + (x - lado / 2) / mLon]; // x leste, y sul
      const retPts = (r: Ret, folga = 0): Ponto[] => [pt(r.x + folga, r.y + folga), pt(r.x + r.w - folga, r.y + folga), pt(r.x + r.w - folga, r.y + r.h - folga), pt(r.x + folga, r.y + r.h - folga)];

      // terreno da fazenda (esquema)
      L.polygon(retPts({ x: 0, y: 0, w: lado, h: lado }), { color: '#ffffff', weight: 2.5, opacity: fundo ? 0.5 : 0.95, fill: false, dashArray: '10 6', interactive: false }).addTo(g);
      if (!fundo) L.marker(pt(lado / 2, 0), { icon: L.divIcon({ className: 'hp-rotulo-faz', html: `<span>${esc(nome)} · ${areaCad.toLocaleString('pt-BR')} ha</span>`, iconSize: [0, 0] }), interactive: false }).addTo(g);

      const usados = lotes.reduce((a, l) => a + Math.max(l.areaHa, 0), 0);
      const pecas: Peca[] = [...lotes].sort((a, b) => b.areaHa - a.areaHa).map((l) => ({ id: l.id, area: Math.max(l.areaHa, areaCad * 0.01) }));
      if (areaCad - usados > areaCad * 0.02) pecas.push({ id: 'livre', area: areaCad - usados });
      const rets = new Map<Peca['id'], Ret>();
      dividir(pecas, { x: 0, y: 0, w: lado, h: lado }, rets);
      const folga = Math.max(3, lado * 0.012); // corredor entre talhões
      const livre = rets.get('livre');
      if (!fundo && livre && camadas.lotes) {
        L.polygon(retPts(livre, folga), { color: '#ffffff', weight: 1, opacity: 0.6, dashArray: '3 5', fillColor: '#ffffff', fillOpacity: 0.06 })
          .bindTooltip(`<b>Área livre</b><br>${haTxt(areaCad - usados)}`, { sticky: true, className: 'hp-mapa-dica' }).addTo(g);
      }
      lotes.forEach((l) => {
        const r = rets.get(l.id);
        if (!r) return;
        if (!fundo && camadas.lotes) {
          L.polygon(retPts(r, folga), { color: l.cor, weight: 2, opacity: 1, fillColor: l.cor, fillOpacity: 0.28, lineJoin: 'round' })
            .bindTooltip(`<b>${esc(l.nome)}</b><br>${esc(l.cultura)} · ${l.areaHa.toLocaleString('pt-BR')} ha${l.alertas ? `<br>⚠ ${l.alertas} alerta(s)` : ''}`, { sticky: true, className: 'hp-mapa-dica' })
            .addTo(g);
          L.marker(pt(r.x + folga + 6, r.y + folga + 6), { icon: L.divIcon({ className: 'hp-rotulo-lote', html: `<span style="--cor:${l.cor}">${esc(l.nome)}</span>`, iconSize: [0, 0] }), interactive: false }).addTo(g);
        }
        const ss = sensores.filter((s) => s.loteId === l.id);
        const cols = Math.ceil(Math.sqrt(ss.length)), linhas = Math.ceil(ss.length / cols);
        ss.forEach((s, k) => posSensor.set(s.id, pt(r.x + (r.w * ((k % cols) + 0.5)) / cols, r.y + (r.h * (Math.floor(k / cols) + 0.5)) / linhas)));
      });
    }

    if (fundo) return; // na edição os sensores saem da frente
    sensores.forEach((s) => {
      const movendo = posicionar?.sensorId === s.id;
      // ordem: ponto que está sendo marcado agora > ponto salvo > centro do lote
      const pos = (movendo && posicionar?.ponto) || s.ponto || posSensor.get(s.id);
      if (!pos) return;
      const ativo = sensorAtivo === s.id || movendo;
      if (camadas.alcance || movendo) {
        L.circle(pos, { radius: alcanceM, color: s.online ? '#8ad0ff' : '#f2f2f2', weight: ativo ? 2.5 : 1.5, opacity: 0.95, fillColor: s.online ? '#5ab4ff' : '#ffffff', fillOpacity: ativo ? 0.24 : 0.12, dashArray: s.online ? undefined : '4 5', interactive: false }).addTo(g);
      }
      if (camadas.sensores || movendo) {
        const html = `<span class="hp-sensor-pino" data-estado="${s.alerta ? 'alerta' : s.online ? 'ok' : 'off'}" data-ativo="${ativo ? 1 : 0}"${movendo ? ' data-movendo="1"' : ''}><i></i></span>`;
        const mk = L.marker(pos, { icon: L.divIcon({ className: 'hp-sensor-ic', html, iconSize: [30, 30], iconAnchor: [15, 15] }), title: s.codigo, zIndexOffset: ativo ? 1000 : 0, draggable: movendo, opacity: marcando && !movendo ? 0.45 : 1 });
        if (!movendo) mk.bindTooltip(`<b>${esc(s.codigo)}</b><br>${esc(s.legenda)}${s.ponto ? '' : '<br><i>posição aproximada (centro do lote)</i>'}`, { direction: 'top', offset: [0, -14], className: 'hp-mapa-dica' });
        if (movendo) mk.on('dragend', () => { const ll = mk.getLatLng(); posicionar?.aoMudar([Number(ll.lat.toFixed(7)), Number(ll.lng.toFixed(7))]); });
        else mk.on('click', (e) => { L.DomEvent.stopPropagation(e); if (!marcando) aoEscolherSensor(ativo ? null : s.id); });
        mk.addTo(g);
      }
    });
  }, [lat, lon, lado, areaCad, nome, contorno, real, lotes, sensores, camadas, alcanceM, sensorAtivo, aoEscolherSensor, valido, editando, edicao?.idLote, posicionar, marcando]);

  useEffect(() => { if (caixa.current) caixa.current.dataset.marcando = marcando ? '1' : ''; }, [marcando]);

  // desenho em edição: polígono, pontos arrastáveis e "+" no meio de cada lado
  useEffect(() => {
    const g = grupoEd.current;
    if (!g) return;
    g.clearLayers();
    if (!edicao) return;
    const { pontos, cor, aoMudar } = edicao;
    if (pontos.length >= 3) L.polygon(pontos, { color: cor, weight: 3, fillColor: cor, fillOpacity: 0.22, interactive: false }).addTo(g);
    else if (pontos.length === 2) L.polyline(pontos, { color: cor, weight: 3, dashArray: '6 6', interactive: false }).addTo(g);

    const icone = (tipo: 'ponto' | 'meio', primeiro = false) => L.divIcon({ className: 'hp-ed-ic', html: `<span class="hp-ed-${tipo}"${primeiro ? ' data-primeiro="1"' : ''} style="--cor:${cor}">${tipo === 'meio' ? '+' : ''}</span>`, iconSize: tipo === 'meio' ? [18, 18] : [16, 16], iconAnchor: tipo === 'meio' ? [9, 9] : [8, 8] });
    const fixa = (ll: L.LatLng): Ponto => [Number(ll.lat.toFixed(7)), Number(ll.lng.toFixed(7))];

    if (pontos.length >= 2) {
      pontos.forEach((p, i) => {
        if (pontos.length < 3 && i === pontos.length - 1) return;
        const q = pontos[(i + 1) % pontos.length];
        const meio = L.marker([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], { icon: icone('meio'), draggable: true, title: 'Arraste ou clique para criar um ponto aqui', zIndexOffset: 500 });
        meio.on('click', (e) => { L.DomEvent.stopPropagation(e); const n = [...pontos]; n.splice(i + 1, 0, fixa(meio.getLatLng())); aoMudar(n); });
        meio.on('dragend', () => { const n = [...pontos]; n.splice(i + 1, 0, fixa(meio.getLatLng())); aoMudar(n); });
        meio.addTo(g);
      });
    }
    pontos.forEach((p, i) => {
      const mk = L.marker(p, { icon: icone('ponto', i === 0), draggable: true, title: 'Arraste para ajustar · clique para tirar o ponto', zIndexOffset: 1000, keyboard: true });
      mk.on('click', (e) => { L.DomEvent.stopPropagation(e); aoMudar(pontos.filter((_, k) => k !== i)); });
      mk.on('dragend', () => { const n = [...pontos]; n[i] = fixa(mk.getLatLng()); aoMudar(n); });
      mk.addTo(g);
    });
  }, [edicao]);

  return (
    <div className="hp-mapa-caixa">
      <div ref={caixa} className="hp-mapa" style={{ height: '100%' }} role="region" aria-label={`Mapa da propriedade ${nome} com lotes e sensores`} />
      <SeletorCamada controle={controle} />
    </div>
  );
}
