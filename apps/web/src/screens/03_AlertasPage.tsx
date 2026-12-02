// Alertas do Campo: mesma base (título, pendentes, busca, filtros, tabela com tipo do banco e Resolver),
// organizada em duas áreas — Em aberto (quadro agrupado por prioridade + ocorrências por dia)
// e Resolvidos (histórico por dia com como foi resolvido). Resolver abre um popup de confirmação.
import Animado from '@/components/ui/Animado';
import { useState } from 'react';
import type { Alerta } from '@/lib/api';
import AlertasTopo from './alertas/AlertasTopo';
import QuadroAlertas from './alertas/QuadroAlertas';
import HistoricoAlertas from './alertas/HistoricoAlertas';
import DetalheAlerta from './alertas/DetalheAlerta';
import PopupResolver from './alertas/PopupResolver';
import { ordem, useAlertas } from './alertas/useAlertas';
import './alertas/alertas.css';

export default function AlertasPage() {
  const e = useAlertas();
  const [aberto, setAberto] = useState<Alerta | null>(null);
  const [paraResolver, setParaResolver] = useState<Alerta[] | null>(null);
  // a lista completa das ocorrências em aberto fica recolhida (o quadro já resume); sem quadro, aparece aberta
  const [listaAberta, setListaAberta] = useState(false);
  const comQuadro = !e.carregando && !e.erro && e.abertos.length > 0;
  const resolver = (itens: Alerta[]) => setParaResolver(itens);
  const verTodos = () => {
    setListaAberta(true);
    requestAnimationFrame(() => document.getElementById('lista-abertos')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  return (
    <Animado>
    <div className="hp-al">
      <AlertasTopo e={e} aoAbrir={setAberto} />

      {e.aba === 'ABERTO' ? (
        <div role="tabpanel" aria-label="Alertas em aberto" className="hp-al-painel" key="aberto">
          {comQuadro ? <QuadroAlertas e={e} aoAbrir={setAberto} aoResolver={resolver} aoVerTodos={verTodos} /> : null}
          <section data-anima style={ordem(8)} aria-label="Ocorrências em aberto">
            {comQuadro ? (
              <h2 style={{ margin: 0 }}>
                <button type="button" className="hp-al-secao-botao" aria-expanded={listaAberta} aria-controls="lista-abertos" onClick={() => setListaAberta((v) => !v)}>
                  Todas as ocorrências em aberto <span>{e.abertos.length}</span>
                  <small>{listaAberta ? 'Ocultar lista' : 'Ver lista por dia'}</small>
                  <span className="hp-ic" aria-hidden="true">expand_more</span>
                </button>
              </h2>
            ) : null}
            {!comQuadro || listaAberta ? (
              <div id="lista-abertos" style={{ marginTop: comQuadro ? 12 : 0 }}>
                <HistoricoAlertas e={e} linhas={e.abertos} modo="aberto" aoAbrir={setAberto} aoResolver={resolver} legenda="Ocorrências em aberto" />
              </div>
            ) : null}
          </section>
        </div>
      ) : (
        <div role="tabpanel" aria-label="Alertas resolvidos" className="hp-al-painel" key="resolvido">
          <section data-anima style={ordem(3)} aria-label="Histórico de resolvidos">
            <h2 className="hp-al-secao">Histórico de resolvidos <span>{e.resolvidos.length}</span></h2>
            <HistoricoAlertas e={e} linhas={e.resolvidos} modo="resolvido" aoAbrir={setAberto} aoResolver={resolver} legenda="Alertas resolvidos" />
          </section>
        </div>
      )}

      <DetalheAlerta e={e} alerta={aberto} aoFechar={() => setAberto(null)} aoResolver={(itens) => { setAberto(null); resolver(itens); }} />
      <PopupResolver e={e} itens={paraResolver} aoFechar={() => setParaResolver(null)} />
    </div>
    </Animado>
  );
}
