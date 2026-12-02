// Galeria de estados da base de componentes (só em desenvolvimento: /dev/componentes).
// Cada bloco tem data-galeria para as checagens automáticas. Os dados daqui são
// fictícios de protótipo e não vão para produção.
import { useState, type ReactNode } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import Botao from '@/components/ui/Botao';
import Campo from '@/components/ui/Campo';
import SeloStatus, { type TipoSelo } from '@/components/ui/SeloStatus';
import Selecao from '@/components/Selecao';
import Painel from '@/components/ui/Painel';
import ItemLista from '@/components/ui/ItemLista';
import TabelaDados, { type ColunaTabela } from '@/components/ui/TabelaDados';
import EstadoVazio from '@/components/ui/EstadoVazio';
import Gaveta from '@/components/ui/Gaveta';
import Dialogo from '@/components/ui/Dialogo';
import { useAvisos } from '@/components/ui/avisosContexto';
import MolduraGrafico from '@/components/ui/MolduraGrafico';
import '@/components/ui/ui.css';

function Bloco({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return (
    <section data-galeria={id} style={{ padding: 'var(--hp-esp-6)', border: '1px solid var(--hp-border)', borderRadius: 'var(--hp-raio-g)', background: 'var(--hp-surface)' }}>
      <h2 style={{ margin: '0 0 var(--hp-esp-4)', font: "700 16px/1.3 'Plus Jakarta Sans', Inter, sans-serif" }}>{titulo}</h2>
      {children}
    </section>
  );
}

const VARIANTES = ['primario', 'secundario', 'fantasma', 'perigo'] as const;
// Lotes fictícios de protótipo para os casos da tabela
type LoteFicticio = { codigo: string; propriedade: string; cultura: string; area: number; status: TipoSelo };
const PROPS = ['Fazenda Boa Vista', 'Sítio Mandacaru', 'Fazenda Araçá'];
const MUITOS: LoteFicticio[] = Array.from({ length: 200 }, (_, i) => ({
  codigo: `Lote ${String(i + 1).padStart(3, '0')}`,
  propriedade: PROPS[i % 3],
  cultura: i % 2 ? 'Uva Thompson' : 'Manga Palmer',
  area: 4 + ((i * 7) % 60),
  status: (['ativo', 'inativo', 'finalizado'] as const)[i % 3],
}));
const LONGO: LoteFicticio = { codigo: 'Lote C3 - Manga Tommy Atkins', propriedade: 'Fazenda Experimental do Projeto Integrador Senac no Vale do São Francisco', cultura: 'Manga Tommy Atkins', area: 40, status: 'ativo' };
const COLUNAS: ColunaTabela<LoteFicticio>[] = [
  { chave: 'codigo', rotulo: 'Lote', ordenavel: true, largura: '28%', render: (l) => <strong>{l.codigo}</strong> },
  { chave: 'propriedade', rotulo: 'Propriedade', ordenavel: true, render: (l) => l.propriedade },
  { chave: 'cultura', rotulo: 'Cultura', render: (l) => l.cultura },
  { chave: 'area', rotulo: 'Área', alinhar: 'dir', largura: '90px', render: (l) => `${l.area} ha` },
  { chave: 'status', rotulo: 'Status', largura: '130px', render: (l) => <SeloStatus tipo={l.status} /> },
];
const comoItem = (l: LoteFicticio) => <ItemLista titulo={l.codigo} meta={[l.propriedade, l.cultura, `${l.area} ha`]} estado={<SeloStatus tipo={l.status} />} href="/lotes" />;

function Caso({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div data-caso={nome} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--hp-esp-2)' }}>
      <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--hp-text-2)' }}>{nome}</div>
      {children}
    </div>
  );
}

const TIPOS: TipoSelo[] = ['ativo', 'inativo', 'finalizado', 'critico', 'atencao', 'info', 'pendente', 'resolvido'];

export default function GaleriaComponentes() {
  const { theme, toggleTheme } = useTheme();
  const [cultura, setCultura] = useState('');
  const [gaveta, setGaveta] = useState(false);
  const [dialogo, setDialogo] = useState(false);
  const [statusGaveta, setStatusGaveta] = useState('ATIVO');
  const { avisar } = useAvisos();
  const [ordem, setOrdem] = useState<{ chave: string; dir: 'asc' | 'desc' }>({ chave: 'codigo', dir: 'asc' });
  const ordenar = (chave: string) => setOrdem((o) => ({ chave, dir: o.chave === chave && o.dir === 'asc' ? 'desc' : 'asc' }));
  const ordenados = [...MUITOS].sort((a, b) => {
    const va = String(a[ordem.chave as keyof LoteFicticio]);
    const vb = String(b[ordem.chave as keyof LoteFicticio]);
    return (ordem.dir === 'asc' ? 1 : -1) * va.localeCompare(vb, 'pt-BR');
  });

  return (
    <main style={{ minHeight: '100vh', background: 'var(--hp-bg)', color: 'var(--hp-text)', padding: 'var(--hp-esp-7) clamp(16px, 4vw, 48px)', fontFamily: 'Inter, sans-serif' }}>
      <div style={{ maxWidth: '1120px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--hp-esp-6)' }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--hp-esp-4)', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, font: "700 24px/1.2 'Plus Jakarta Sans', Inter, sans-serif" }}>Base de componentes</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--hp-text-2)', fontSize: '13px' }}>Estados de cada componente · dados fictícios de protótipo · tema {theme === 'dark' ? 'escuro' : 'claro'}</p>
          </div>
          <Botao variante="secundario" icone={theme === 'dark' ? 'light_mode' : 'dark_mode'} onClick={toggleTheme}>Trocar tema</Botao>
        </header>

        <Bloco id="botao" titulo="Botão">
          <div style={{ display: 'grid', gap: 'var(--hp-esp-4)' }}>
            {(['m', 'p'] as const).map((tamanho) => (
              <div key={tamanho} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hp-esp-3)', alignItems: 'center' }}>
                {VARIANTES.map((v) => (
                  <div key={v} style={{ display: 'flex', gap: 'var(--hp-esp-2)', flexWrap: 'wrap' }}>
                    <Botao variante={v} tamanho={tamanho} icone={v === 'perigo' ? 'delete' : v === 'primario' ? 'add' : undefined} data-estado="normal">{v === 'perigo' ? 'Excluir' : v === 'primario' ? 'Novo lote' : 'Cancelar'}</Botao>
                    <Botao variante={v} tamanho={tamanho} carregando data-estado="carregando">Salvando…</Botao>
                    <Botao variante={v} tamanho={tamanho} disabled data-estado="disabled">Indisponível</Botao>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Bloco>

        <Bloco id="campo" titulo="Campo">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 'var(--hp-esp-5)' }}>
            <Campo id="gal-codigo" rotulo="Código do lote" icone="grid_view">
              <input placeholder="Ex.: Lote D4" />
            </Campo>
            <Campo id="gal-area" rotulo="Área (ha)" ajuda="Use vírgula para decimais: 12,5">
              <input inputMode="decimal" placeholder="0,0" />
            </Campo>
            <Campo id="gal-municipio" rotulo="Município" erro="Informe o município da fazenda" obrigatorio icone="location_on">
              <input defaultValue="" placeholder="Petrolina - PE" />
            </Campo>
            <Campo id="gal-cultura" rotulo="Cultura" obrigatorio>
              <Selecao value={cultura} onChange={setCultura} placeholder="Escolha a cultura" opcoes={[{ value: 'manga', label: 'Manga Palmer' }, { value: 'uva', label: 'Uva Thompson' }]} />
            </Campo>
            <Campo id="gal-sensor" rotulo="Sensor vinculado" opcional ajuda="Para trocar o sensor, use Cadastros › Sensores.">
              <input disabled value="24:6F:28:AB:CD:01" readOnly />
            </Campo>
          </div>
        </Bloco>

        <Bloco id="selo" titulo="Selo de status">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hp-esp-2)' }}>
            {TIPOS.map((t) => <SeloStatus key={t} tipo={t} />)}
          </div>
        </Bloco>

        <Bloco id="painel" titulo="Painel">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 'var(--hp-esp-5)' }}>
            <Painel titulo="Condições agora" descricao="Última leitura do sensor do lote" acoes={<Botao tamanho="p" variante="fantasma" iconeDireita="arrow_forward">Ver leituras</Botao>}>
              <p style={{ margin: 0, fontSize: '14px', color: 'var(--hp-text-2)' }}>Cartão: unidade de informação com borda.</p>
            </Painel>
            <Painel variante="plano" titulo="Bloco plano" descricao="Sem borda, para não aninhar cartões">
              <p style={{ margin: 0, fontSize: '14px', color: 'var(--hp-text-2)' }}>Usado dentro de um cartão ou numa seção da página.</p>
            </Painel>
          </div>
        </Bloco>

        <Bloco id="lista" titulo="Item de lista">
          <div role="list" style={{ border: '1px solid var(--hp-border)', borderRadius: 'var(--hp-raio-g)' }}>
            {comoItem(MUITOS[0])}
            {comoItem(LONGO)}
            <ItemLista titulo="Lote B2" meta={['Fazenda Demonstração', 'Uva Thompson']} estado={<SeloStatus tipo="inativo" />} aoClicar={() => undefined} acoes={<Botao tamanho="p" variante="fantasma" icone="edit" aria-label="Editar Lote B2" />} />
          </div>
        </Bloco>

        <Bloco id="camadas" titulo="Gaveta, diálogo e avisos">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--hp-esp-3)' }}>
            <Botao variante="primario" icone="add" data-abre="gaveta" onClick={() => setGaveta(true)}>Novo lote</Botao>
            <Botao variante="perigo" icone="delete" data-abre="dialogo" onClick={() => setDialogo(true)}>Excluir lote</Botao>
            <Botao variante="secundario" icone="notifications" data-abre="aviso" onClick={() => avisar({ tipo: 'sucesso', texto: 'Lote salvo com sucesso.' })}>Mostrar aviso</Botao>
            <Botao variante="secundario" onClick={() => avisar({ tipo: 'erro', texto: 'Não foi possível salvar. Tente de novo.', acao: { rotulo: 'Tentar', aoClicar: () => undefined } })}>Aviso de erro</Botao>
          </div>
          <Gaveta
            aberta={gaveta}
            titulo="Novo lote"
            aoFechar={() => setGaveta(false)}
            rodape={<><Botao variante="secundario" onClick={() => setGaveta(false)}>Cancelar</Botao><Botao variante="primario" data-ultimo onClick={() => setGaveta(false)}>Salvar lote</Botao></>}
          >
            <Campo id="gal-gaveta-nome" rotulo="Código do lote" obrigatorio>
              <input placeholder="Ex.: Lote D4" />
            </Campo>
            <Campo id="gal-gaveta-sel" rotulo="Status">
              <Selecao value={statusGaveta} onChange={setStatusGaveta} opcoes={[{ value: 'ATIVO', label: 'Ativo' }, { value: 'INATIVO', label: 'Inativo' }, { value: 'FINALIZADO', label: 'Finalizado' }]} />
            </Campo>
          </Gaveta>
          <Dialogo
            aberto={dialogo}
            tom="perigo"
            titulo="Excluir Lote B2?"
            descricao="As leituras e alertas deste lote também serão removidos. Esta ação não pode ser desfeita."
            aoFechar={() => setDialogo(false)}
            acoes={<><Botao variante="secundario" onClick={() => setDialogo(false)}>Cancelar</Botao><Botao variante="perigo" onClick={() => setDialogo(false)}>Excluir</Botao></>}
          />
        </Bloco>

        <Bloco id="grafico" titulo="Moldura de gráfico">
          <MolduraGrafico titulo="Temperatura do ar" periodo="Últimas 24 horas" unidade="°C" fonte="Sensor ESP32 do lote" atualizadoEm="24/11/2026 às 15:40" resumo="Dados fictícios de protótipo: entre 24 °C e 33 °C, pico às 14h.">
            <div style={{ height: '160px', borderRadius: 'var(--hp-raio-m)', background: 'var(--hp-surface-2)' }} />
          </MolduraGrafico>
        </Bloco>

        <Bloco id="tabela" titulo="Tabela de dados">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--hp-esp-6)' }}>
            <Caso nome="vazia">
              <TabelaDados legenda="Lotes" colunas={COLUNAS} linhas={[]} chaveLinha={(l) => l.codigo} vazio={<EstadoVazio icone="grid_view" titulo="Nenhum lote cadastrado" texto="Cadastre o primeiro lote para começar a acompanhar." acao={<Botao variante="primario" icone="add">Novo lote</Botao>} />} />
            </Caso>
            <Caso nome="uma">
              <TabelaDados legenda="Lotes" colunas={COLUNAS} linhas={[MUITOS[1]]} chaveLinha={(l) => l.codigo} modoLista={comoItem} />
            </Caso>
            <Caso nome="longa">
              <TabelaDados legenda="Lotes" colunas={COLUNAS} linhas={[LONGO]} chaveLinha={(l) => l.codigo} modoLista={comoItem} />
            </Caso>
            <Caso nome="carregando">
              <TabelaDados legenda="Lotes" colunas={COLUNAS} linhas={[]} chaveLinha={(l) => l.codigo} carregando />
            </Caso>
            <Caso nome="erro">
              <TabelaDados legenda="Lotes" colunas={COLUNAS} linhas={[]} chaveLinha={(l) => l.codigo} erro="O servidor não respondeu. Tente de novo em instantes." />
            </Caso>
            <Caso nome="muitas">
              <div style={{ maxHeight: '420px', overflow: 'auto' }}>
                <TabelaDados legenda="Lotes" colunas={COLUNAS} linhas={ordenados} chaveLinha={(l) => l.codigo} ordem={ordem} aoOrdenar={ordenar} densidade={48} />
              </div>
            </Caso>
          </div>
        </Bloco>
      </div>
    </main>
  );
}
