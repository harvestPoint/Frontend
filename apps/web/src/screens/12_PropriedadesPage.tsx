// Propriedades agrícolas: mesmas regras de antes (validação, criar, editar, excluir com confirmação e
// recarregar o seletor do topo); o formulário agora abre numa gaveta com prévia de satélite.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ConfirmarExclusao from '@/components/ui/ConfirmarExclusao';
import Animado from '@/components/ui/Animado';
import { listLotes, listPropriedades, createPropriedade, updatePropriedade, deletePropriedade, readApiError, type Lote, type Propriedade } from '@/lib/api';
import { validarFazenda, fazendaParaApi } from '@/lib/validacao';
import { useProperty } from '@/contexts/PropertyContext';
import { CartoesFazendas, FormFazenda, Indicadores, MapaGeral, montarFazendas, type FormVals } from './propriedades/PropriedadesCorpo';

const VAZIO: FormVals = { nome: '', municipio: 'Petrolina - PE', area: '100', latitude: '-9.3891', longitude: '-40.5027' };

export default function PropriedadesPage() {
  const [propriedades, setPropriedades] = useState<Propriedade[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busca, setBusca] = useState('');
  const { reload: recarregarSeletor } = useProperty();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();

  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Propriedade | null>(null);
  const [saving, setSaving] = useState(false);
  const [formErro, setFormErro] = useState('');
  const [vals, setVals] = useState<FormVals>(VAZIO);
  const setVal = (k: keyof FormVals, v: string) => setVals((s) => ({ ...s, [k]: v }));

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const data = await listPropriedades();
      setPropriedades(Array.isArray(data) ? data : []);
      // lotes só enriquecem a tela (ocupação, culturas, alertas)
      listLotes().then((l) => setLotes(Array.isArray(l) ? l : [])).catch(() => undefined);
    } catch (err: unknown) {
      setError(readApiError(err).message || 'Falha ao carregar propriedades.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadData(); }, []);

  function abrirNovo() { setEditando(null); setFormErro(''); setVals(VAZIO); setShowForm(true); }
  function abrirEdicao(prop: Propriedade) {
    setEditando(prop); setFormErro('');
    setVals({ nome: prop.nome, municipio: prop.municipio, area: String(prop.area_total), latitude: String(prop.latitude), longitude: String(prop.longitude) });
    setShowForm(true);
  }
  function fecharForm() { setShowForm(false); setEditando(null); setFormErro(''); }

  async function handleSalvar() {
    if (saving) return;
    const form = { nome: vals.nome, municipio: vals.municipio, area: vals.area, latitude: vals.latitude, longitude: vals.longitude };
    const erros = validarFazenda(form);
    if (Object.keys(erros).length > 0) { setFormErro(Object.values(erros).join(' · ')); return; }
    try {
      setSaving(true);
      setFormErro('');
      const dados = fazendaParaApi(form);
      if (editando) {
        const salva = await updatePropriedade(editando.id, dados);
        setPropriedades((prev) => prev.map((p) => (p.id === salva.id ? { ...p, ...salva } : p)));
      } else {
        const nova = await createPropriedade(dados);
        setPropriedades((prev) => [nova, ...prev]);
      }
      fecharForm();
      void recarregarSeletor().catch(() => undefined);
    } catch (err: unknown) {
      const apiErr = readApiError(err);
      setFormErro(apiErr.details?.join(' · ') || apiErr.message || 'Erro ao salvar propriedade.');
    } finally {
      setSaving(false);
    }
  }

  const [paraExcluir, setParaExcluir] = useState<Propriedade | null>(null);
  async function executarExclusao(prop: Propriedade) {
    try {
      await deletePropriedade(prop.id);
      setPropriedades((prev) => prev.filter((p) => p.id !== prop.id));
      void recarregarSeletor().catch(() => undefined);
    } catch (err: unknown) {
      setError(readApiError(err).message || 'Erro ao excluir propriedade.');
    }
  }

  // vindo do detalhe com ?editar=ID (ex.: coordenada errada): abre o formulário dessa propriedade
  useEffect(() => {
    const id = params.get('editar');
    if (!id || loading) return;
    const alvo = propriedades.find((p) => String(p.id) === id);
    if (alvo) abrirEdicao(alvo);
    setParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, loading, propriedades]);

  const fs = useMemo(() => montarFazendas(propriedades, lotes), [propriedades, lotes]);
  const b = busca.toLowerCase();
  const filtradas = fs.filter((f) => (f.p.nome || '').toLowerCase().includes(b) || (f.p.municipio || '').toLowerCase().includes(b) || (f.p.produtor || '').toLowerCase().includes(b));

  if (loading) return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando propriedades...</div>;

  return (
    <Animado>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Propriedades Agrícolas</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Locais de cultivo de manga e uva · {propriedades.length} {propriedades.length === 1 ? 'propriedade registrada' : 'propriedades registradas'}</div>
        </div>
        <button type="button" onClick={abrirNovo} style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '12px', fontSize: '13px', fontWeight: 600, border: 'none', cursor: 'pointer' }}>
          <span className="hp-ic" aria-hidden="true" style={{ fontSize: '18px' }}>add</span>Nova propriedade
        </button>
      </div>
      {error ? <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px' }}>{error}</div> : null}
      <Indicadores fs={fs} />
      <label className="hp-pr-busca"><span className="hp-ic" aria-hidden="true">search</span>
        <input type="search" placeholder="Buscar por propriedade, município ou produtor..." value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar propriedade" />
      </label>
      {filtradas.length ? <MapaGeral fs={filtradas} aoAbrir={(id) => nav(`/cadastros/propriedades/${id}`)} /> : null}
      <CartoesFazendas fs={filtradas} aoEditar={abrirEdicao} aoExcluir={setParaExcluir} />
      <FormFazenda aberta={showForm} editando={editando} vals={vals} setVal={setVal} erro={formErro} salvando={saving} aoFechar={fecharForm} aoSalvar={handleSalvar} />
      <ConfirmarExclusao
        aberto={!!paraExcluir}
        titulo={`Excluir a propriedade ${paraExcluir?.nome ?? ''}?`}
        texto={<>A propriedade <strong>{paraExcluir?.nome}</strong> será removida. Todos os lotes, sensores e leituras dela também serão apagados.</>}
        rotuloBotao="Excluir propriedade"
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => { if (paraExcluir) await executarExclusao(paraExcluir); }}
      />
    </Animado>
  );
}
