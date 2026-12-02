import { useState, useEffect, useMemo } from 'react';
import Animado from '@/components/ui/Animado';
import ConfirmarExclusao from '@/components/ui/ConfirmarExclusao';
import { listSensores, createSensor, updateSensor, deleteSensor, listLotes, listLeituras, listPropriedades, createLeitura, readApiError, type Sensor, type Lote, type Leitura, type Propriedade } from '@/lib/api';
import { Console, Contadores, Detalhe, FormSensor, type FiltroEstado } from './sensores/SensoresCorpo';
import { avaliar } from './sensores/saude';
import './produtores/produtores.css';

import Selecao from '@/components/Selecao';
export default function SensoresPage() {
  const [sensores, setSensores] = useState<Sensor[]>([]);
  const [props, setProps] = useState<Propriedade[]>([]);
  const [porSensor, setPorSensor] = useState<Record<number, Leitura[]>>({});
  const [filtro, setFiltro] = useState<FiltroEstado>('todos');
  const [abertoId, setAbertoId] = useState<number | null>(null);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  // A tela inteira só vira "Carregando..." na primeira vez; recargas depois
  // (ex.: após simular uma leitura) atualizam a lista sem apagar a página.
  const [jaCarregou, setJaCarregou] = useState(false);
  const [editando, setEditando] = useState<Sensor | null>(null);
  const [formErro, setFormErro] = useState('');
  const [error, setError] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [testandoEsp32, setTestandoEsp32] = useState(false);
  const [testeMsg, setTesteMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [codigoInput, setCodigoInput] = useState('');
  const [loteIdInput, setLoteIdInput] = useState<number | ''>('');
  const [statusInput, setStatusInput] = useState('ATIVO');

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const [sensData, lotesData] = await Promise.all([
        listSensores(),
        listLotes(),
      ]);
      setSensores(Array.isArray(sensData) ? sensData : []);
      setLotes(Array.isArray(lotesData) ? lotesData : []);
      // histórico de cada sensor (disponibilidade e diagnóstico) e fazendas — só enriquecem a tela
      const sens = Array.isArray(sensData) ? sensData : [];
      Promise.allSettled(sens.map((s) => listLeituras({ sensor_id: s.id, limit: 200 }))).then((rs) => {
        const m: Record<number, Leitura[]> = {};
        rs.forEach((r, k) => { m[sens[k].id] = r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []; });
        setPorSensor(m);
      });
      listPropriedades().then((p) => setProps(Array.isArray(p) ? p : [])).catch(() => undefined);
      if (lotesData.length > 0 && loteIdInput === '') {
        setLoteIdInput(lotesData[0].id);
      }
    } catch (err: unknown) {
      setError(readApiError(err).message || 'Falha ao carregar sensores.');
    } finally {
      setLoading(false);
      setJaCarregou(true);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function abrirNovo() {
    setEditando(null);
    setFormErro('');
    setCodigoInput('');
    setStatusInput('ATIVO');
    if (lotes.length > 0 && loteIdInput === '') setLoteIdInput(lotes[0].id);
    setShowForm(true);
  }

  function abrirEdicao(s: Sensor) {
    setEditando(s);
    setFormErro('');
    setCodigoInput(s.codigo);
    setLoteIdInput(s.lote_id);
    setStatusInput((s.status || 'ATIVO').toUpperCase());
    setShowForm(true);
  }

  function fecharForm() {
    setShowForm(false);
    setEditando(null);
    setFormErro('');
  }

  async function handleSalvar(e?: { preventDefault: () => void }) {
    e?.preventDefault();
    if (saving) return;
    if (!codigoInput.trim()) return setFormErro('Informe o código ou MAC do sensor.');
    if (!loteIdInput) return setFormErro('Selecione um lote para vincular o sensor.');

    const dados = { codigo: codigoInput.trim().toUpperCase(), lote_id: Number(loteIdInput), status: statusInput };
    try {
      setSaving(true);
      setFormErro('');
      if (editando) {
        const salvo = await updateSensor(editando.id, dados);
        setSensores((prev) => prev.map((s) => (s.id === salvo.id ? salvo : s)));
      } else {
        const novo = await createSensor(dados);
        setSensores((prev) => [novo, ...prev]);
      }
      fecharForm();
    } catch (err: unknown) {
      const apiErr = readApiError(err);
      setFormErro(apiErr.details?.join(' · ') || apiErr.message || 'Erro ao salvar sensor.');
    } finally {
      setSaving(false);
    }
  }

  // Excluir abre o popup do sistema (antes era a caixinha do navegador)
  const [paraExcluir, setParaExcluir] = useState<Sensor | null>(null);
  function handleDelete(s: Sensor) { setParaExcluir(s); }

  async function executarExclusao(s: Sensor) {
    try {
      setError('');
      await deleteSensor(s.id);
      setSensores((prev) => prev.filter((x) => x.id !== s.id));
    } catch (err: unknown) {
      setError(readApiError(err).message || 'Erro ao excluir sensor.');
    }
  }

  async function testarLeituraEsp32(codigoEscolhido?: string) {
    try {
      setTestandoEsp32(true);
      setTesteMsg('');
      const cod = codigoEscolhido || codigoInput.trim() || (sensores[0]?.codigo) || 'ESP32-01';
      const tempRand = +(26.0 + Math.random() * 8.0).toFixed(1);
      const umidRand = +(50.0 + Math.random() * 25.0).toFixed(1);
      const res = await createLeitura({
        codigo: cod,
        temperatura: tempRand,
        umidade: umidRand,
      });
      setTesteMsg(`✓ Telemetria registrada: Sensor ${res.sensor_codigo || cod} -> ${tempRand} °C, ${umidRand} %`);
      await loadData();
    } catch (err) {
      setTesteMsg(`Falha ao enviar telemetria: ${readApiError(err).message}`);
    } finally {
      setTestandoEsp32(false);
    }
  }


  const saude = useMemo(() => avaliar(sensores, lotes, props, porSensor), [sensores, lotes, props, porSensor]);
  const b = busca.toLowerCase();
  const lista = saude.filter((x) => [x.s.codigo, x.s.lote_nome, x.lote?.nome, x.fazenda, x.produtor].some((t) => (t || '').toLowerCase().includes(b))
    && (filtroStatus === 'todos' || x.s.status?.toUpperCase() === filtroStatus.toUpperCase()));
  const aberto = saude.find((x) => x.s.id === abertoId) ?? null;

  if (loading && !jaCarregou) {
    return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando sensores...</div>;
  }

  return (
    <Animado>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Sensores IoT</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Dispositivos ESP-32 de telemetria instalados em campo · {sensores.length} sensores registrados</div>
        </div>
        <button type="button" onClick={abrirNovo} style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '12px', fontSize: '13px', fontWeight: 600, border: 'none', cursor: 'pointer' }}>
          <span className="hp-ic" aria-hidden="true" style={{ fontSize: '18px' }}>add</span>Novo sensor
        </button>
      </div>
      {error ? <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px' }}>{error}</div> : null}

      <Contadores todos={saude} filtro={filtro} setFiltro={setFiltro} />

      <div className="hp-barra-filtros">
        <label className="hp-pr-busca" style={{ flex: 1 }}><span className="hp-ic" aria-hidden="true">search</span>
          <input type="search" placeholder="Buscar por código, lote, fazenda ou produtor..." value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar sensor" />
        </label>
        <Selecao variante="filtro" ariaLabel="Filtrar por situação cadastrada" value={filtroStatus} onChange={setFiltroStatus}
          opcoes={[{ value: 'todos', label: 'Toda situação' }, { value: 'ATIVO', label: 'Ativos' }, { value: 'MANUTENCAO', label: 'Manutenção' }, { value: 'INATIVO', label: 'Inativos' }]} />
      </div>

      <Console lista={lista} filtro={filtro} aoAbrir={(x) => setAbertoId(x.s.id)} />

      <Detalhe x={aberto} aoFechar={() => setAbertoId(null)} aoEditar={(s) => { setAbertoId(null); abrirEdicao(s); }} aoExcluir={(s) => { setAbertoId(null); handleDelete(s); }}
        aoSimular={(c) => void testarLeituraEsp32(c)} simulando={testandoEsp32} simMsg={testeMsg} />
      <FormSensor aberta={showForm} editando={editando} codigo={codigoInput} setCodigo={setCodigoInput} loteId={loteIdInput} setLoteId={setLoteIdInput}
        status={statusInput} setStatus={setStatusInput} lotes={lotes} erro={formErro} salvando={saving} aoFechar={fecharForm} aoSalvar={() => void handleSalvar()} />
      <ConfirmarExclusao
        aberto={!!paraExcluir}
        titulo={`Remover o sensor ${paraExcluir?.codigo ?? ''}?`}
        texto={<>O sensor <strong>{paraExcluir?.codigo}</strong> será removido. As leituras e alertas dele também serão apagados.</>}
        rotuloBotao="Remover sensor"
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => { if (paraExcluir) await executarExclusao(paraExcluir); }}
      />
    </Animado>
  );
}
