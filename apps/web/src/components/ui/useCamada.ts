// Comportamento comum de gaveta e diálogo: guarda quem abriu, põe o foco
// dentro, prende o Tab, fecha no Esc e devolve o foco ao fechar.
// O Esc respeita camadas: se um filho (ex.: a lista do Selecao) já tratou a
// tecla com preventDefault, a camada não fecha.
import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react';

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focaveis(raiz: HTMLElement) {
  return [...raiz.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((el) => el.offsetParent !== null || el === document.activeElement);
}

/** foco inicial: primeiro campo (input/textarea/lista); senão, primeiro focável */
export function useCamada(aberta: boolean, ref: RefObject<HTMLElement | null>, aoFechar: () => void) {
  const gatilho = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!aberta) return;
    gatilho.current = document.activeElement as HTMLElement | null;
    const raiz = ref.current;
    const campo = raiz?.querySelector<HTMLElement>('input:not([disabled]), textarea:not([disabled]), [role=combobox]:not([disabled])');
    (campo ?? (raiz ? focaveis(raiz)[0] : null) ?? raiz)?.focus();
    const overflowAntes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflowAntes;
      // devolve o foco a quem abriu, se ele ainda existe
      if (gatilho.current && document.contains(gatilho.current)) gatilho.current.focus();
    };
  }, [aberta, ref]);

  const aoTeclar = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape') {
      if (e.nativeEvent.defaultPrevented) return; // uma camada de dentro já fechou
      e.preventDefault();
      aoFechar();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const lista = focaveis(ref.current);
    if (lista.length === 0) return;
    const primeiro = lista[0];
    const ultimo = lista[lista.length - 1];
    if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
  };

  return aoTeclar;
}
