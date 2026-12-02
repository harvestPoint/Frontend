// Gaveta com o detalhe de um alerta: leitura × limite, o que fazer, dados do banco,
// como foi resolvido (se já foi) e o histórico do mesmo alerta no lote.
import type { Alerta } from '@/lib/api';
import Gaveta from '@/components/ui/Gaveta';
import Botao from '@/components/ui/Botao';
import SeloStatus from '@/components/ui/SeloStatus';
import { type EstadoAlertas, ROTULO_ACAO, prioridadeDe, quando, resumoAlerta } from './useAlertas';
import { ChipLote, SeloPrioridade } from './Pecas';

const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function DetalheAlerta({ e, alerta, aoFechar, aoResolver }: { e: EstadoAlertas; alerta: Alerta | null; aoFechar: () => void; aoResolver: (a: Alerta[]) => void }) {
  const a = alerta ? e.alertas.find((x) => x.id === alerta.id) ?? alerta : null;
  if (!a) return null;
  const r = resumoAlerta(a);
  const acao = a.resolucao_acao ? ROTULO_ACAO[a.resolucao_acao] : null;
  const historico = e.alertas
    .filter((x) => x.tipo === a.tipo && x.lote_id === a.lote_id)
    .sort((x, y) => new Date(y.data_hora).getTime() - new Date(x.data_hora).getTime());

  return (
    <Gaveta
      aberta
      titulo={r.titulo}
      aoFechar={aoFechar}
      rodape={a.resolvido
        ? <Botao variante="secundario" icone="undo" carregando={e.resolvendo.includes(a.id)} onClick={() => e.reabrir([a.id])}>Reabrir alerta</Botao>
        : <Botao variante="primario" icone="task_alt" carregando={e.resolvendo.includes(a.id)} onClick={() => aoResolver([a])}>Resolver alerta</Botao>}
    >
      <div className="hp-al-det">
        <div className="hp-al-det-selos">
          <SeloPrioridade prioridade={prioridadeDe(a.tipo)} />
          {a.resolvido ? <SeloStatus tipo="resolvido" /> : <SeloStatus tipo="pendente">Em aberto</SeloStatus>}
          <ChipLote alerta={a} />
        </div>
        {r.leitura ? <p className="hp-al-det-leitura">{r.leitura}</p> : null}
        {r.acao ? <p className="hp-al-det-fazer"><span className="hp-ic" aria-hidden="true">lightbulb</span>{r.acao}</p> : null}

        {a.resolvido ? (
          <div className="hp-al-det-resolucao">
            <h3 className="hp-al-det-sub">Como foi resolvido</h3>
            <p><span className="hp-ic" aria-hidden="true">{acao?.icone ?? 'task_alt'}</span><strong>{acao?.rotulo ?? 'Marcado como resolvido'}</strong></p>
            {a.resolucao_descricao ? <blockquote>{a.resolucao_descricao}</blockquote> : null}
            <small>{a.resolvido_em ? `Em ${dataHora(a.resolvido_em)}` : ''}{a.resolvido_por ? ` · por ${a.resolvido_por}` : ''}</small>
          </div>
        ) : null}

        <dl className="hp-al-det-ficha">
          <div><dt>Sensor</dt><dd>{a.sensor_codigo || a.sensor_id}</dd></div>
          <div><dt>Tipo (banco)</dt><dd className="hp-al-mono">{a.tipo}</dd></div>
          <div><dt>Data / hora</dt><dd>{new Date(a.data_hora).toLocaleString('pt-BR')}</dd></div>
          <div><dt>Mensagem do sensor</dt><dd className="hp-al-det-original">{a.mensagem}</dd></div>
        </dl>

        <h3 className="hp-al-det-sub">Histórico deste alerta no lote ({historico.length})</h3>
        <ol className="hp-al-linha-tempo">
          {historico.slice(0, 8).map((h) => (
            <li key={h.id} data-atual={h.id === a.id || undefined} data-resolvido={h.resolvido || undefined}>
              <span className="hp-al-lt-ponto" aria-hidden="true" />
              <span className="hp-al-lt-txt">
                <span className="hp-al-lt-quando"><strong>{quando(h.data_hora)}</strong> · {dataHora(h.data_hora)}</span>
                <span>{h.resolvido ? `resolvido${h.resolucao_acao ? ` · ${ROTULO_ACAO[h.resolucao_acao]?.rotulo ?? ''}` : ''}` : 'em aberto'}{h.id === a.id ? ' · este alerta' : ''}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Gaveta>
  );
}
