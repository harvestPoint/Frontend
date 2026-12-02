// Lista de escolha própria do HarvestPoint, no lugar do <select> nativo.
// O <select> do navegador abre uma lista branca que fica ilegível no tema
// escuro e não segue o visual do app. Esta segue o padrão "combobox só de
// escolha" do WAI-ARIA: o foco fica no botão, as setas andam pela lista,
// Enter/Espaço escolhem, Esc fecha e digitar uma letra pula para a opção.
// A lista abre num portal (position: fixed) para não ser cortada por gavetas
// e cartões com rolagem; abre para cima quando não cabe embaixo.
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import './Selecao.css';

export type OpcaoSelecao = { value: string; label: string };

type Props = {
  value: string;
  onChange: (value: string) => void;
  opcoes: OpcaoSelecao[];
  /** Texto quando nenhuma opção está escolhida */
  placeholder?: string;
  /** id do botão: permite <label htmlFor> */
  id?: string;
  /** Nome acessível quando não há <label> visível (filtros) */
  ariaLabel?: string;
  /** Altura do botão em px (38, 40 ou 44 nas telas atuais) */
  altura?: number;
  /** 'campo' = dentro de formulário (fundo da página); 'filtro' = barra de filtros (fundo de cartão) */
  variante?: 'campo' | 'filtro';
  disabled?: boolean;
  invalido?: boolean;
  style?: CSSProperties;
  /** Repassados pelo <Campo>: ajuda/erro e obrigatório */
  'aria-describedby'?: string;
  'aria-required'?: boolean;
};

const MAX_ALTURA_LISTA = 288;

export default function Selecao({
  value,
  onChange,
  opcoes,
  placeholder = 'Selecione',
  id,
  ariaLabel,
  altura = 44,
  variante = 'campo',
  disabled = false,
  invalido = false,
  style,
  'aria-describedby': descritoPor,
  'aria-required': obrigatorio,
}: Props) {
  const base = useId();
  const listaId = `${base}-lista`;
  const botaoRef = useRef<HTMLButtonElement>(null);
  const listaRef = useRef<HTMLUListElement>(null);
  const [aberta, setAberta] = useState(false);
  const [ativa, setAtiva] = useState(-1);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const busca = useRef({ texto: '', ate: 0 });

  const indiceEscolhido = opcoes.findIndex((o) => o.value === value);
  const escolhida = indiceEscolhido >= 0 ? opcoes[indiceEscolhido] : null;

  // Posição da lista em relação ao botão (embaixo ou, se não couber, em cima)
  const posicionar = useCallback(() => {
    const b = botaoRef.current;
    if (!b) return;
    const r = b.getBoundingClientRect();
    const espacoBaixo = window.innerHeight - r.bottom - 12;
    const espacoCima = r.top - 12;
    const paraCima = espacoBaixo < Math.min(MAX_ALTURA_LISTA, 200) && espacoCima > espacoBaixo;
    const maxHeight = Math.max(120, Math.min(MAX_ALTURA_LISTA, paraCima ? espacoCima : espacoBaixo));
    setPos(
      paraCima
        ? { left: r.left, width: r.width, bottom: window.innerHeight - r.top + 6, maxHeight }
        : { left: r.left, width: r.width, top: r.bottom + 6, maxHeight },
    );
  }, []);

  const abrir = (indice?: number) => {
    if (disabled || opcoes.length === 0) return;
    posicionar();
    setAtiva(indice ?? (indiceEscolhido >= 0 ? indiceEscolhido : 0));
    setAberta(true);
  };
  const fechar = () => setAberta(false);
  const escolher = (i: number) => {
    const o = opcoes[i];
    if (o && o.value !== value) onChange(o.value);
    setAberta(false);
    botaoRef.current?.focus();
  };

  // Acompanha rolagem e redimensionamento; fecha ao clicar fora
  useLayoutEffect(() => {
    if (!aberta) return;
    posicionar();
    const aoMexer = () => posicionar();
    const aoClicarFora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (botaoRef.current?.contains(alvo) || listaRef.current?.contains(alvo)) return;
      setAberta(false);
    };
    window.addEventListener('resize', aoMexer);
    window.addEventListener('scroll', aoMexer, true);
    document.addEventListener('pointerdown', aoClicarFora);
    return () => {
      window.removeEventListener('resize', aoMexer);
      window.removeEventListener('scroll', aoMexer, true);
      document.removeEventListener('pointerdown', aoClicarFora);
    };
  }, [aberta, posicionar]);

  // Mantém a opção ativa visível dentro da lista
  useEffect(() => {
    if (!aberta || ativa < 0) return;
    document.getElementById(`${base}-op-${ativa}`)?.scrollIntoView({ block: 'nearest' });
  }, [aberta, ativa, base]);

  // Digitar letras pula para a primeira opção que começa com elas
  const procurar = (tecla: string) => {
    const agora = Date.now();
    busca.current.texto = (agora < busca.current.ate ? busca.current.texto : '') + tecla.toLowerCase();
    busca.current.ate = agora + 700;
    const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const alvo = norm(busca.current.texto);
    const atual = Math.max(aberta ? ativa : indiceEscolhido, 0);
    // uma letra só: vai para a próxima que começa com ela; várias: continua na atual se ainda servir
    const comeco = alvo.length > 1 ? atual : atual + 1;
    for (let k = 0; k < opcoes.length; k++) {
      const j = (comeco + k) % opcoes.length;
      if (norm(opcoes[j].label).startsWith(alvo)) return j;
    }
    return -1;
  };

  const aoTeclar = (e: KeyboardEvent<HTMLButtonElement>) => {
    const ultimo = opcoes.length - 1;
    if (!aberta) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        abrir();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        abrir(e.key === 'Home' ? 0 : ultimo);
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const i = procurar(e.key);
        if (i >= 0 && opcoes[i].value !== value) onChange(opcoes[i].value);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); setAtiva((a) => Math.min(a + 1, ultimo)); break;
      case 'ArrowUp': e.preventDefault(); setAtiva((a) => Math.max(a - 1, 0)); break;
      case 'Home': e.preventDefault(); setAtiva(0); break;
      case 'End': e.preventDefault(); setAtiva(ultimo); break;
      case 'PageDown': e.preventDefault(); setAtiva((a) => Math.min(a + 6, ultimo)); break;
      case 'PageUp': e.preventDefault(); setAtiva((a) => Math.max(a - 6, 0)); break;
      case 'Enter':
      case ' ': e.preventDefault(); escolher(ativa); break;
      case 'Escape': e.preventDefault(); fechar(); break;
      case 'Tab': fechar(); break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const i = procurar(e.key);
          if (i >= 0) setAtiva(i);
        }
    }
  };

  return (
    <>
      <button
        ref={botaoRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={aberta}
        aria-controls={listaId}
        aria-activedescendant={aberta && ativa >= 0 ? `${base}-op-${ativa}` : undefined}
        aria-label={ariaLabel}
        aria-invalid={invalido || undefined}
        aria-describedby={descritoPor}
        aria-required={obrigatorio || undefined}
        disabled={disabled}
        className={`hp-sel hp-sel--${variante}${aberta ? ' aberta' : ''}${invalido ? ' invalido' : ''}`}
        style={{ height: `${altura}px`, ...style }}
        onClick={() => (aberta ? fechar() : abrir())}
        onKeyDown={aoTeclar}
      >
        <span className={`hp-sel-valor${escolhida ? '' : ' vazio'}`}>{escolhida ? escolhida.label : placeholder}</span>
        <span className="hp-sel-seta" aria-hidden="true">expand_more</span>
      </button>

      {aberta && pos
        ? createPortal(
            <ul
              ref={listaRef}
              id={listaId}
              role="listbox"
              aria-label={ariaLabel}
              aria-labelledby={ariaLabel ? undefined : id}
              tabIndex={-1}
              className="hp-sel-lista"
              style={{ left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.width, maxHeight: pos.maxHeight }}
              // não tira o foco do botão ao clicar na lista
              onMouseDown={(e) => e.preventDefault()}
            >
              {opcoes.map((o, i) => (
                <li
                  key={`${o.value}-${i}`}
                  id={`${base}-op-${i}`}
                  role="option"
                  aria-selected={o.value === value}
                  className={`hp-sel-op${i === ativa ? ' ativa' : ''}${o.value === value ? ' escolhida' : ''}`}
                  onMouseMove={() => ativa !== i && setAtiva(i)}
                  onClick={() => escolher(i)}
                >
                  <span className="hp-sel-op-txt">{o.label}</span>
                  {o.value === value ? <span className="hp-sel-check" aria-hidden="true">check</span> : null}
                </li>
              ))}
            </ul>,
            document.body,
          )
        : null}
    </>
  );
}
