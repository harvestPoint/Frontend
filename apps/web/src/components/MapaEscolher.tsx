// Mapa para escolher o local exato da sede da fazenda, pensado para áreas rurais e remotas:
// busca por CEP (ViaCEP) ou por município/distrito/sítio (OpenStreetMap), clique no mapa e pino arrastável.
// Avisa quando o ponto está fora do Brasil ou longe do município informado.
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './MapaFazenda.css';
import { buscarCep, buscarLugar, criarMapa, dentroDoBrasil, distanciaKm, SeletorCamada, type ControleCamadas, type Lugar } from './mapaCamadas';

export default function MapaEscolher({ lat, lon, municipio, aoEscolher, aoMunicipio }: {
  lat: number; lon: number; municipio: string; aoEscolher: (lat: number, lon: number) => void; aoMunicipio?: (m: string) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const pino = useRef<L.Marker | null>(null);
  const escolher = useRef(aoEscolher);
  escolher.current = aoEscolher;
  const [controle, setControle] = useState<ControleCamadas | null>(null);
  const [modo, setModo] = useState<'cep' | 'lugar'>('cep');
  const [busca, setBusca] = useState('');
  const [res, setRes] = useState<Lugar[]>([]);
  const [msg, setMsg] = useState('');
  const [refMun, setRefMun] = useState<Lugar | null>(null); // centro do município, para conferir a distância
  const ok = dentroDoBrasil(lat, lon);

  useEffect(() => {
    if (!caixa.current || mapa.current) return;
    const { m, controle: c, encerrar } = criarMapa(caixa.current, ok ? [lat, lon] : [-9.39, -40.5], ok ? 15 : 6, { rolagem: true });
    const icone = L.divIcon({ className: 'hp-mapa-pino', html: '<span data-destaque="1"></span>', iconSize: [26, 26], iconAnchor: [13, 13] });
    pino.current = L.marker(ok ? [lat, lon] : [-9.39, -40.5], { icon: icone, draggable: true, opacity: ok ? 1 : 0, autoPan: true }).addTo(m);
    pino.current.on('dragend', () => { const p = pino.current!.getLatLng(); escolher.current(p.lat, p.lng); });
    m.on('click', (e: L.LeafletMouseEvent) => { pino.current?.setLatLng(e.latlng).setOpacity(1); escolher.current(e.latlng.lat, e.latlng.lng); });
    mapa.current = m;
    setControle(c);
    return () => { encerrar(); mapa.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // coordenada fora do Brasil (ex.: lat/lon trocadas): leva o mapa até o município para escolher de novo
  useEffect(() => {
    if (ok || municipio.trim().length < 3) return;
    let vivo = true;
    buscarLugar(`${municipio}, Brasil`).then(([l]) => { if (vivo && l) { setRefMun(l); mapa.current?.setView([l.lat, l.lon], 13); } }).catch(() => undefined);
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // coordenadas digitadas à mão movem o pino
  useEffect(() => {
    if (!mapa.current || !pino.current || !ok) return;
    const atual = pino.current.getLatLng();
    if (Math.abs(atual.lat - lat) > 1e-6 || Math.abs(atual.lng - lon) > 1e-6) { pino.current.setLatLng([lat, lon]).setOpacity(1); mapa.current.panTo([lat, lon]); }
  }, [lat, lon, ok]);

  function ir(p: Lugar, zoom = 14) {
    mapa.current?.setView([p.lat, p.lon], zoom);
    pino.current?.setLatLng([p.lat, p.lon]).setOpacity(1);
    escolher.current(p.lat, p.lon);
    setRes([]);
  }
  async function procurar() {
    setMsg('Buscando...'); setRes([]);
    try {
      if (modo === 'cep') {
        const r = await buscarCep(busca);
        aoMunicipio?.(r.municipio);
        if (r.lugar) { setRefMun(r.lugar); ir(r.lugar, 13); setMsg(`${r.endereco}. CEP rural costuma valer para o município todo: arraste o pino até a sede da fazenda.`); }
        else setMsg(`${r.endereco}. Não achei no mapa: busque pelo nome do lugar.`);
      } else {
        const r = await buscarLugar(busca);
        setRes(r); setMsg(r.length ? '' : 'Nenhum lugar encontrado. Tente o nome do município e a UF.');
      }
    } catch (e) { setMsg((e as Error).message); }
  }
  const longe = ok && refMun ? distanciaKm({ lat, lon }, refMun) : 0;

  return (
    <div className="hp-mapa-escolher">
      <div className="hp-mapa-modos" role="tablist" aria-label="Buscar por">
        <button type="button" role="tab" aria-selected={modo === 'cep'} onClick={() => { setModo('cep'); setMsg(''); setRes([]); }}>CEP</button>
        <button type="button" role="tab" aria-selected={modo === 'lugar'} onClick={() => { setModo('lugar'); setMsg(''); setRes([]); }}>Nome do lugar</button>
      </div>
      <div className="hp-mapa-busca">
        <span className="hp-ic" aria-hidden="true">{modo === 'cep' ? 'markunread_mailbox' : 'travel_explore'}</span>
        <input value={busca} inputMode={modo === 'cep' ? 'numeric' : 'text'} maxLength={modo === 'cep' ? 9 : 120}
          onChange={(e) => setBusca(modo === 'cep' ? e.target.value.replace(/\D/g, '').replace(/^(\d{5})(\d)/, '$1-$2') : e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void procurar(); } }}
          placeholder={modo === 'cep' ? 'CEP da fazenda (ex.: 55620-000)' : 'Município, distrito ou sítio (ex.: Glória do Goitá, PE)'} aria-label={modo === 'cep' ? 'CEP' : 'Nome do lugar'} />
        <button type="button" onClick={() => void procurar()}>Buscar</button>
      </div>
      {res.length ? <ul className="hp-mapa-res">{res.map((r) => <li key={`${r.lat},${r.lon}`}><button type="button" onClick={() => { setRefMun(r); ir(r); }}><span className="hp-ic" aria-hidden="true">location_on</span>{r.nome}</button></li>)}</ul> : null}
      {msg ? <small className="hp-mapa-msg">{msg}</small> : null}
      <div className="hp-mapa-caixa hp-mapa--escolher">
        <div ref={caixa} className="hp-mapa" style={{ height: '100%' }} role="application" aria-label="Clique no mapa para marcar a sede da fazenda" />
        <SeletorCamada controle={controle} compacto />
      </div>
      {!ok ? <small className="hp-mapa-alerta"><span className="hp-ic" aria-hidden="true">wrong_location</span>Marque a sede no mapa: as coordenadas atuais ficam fora do Brasil.</small>
        : longe > 60 ? <small className="hp-mapa-alerta"><span className="hp-ic" aria-hidden="true">warning</span>O ponto está a {Math.round(longe)} km do município buscado. Confira se é o lugar certo.</small>
        : <small className="hp-mapa-msg">Clique no mapa ou arraste o pino até a sede. Aproxime bastante para acertar o ponto exato.</small>}
    </div>
  );
}
