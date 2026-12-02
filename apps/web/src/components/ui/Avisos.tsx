// Avisos rápidos (toast): sucesso, atenção e erro. Ficam numa região
// aria-live (erro em assertive), somem em 6 s e pausam com foco ou mouse.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AvisosContext, type Aviso } from './avisosContexto';
import './ui.css';

const ICONE = { sucesso: 'check_circle', atencao: 'warning', erro: 'error' } as const;
const DURACAO = 6000;

function ItemAviso({ aviso, aoSumir }: { aviso: Aviso; aoSumir: () => void }) {
  const [pausado, setPausado] = useState(false);
  const resta = useRef(DURACAO);
  useEffect(() => {
    if (pausado) return;
    const inicio = Date.now();
    const t = window.setTimeout(aoSumir, resta.current);
    return () => { window.clearTimeout(t); resta.current -= Date.now() - inicio; };
  }, [pausado, aoSumir]);
  return (
    <div
      className={`hp-aviso hp-aviso--${aviso.tipo}`}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <span className="hp-ic" aria-hidden="true">{ICONE[aviso.tipo]}</span>
      <span className="hp-aviso-texto">{aviso.texto}</span>
      {aviso.acao ? (
        <button type="button" className="hp-aviso-acao" onClick={() => { aviso.acao!.aoClicar(); aoSumir(); }}>{aviso.acao.rotulo}</button>
      ) : null}
      <button type="button" className="hp-aviso-fechar" onClick={aoSumir} aria-label="Fechar aviso">
        <span className="hp-ic" aria-hidden="true">close</span>
      </button>
    </div>
  );
}

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const prox = useRef(1);
  const avisar = useCallback((a: Omit<Aviso, 'id'>) => setAvisos((l) => [...l.slice(-3), { ...a, id: prox.current++ }]), []);
  const tirar = useCallback((id: number) => setAvisos((l) => l.filter((x) => x.id !== id)), []);
  return (
    <AvisosContext.Provider value={{ avisar }}>
      {children}
      <div className="hp-avisos">
        <div aria-live="polite" role="status">
          {avisos.filter((a) => a.tipo !== 'erro').map((a) => <ItemAviso key={a.id} aviso={a} aoSumir={() => tirar(a.id)} />)}
        </div>
        <div aria-live="assertive" role="alert">
          {avisos.filter((a) => a.tipo === 'erro').map((a) => <ItemAviso key={a.id} aviso={a} aoSumir={() => tirar(a.id)} />)}
        </div>
      </div>
    </AvisosContext.Provider>
  );
}

