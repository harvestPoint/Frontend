// Junta cada cultura com os lotes que a usam: área plantada, quantos lotes estão dentro da faixa ideal agora
// (pela última leitura de cada lote), alertas, dia do ciclo de cada lote e a próxima colheita prevista.
import type { Cultura, Lote } from '@/lib/api';

export type LoteNaCultura = {
  lote: Lote;
  dia: number | null;          // dia do ciclo (desde o plantio)
  temp: number | null;
  umid: number | null;
  dentro: boolean | null;      // última leitura dentro da faixa ideal da cultura
  colheita: Date | null;       // plantio + ciclo médio
};
export type FichaCultura = {
  c: Cultura;
  lotes: LoteNaCultura[];
  area: number;
  dentro: number;
  comLeitura: number;
  alertas: number;
  tempMedia: number | null;
  umidMedia: number | null;
  proxColheita: LoteNaCultura | null;
};

const DIA = 864e5;
const data = (iso?: string | null) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`) : null);
const media = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export function montarFichas(culturas: Cultura[], lotes: Lote[]): FichaCultura[] {
  const hoje = Date.now();
  return culturas.map((c) => {
    const ls: LoteNaCultura[] = lotes
      .filter((l) => l.cultura_id === c.id || (l.cultura_id == null && l.cultura === c.nome))
      .map((l) => {
        const plantio = data(l.data_plantio);
        const temp = l.ultima_temperatura != null ? Number(l.ultima_temperatura) : null;
        const umid = l.ultima_umidade != null ? Number(l.ultima_umidade) : null;
        const dentro = temp == null || umid == null ? null : temp >= c.temperatura_min && temp <= c.temperatura_max && umid >= c.umidade_min && umid <= c.umidade_max;
        return {
          lote: l,
          dia: plantio ? Math.max(0, Math.floor((hoje - plantio.getTime()) / DIA)) : null,
          temp, umid, dentro,
          colheita: plantio && c.ciclo_medio_dias ? new Date(plantio.getTime() + c.ciclo_medio_dias * DIA) : null,
        };
      });
    const futuras = ls.filter((x) => x.colheita).sort((a, b) => a.colheita!.getTime() - b.colheita!.getTime());
    return {
      c,
      lotes: ls,
      area: ls.reduce((a, x) => a + Number(x.lote.area_ha || x.lote.area || 0), 0),
      dentro: ls.filter((x) => x.dentro === true).length,
      comLeitura: ls.filter((x) => x.dentro !== null).length,
      alertas: ls.reduce((a, x) => a + (x.lote.alertas_ativos_count ?? 0), 0),
      tempMedia: media(ls.map((x) => x.temp).filter((v): v is number => v != null)),
      umidMedia: media(ls.map((x) => x.umid).filter((v): v is number => v != null)),
      proxColheita: futuras.find((x) => x.colheita!.getTime() >= hoje) ?? futuras[futuras.length - 1] ?? null,
    };
  });
}

/** separa "Manga Palmer" em espécie ("Manga") e variedade ("Palmer") */
export function separarNome(nome: string) {
  const [especie, ...resto] = nome.trim().split(/\s+/);
  return { especie: especie || nome, variedade: resto.join(' ') };
}
