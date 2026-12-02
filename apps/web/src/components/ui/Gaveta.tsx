// Gaveta lateral: abre por cima do conteúdo (portal + véu), com cabeçalho,
// corpo com rolagem própria e rodapé de ações. Foco preso, Esc em camadas e
// foco devolvido a quem abriu (useCamada).
import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useCamada } from './useCamada';
import './ui.css';

type Props = {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  rodape?: ReactNode;
  largura?: number;
  children: ReactNode;
};

export default function Gaveta({ aberta, titulo, aoFechar, rodape, largura = 480, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const aoTeclar = useCamada(aberta, ref, aoFechar);
  if (!aberta) return null;
  const idTitulo = `gaveta-${titulo.replace(/\W+/g, '-').toLowerCase()}`;

  return createPortal(
    <div className="hp-camada">
      <div className="hp-veu" aria-hidden="true" onClick={aoFechar} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        data-componente="gaveta"
        className="hp-gaveta"
        style={{ width: `min(${largura}px, calc(100vw - 24px))` }}
        onKeyDown={aoTeclar}
        tabIndex={-1}
      >
        <header className="hp-gaveta-topo">
          <h2 id={idTitulo} className="hp-gaveta-titulo">{titulo}</h2>
          <button type="button" className="hp-gaveta-fechar" onClick={aoFechar} aria-label="Fechar">
            <span className="hp-ic" aria-hidden="true">close</span>
          </button>
        </header>
        <div className="hp-gaveta-corpo">{children}</div>
        {rodape ? <footer className="hp-gaveta-rodape">{rodape}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
