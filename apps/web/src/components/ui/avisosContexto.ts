// Contexto e hook dos avisos (separados do componente para o recarregamento rápido do Vite).
import { createContext, useContext } from 'react';

export type Aviso = { id: number; tipo: 'sucesso' | 'atencao' | 'erro'; texto: string; acao?: { rotulo: string; aoClicar: () => void } };
export type AvisosCtx = { avisar: (a: Omit<Aviso, 'id'>) => void };

export const AvisosContext = createContext<AvisosCtx>({ avisar: () => undefined });

export function useAvisos(): AvisosCtx {
  return useContext(AvisosContext);
}
