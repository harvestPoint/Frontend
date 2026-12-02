// Faixa ideal de temperatura e umidade. Vem da cultura do lote (campo `faixa` de cada leitura) — a mesma que o
// backend usa para gerar os alertas. Antes as telas usavam números fixos (30 °C, 20–31 °C, 40 %) e marcavam como
// "fora da faixa" leituras normais para a manga (22–36 °C).
export type Faixa = { temperatura_min: number; temperatura_max: number; umidade_min: number; umidade_max: number };

/** usada só quando o lote ainda não tem cultura definida */
export const FAIXA_PADRAO: Faixa = { temperatura_min: 20, temperatura_max: 31, umidade_min: 40, umidade_max: 100 };

export const faixaOu = (f?: Faixa | null): Faixa => f ?? FAIXA_PADRAO;

export function foraDaFaixa(temperatura: number, umidade: number, faixa?: Faixa | null): boolean {
  const f = faixaOu(faixa);
  return temperatura > f.temperatura_max || temperatura < f.temperatura_min || umidade < f.umidade_min || umidade > f.umidade_max;
}

/** "acima" | "abaixo" | "dentro" para a temperatura */
export function situacaoTemperatura(t: number, faixa?: Faixa | null): 'acima' | 'abaixo' | 'dentro' {
  const f = faixaOu(faixa);
  return t > f.temperatura_max ? 'acima' : t < f.temperatura_min ? 'abaixo' : 'dentro';
}
