// Guia técnico por espécie (Vale do São Francisco). Fontes:
//  Manga: Embrapa Semiárido, "Cultivo da Mangueira" (2004) — fases da Tommy Atkins em Petrolina, faixa 24–30 °C,
//         antracnose (Embrapa/Revista da Fruta 2022), exportação Europa nov–mar e EUA ago–nov.
//  Uva:   Embrapa Semiárido, "Cultivo da Videira"; Rev. Bras. Frutic. 2003 (Thompson: 103 dias, 1.442 graus-dia);
//         míldio no 1º semestre, oídio no 2º; exportação aos EUA set–dez (MAPA).
// O foco do sistema é manga e uva; outras culturas cadastradas usam o guia genérico abaixo.
// A duração das fases é proporcional; a tela ajusta ao ciclo cadastrado de cada cultura.
export type Fase = { nome: string; curto: string; dias: number; cor: string; dica?: string };
export type Guia = {
  cientifico?: string;
  resumo?: string;
  fases: Fase[];
  riscos: { nome: string; quando: string; icone: string }[];
  colheita: number[];   // meses (1–12) de colheita típica no Vale
  exportacao: number[]; // meses de janela de exportação
};

export const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const C = { prep: '#9b8ad6', flor: '#e7b4d8', fruto: '#7fc79a', cresc: '#5aa0e0', mat: '#e8b75a' };

const GUIAS: Record<string, Guia> = {
  manga: {
    cientifico: 'Mangifera indica',
    resumo: 'Faixa ideal de 24 a 30 °C. Noites amenas (≈18 °C) com dias de 28 °C favorecem a floração; com manejo de indução (estresse hídrico ou paclobutrazol) o Vale produz o ano todo.',
    fases: [
      { nome: 'Preparo e indução floral', curto: 'Indução', dias: 60, cor: C.prep, dica: 'Estresse hídrico ou paclobutrazol; 30 a 70 dias até a planta florir.' },
      { nome: 'Floração', curto: 'Flor', dias: 20, cor: C.flor, dica: 'Período crítico para antracnose e oídio: inspecione 2 a 3 vezes por semana.' },
      { nome: 'Fixação e queda natural dos frutos', curto: 'Fixação', dias: 39, cor: C.fruto },
      { nome: 'Desenvolvimento do fruto', curto: 'Fruto', dias: 51, cor: C.cresc, dica: 'Maior demanda de água (Kc 0,83).' },
      { nome: 'Maturação', curto: 'Maturação', dias: 39, cor: C.mat, dica: 'Ponto de colheita 110 a 120 dias após a floração; pico de 7,9 mm/dia de água.' },
    ],
    riscos: [
      { nome: 'Antracnose', quando: 'Umidade alta, água sobre a planta (chuva, orvalho, irrigação) e temperatura perto de 28 °C — principalmente na floração.', icone: 'coronavirus' },
      { nome: 'Oídio', quando: 'Floração no 2º semestre (época seca): inspecionar 2 a 3 vezes por semana.', icone: 'grain' },
      { nome: 'Calor extremo', quando: 'Acima de 48 °C a produção fica limitada.', icone: 'local_fire_department' },
    ],
    colheita: [10, 11, 12, 1],
    exportacao: [8, 9, 10, 11, 12, 1, 2, 3],
  },
  uva: {
    cientifico: 'Vitis vinifera',
    resumo: 'Faixa ideal de 20 a 30 °C (fotossíntese máxima entre 25 e 30 °C). Ciclo de 90 a 130 dias da poda à colheita, até 2,5 safras por ano no Vale; a Thompson leva em média 103 dias.',
    fases: [
      { nome: 'Poda e brotação', curto: 'Brotação', dias: 20, cor: C.prep },
      { nome: 'Crescimento até a floração', curto: 'Até flor', dias: 18, cor: C.cresc, dica: 'Da 5ª–6ª folha até o início da floração (≈18 dias na Thompson).' },
      { nome: 'Floração e frutificação', curto: 'Flor/bagas', dias: 25, cor: C.flor, dica: 'Logo após a floração é o período crítico do míldio.' },
      { nome: 'Crescimento das bagas', curto: 'Bagas', dias: 18, cor: C.fruto, dica: 'Da meia baga ao início da maturação: 15 a 21 dias.' },
      { nome: 'Maturação', curto: 'Maturação', dias: 33, cor: C.mat, dica: 'Fase mais longa (até 33 dias). Calor de 35–40 °C queima bagas expostas.' },
    ],
    riscos: [
      { nome: 'Míldio', quando: '1º semestre, com umidade alta e chuvas contínuas; crítico logo após a floração.', icone: 'water_drop' },
      { nome: 'Oídio', quando: 'Clima seco do 2º semestre.', icone: 'grain' },
      { nome: 'Rachadura de bagas', quando: 'Mudanças bruscas de temperatura e umidade.', icone: 'broken_image' },
      { nome: 'Queima de bagas', quando: 'Temperatura de 35 a 40 °C com cachos expostos ao sol.', icone: 'local_fire_department' },
    ],
    colheita: [9, 10, 11, 12],
    exportacao: [9, 10, 11, 12],
  },
};

const GENERICO: Guia = {
  fases: [
    { nome: 'Estabelecimento', curto: 'Início', dias: 25, cor: C.prep },
    { nome: 'Crescimento', curto: 'Crescimento', dias: 35, cor: C.cresc },
    { nome: 'Floração', curto: 'Flor', dias: 15, cor: C.flor },
    { nome: 'Frutificação', curto: 'Fruto', dias: 15, cor: C.fruto },
    { nome: 'Maturação', curto: 'Maturação', dias: 10, cor: C.mat },
  ],
  riscos: [],
  colheita: [],
  exportacao: [],
  resumo: 'Sem guia técnico para esta espécie: as fases abaixo são uma divisão genérica do ciclo cadastrado.',
};

export function guiaDe(nome: string): Guia {
  const esp = (nome || '').trim().split(/\s+/)[0].toLowerCase();
  return GUIAS[esp] ?? GENERICO;
}
