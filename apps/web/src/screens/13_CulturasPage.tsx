import { useState, useEffect, useMemo } from 'react';
import Animado from '@/components/ui/Animado';
import ConfirmarExclusao from '@/components/ui/ConfirmarExclusao';
import { listCulturas, listLotes, createCultura, updateCultura, deleteCultura, readApiError, type Cultura, type Lote } from '@/lib/api';
import FormCultura, { type ValsCultura } from './culturas/FormCultura';
import { Herbario } from './culturas/CulturasCorpo';
import { montarFichas } from './culturas/dados';
import './produtores/produtores.css';
import { paraNumero } from '@/lib/validacao';

export default function CulturasPage() {
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busca, setBusca] = useState('');

  // Form state (o mesmo formulário serve para criar e para editar)
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Cultura | null>(null);
  const [formErro, setFormErro] = useState('');
  const [saving, setSaving] = useState(false);
  const [nome, setNome] = useState('');
  const [ciclo, setCiclo] = useState('120');
  const [tempMin, setTempMin] = useState('20.0');
  const [tempMax, setTempMax] = useState('32.0');
  const [umidMin, setUmidMin] = useState('50.0');
  const [umidMax, setUmidMax] = useState('80.0');

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const data = await listCulturas();
      setCulturas(Array.isArray(data) ? data : []);
      // lotes só enriquecem a tela (área, dia do ciclo, leitura atual)
      listLotes().then((l) => setLotes(Array.isArray(l) ? l : [])).catch(() => undefined);
    } catch (err: unknown) {
      setError(readApiError(err).message || 'Falha ao carregar culturas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function preencher(c: { nome: string; ciclo: string; tMin: string; tMax: string; uMin: string; uMax: string }) {
    setNome(c.nome);
    setCiclo(c.ciclo);
    setTempMin(c.tMin);
    setTempMax(c.tMax);
    setUmidMin(c.uMin);
    setUmidMax(c.uMax);
  }

  function abrirNovo() {
    setEditando(null);
    setFormErro('');
    preencher({ nome: '', ciclo: '120', tMin: '20.0', tMax: '32.0', uMin: '50.0', uMax: '80.0' });
    setShowForm(true);
  }

  function abrirEdicao(c: Cultura) {
    setEditando(c);
    setFormErro('');
    preencher({
      nome: c.nome,
      ciclo: String(c.ciclo_medio_dias),
      tMin: String(c.temperatura_min),
      tMax: String(c.temperatura_max),
      uMin: String(c.umidade_min),
      uMax: String(c.umidade_max),
    });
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
    // Antes "Number(x) || padrão" trocava 0 ou texto inválido por um valor padrão sem avisar
    const dados = {
      nome: nome.trim(),
      ciclo_medio_dias: paraNumero(ciclo),
      temperatura_min: paraNumero(tempMin),
      temperatura_max: paraNumero(tempMax),
      umidade_min: paraNumero(umidMin),
      umidade_max: paraNumero(umidMax),
    };
    const problemas: string[] = [];
    if (!dados.nome) problemas.push('Informe o nome da cultura');
    if (!(dados.ciclo_medio_dias > 0)) problemas.push('Ciclo em dias, maior que zero');
    if ([dados.temperatura_min, dados.temperatura_max, dados.umidade_min, dados.umidade_max].some(Number.isNaN)) {
      problemas.push('Preencha as faixas de temperatura e umidade com números');
    } else {
      if (dados.temperatura_min > dados.temperatura_max) problemas.push('Temperatura mínima maior que a máxima');
      if (dados.umidade_min > dados.umidade_max) problemas.push('Umidade mínima maior que a máxima');
    }
    if (problemas.length > 0) {
      setFormErro(problemas.join(' · '));
      return;
    }

    try {
      setSaving(true);
      setFormErro('');
      if (editando) {
        const salva = await updateCultura(editando.id, dados);
        setCulturas((prev) => prev.map((c) => (c.id === salva.id ? salva : c)));
      } else {
        const nova = await createCultura(dados);
        setCulturas((prev) => [nova, ...prev]);
      }
      fecharForm();
    } catch (err: unknown) {
      const apiErr = readApiError(err);
      setFormErro(apiErr.details?.join(' · ') || apiErr.message || 'Erro ao salvar cultura.');
    } finally {
      setSaving(false);
    }
  }

  // Excluir abre o popup do sistema (antes era a caixinha do navegador)
  const [paraExcluir, setParaExcluir] = useState<Cultura | null>(null);
  function handleDelete(c: Cultura) { setParaExcluir(c); }

  async function executarExclusao(c: Cultura) {
    try {
      setError('');
      await deleteCultura(c.id);
      setCulturas((prev) => prev.filter((x) => x.id !== c.id));
    } catch (err: unknown) {
      // ex.: 409 "Esta cultura está em uso por 2 lote(s)..."
      setError(readApiError(err).message || 'Erro ao excluir cultura.');
    }
  }

  const filtered = culturas.filter((c) =>
    (c.nome || '').toLowerCase().includes(busca.toLowerCase())
  );

  const vals: ValsCultura = { nome, ciclo, tMin: tempMin, tMax: tempMax, uMin: umidMin, uMax: umidMax };
  const setVal = (k: keyof ValsCultura, v: string) => ({ nome: setNome, ciclo: setCiclo, tMin: setTempMin, tMax: setTempMax, uMin: setUmidMin, uMax: setUmidMax }[k](v));
  const fichas = useMemo(() => montarFichas(filtered, lotes).sort((a, b) => b.lotes.length - a.lotes.length || a.c.nome.localeCompare(b.c.nome)), [filtered, lotes]);
  const todas = useMemo(() => montarFichas(culturas, lotes), [culturas, lotes]);
  const areaTotal = todas.reduce((a, f) => a + f.area, 0);
  const comLeitura = todas.reduce((a, f) => a + f.comLeitura, 0), dentro = todas.reduce((a, f) => a + f.dentro, 0);
  const emUso = todas.filter((f) => f.lotes.length > 0).length;

  if (loading) {
    return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando culturas...</div>;
  }

  return (
    <Animado>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Culturas Agrícolas</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Base de conhecimento agronômico e limites de microclima · {culturas.length} culturas cadastradas</div>
        </div>
        <button type="button" onClick={abrirNovo} style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '12px', fontSize: '13px', fontWeight: 600, border: 'none', cursor: 'pointer' }}>
          <span className="hp-ic" aria-hidden="true" style={{ fontSize: '18px' }}>add</span>Nova cultura
        </button>
      </div>

      {error ? <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px' }}>{error}</div> : null}

      <section className="hp-pr-kpis" aria-label="Resumo das culturas">
        {[
          { i: 'eco', tom: 'verde', r: 'Culturas', v: String(culturas.length), pe: `${emUso} em uso nos lotes` },
          { i: 'square_foot', tom: 'azul', r: 'Área plantada', v: `${areaTotal.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`, pe: `${todas.reduce((a, f) => a + f.lotes.length, 0)} lotes` },
          { i: 'check_circle', tom: comLeitura && dentro < comLeitura ? 'ambar' : 'verde', r: 'Lotes na faixa ideal', v: comLeitura ? `${dentro} de ${comLeitura}` : '—', pe: 'pela última leitura de cada lote' },
          { i: 'agriculture', tom: 'verde', r: 'Próxima colheita', v: (() => { const p = todas.map((f) => f.proxColheita?.colheita).filter((d): d is Date => !!d && d.getTime() >= Date.now()).sort((a, b) => a.getTime() - b.getTime())[0]; return p ? p.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '') : '—'; })(), pe: 'plantio + ciclo médio' },
        ].map((x) => (
          <div key={x.r} className="hp-pr-kpi" data-tom={x.tom}>
            <span className="hp-pr-kpi-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
            <strong>{x.v}</strong><span className="hp-pr-kpi-pe">{x.pe}</span>
          </div>
        ))}
      </section>

      <label className="hp-pr-busca"><span className="hp-ic" aria-hidden="true">search</span>
        <input type="search" placeholder="Buscar cultura ou variedade..." value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar cultura" />
      </label>

      <Herbario fs={fichas} aoEditar={abrirEdicao} aoExcluir={handleDelete} />

      <FormCultura aberta={showForm} editando={editando} vals={vals} setVal={setVal} erro={formErro} salvando={saving} aoFechar={fecharForm} aoSalvar={() => void handleSalvar()} />
      <ConfirmarExclusao
        aberto={!!paraExcluir}
        titulo={`Excluir a cultura ${paraExcluir?.nome ?? ''}?`}
        texto={<>A cultura <strong>{paraExcluir?.nome}</strong> será removida do cadastro. Se ela estiver em uso por algum lote, o sistema não deixa excluir e avisa.</>}
        rotuloBotao="Excluir cultura"
        aoFechar={() => setParaExcluir(null)}
        aoConfirmar={async () => { if (paraExcluir) await executarExclusao(paraExcluir); }}
      />
    </Animado>
  );
}
