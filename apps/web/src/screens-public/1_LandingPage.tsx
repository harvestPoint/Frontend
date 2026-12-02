// Landing pública · direção "Campo e painel" (tema claro).
// Hero com o Dashboard real, faixa "Dados de", três capítulos (Clima, Lote,
// Mercado) com telas reais, Como funciona e menu no celular. Só descreve o que o produto faz de verdade hoje.
// Rota "/" para visitante deslogado; quem já está logado continua indo direto
// para o Dashboard (ver RootGate em routes/index.tsx).
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import './legal.css';
import Logo from '@/components/Logo';

// ---------------------------------------------------------------------------
// Conteúdo da página. Números de exportação: Comex Stat, nov/2025 a out/2026 (conferidos em 26/11/2026).
// ---------------------------------------------------------------------------
interface Capitulo { id: 'clima' | 'lote' | 'mercado'; sobre: string; titulo: string; texto: string; itens: string[]; tela: 'clima' | 'lote' | 'exportacao'; alt: string; h: number }
const capitulos: Capitulo[] = [
  { id: 'clima', sobre: '01 · CLIMA', titulo: 'O clima do lote, ao lado do clima da região.', texto: 'A previsão regional diz pouco sobre um talhão específico. O kit ESP32 mede o ar no próprio lote e o painel mostra a diferença.', itens: ['Leitura a cada 15 segundos', 'Previsão de 7 dias do Open-Meteo', 'Diferença lote × região em °C e umidade'], tela: 'clima', alt: 'Clima da região comparado ao clima medido no hectare, com a previsão de 7 dias', h: 532 },
  { id: 'lote', sobre: '02 · LOTE', titulo: 'Decisão por talhão, não pela média da fazenda.', texto: 'Cada lote tem o ciclo da cultura, as condições de agora e o histórico. Fora da faixa ideal, vira alerta.', itens: ['Colheita estimada com nível de confiança', 'Alertas pela faixa de cada cultura', 'Gráfico e leituras recentes do lote'], tela: 'lote', alt: 'Detalhe do Lote B2 com temperatura, umidade, ciclo da cultura, colheita estimada, gráfico das leituras e alertas recentes', h: 1180 },
  { id: 'mercado', sobre: '03 · MERCADO', titulo: 'Do pé de manga ao porto de saída.', texto: 'A janela de colheita é comparada com os meses de pico da exportação brasileira, com câmbio e preço médio do dia.', itens: ['Volume exportado por mês (Comex Stat)', 'Dólar oficial e preço médio FOB', 'Na manga, 89,7 % do volume saiu por via marítima (nov/2025 a out/2026)'], tela: 'exportacao', alt: 'Janela de exportação com volume médio exportado por mês, preço FOB, principais destinos e o encaixe da colheita dos lotes', h: 1140 },
];

// [ícone, título, texto] dos três passos de "Como funciona"
const passos: [string, string, string][] = [
  ['sensors', 'Mede no lote', 'O kit ESP32 envia temperatura e umidade do ar pelo Wi-Fi.'],
  ['notifications_active', 'Compara e avisa', 'Cada leitura é comparada com a faixa ideal da cultura.'],
  ['event_available', 'Ajuda a decidir', 'Janela de colheita cruzada com clima e mercado.'],
];

interface Persona { icone: string; nome: string; texto: string; curto: string }
const personas: Persona[] = [
  { icone: 'agriculture', nome: 'Produtor', texto: 'Acompanha as próprias fazendas e decide quando colher com dado do lote, não só pela previsão da região.', curto: 'Decide a colheita com dado do lote.' },
  { icone: 'engineering', nome: 'Técnico de campo', texto: 'Acompanha várias propriedades e vai direto ao lote que saiu da faixa, sem rodar todos eles.', curto: 'Vai direto ao lote fora da faixa.' },
];

interface Numero { icone: string; valor: number; unidade?: string; legenda: string }
const numeros: Numero[] = [
  { icone: 'local_shipping', valor: 398, unidade: ' mil t', legenda: 'de manga e uva exportadas pelo Brasil em 12 meses' },
  { icone: 'calendar_month', valor: 65, unidade: ' %', legenda: 'da uva exportada saiu em outubro e novembro' },
  { icone: 'partly_cloudy_day', valor: 7, unidade: ' dias', legenda: 'de previsão ao lado da leitura do lote' },
  { icone: 'verified', valor: 3, legenda: 'fontes públicas: Comex Stat, Banco Central e Open-Meteo' },
];

// [ícone, título, texto] de "Tudo num só lugar": só o que o sistema já faz hoje
const recursos: [string, string, string][] = [
  ['notifications_active', 'Alertas e notificações', 'Leitura fora da faixa da cultura vira alerta na hora, com uma central de notificações no topo da tela.'],
  ['event_available', 'Janela de colheita', 'O sistema estima quando colher cada lote, com nível de confiança. Você aceita ou rejeita a recomendação.'],
  ['public', 'Janela de exportação', 'Mostra se a sua colheita cai nos meses de pico da exportação de manga e uva.'],
  ['payments', 'Mercado e preços', 'Cotações por cultura lançadas pelo técnico de campo e o dólar oficial do dia.'],
  ['local_shipping', 'Logística', 'Por onde a fruta sai do Brasil: via de transporte e porto ou aeroporto de saída.'],
  ['sensors', 'Console de sensores', 'Cada kit ESP32 com o lote ligado, a última leitura e se está enviando dados.'],
  ['map', 'Fazendas no mapa', 'Propriedades e lotes com localização no mapa e imagem de satélite.'],
  ['download', 'Leituras em planilha', 'Exporte as leituras em CSV para guardar, analisar ou mandar para o técnico.'],
];

// Perguntas frequentes: [pergunta, resposta]
const duvidas: [string, string][] = [
  ['Preciso ter o kit ESP32 para começar?', 'Não. Com a fazenda e os lotes cadastrados você já vê o clima da região, a janela de colheita e os dados de exportação. O sensor entra para medir o ar dentro do lote e liberar os alertas.'],
  ['Quais culturas o sistema acompanha?', 'Manga e uva, as principais do Vale, com faixa ideal de temperatura e umidade para cada variedade. Outras culturas podem ser cadastradas na tela de Culturas.'],
  ['De onde vêm os números de exportação e de clima?', 'Exportação do Comex Stat (MDIC), dólar da PTAX do Banco Central e previsão do tempo do Open-Meteo. São fontes públicas e oficiais, e cada tela mostra a data da última atualização.'],
  ['Quem vê os dados da minha fazenda?', 'O produtor vê só as próprias fazendas. Técnicos de campo cadastrados também acompanham as propriedades, para orientar o produtor.'],
  ['Funciona no celular?', 'Sim. O painel se ajusta à tela do celular e tem tema claro e escuro.'],
];

// Fontes dos dados (linha pequena no rodapé): só texto e ícone, sem logos de terceiros.
const fontes = [
  { icone: 'sensors', texto: 'Sensor ESP32 no lote' },
  { icone: 'partly_cloudy_day', texto: 'Open-Meteo' },
  { icone: 'account_balance', texto: 'Banco Central · PTAX' },
  { icone: 'public', texto: 'Comex Stat · MDIC' },
];


// ---------------------------------------------------------------------------
// Estilos: responsivo, revelação ao rolar e hover (inline não alcança).
// ---------------------------------------------------------------------------
const LANDING_CSS = `
  .lp { --gut: max(64px, calc((100% - 1312px) / 2)); --lp-head-h: 76px; background: #FFFDF8; color: #221F18; font-family: Inter, sans-serif; -webkit-font-smoothing: antialiased; }
  .lp [id] { scroll-margin-top: calc(var(--lp-head-h) + 16px); }
  .lp button { font-family: inherit; }
  .lp-reset { background: none; border: 0; padding: 0; margin: 0; color: inherit; font: inherit; cursor: pointer; }
  .lp-hover { transition: background 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out, box-shadow 150ms ease-out; cursor: pointer; }
  .lp-btn-primary:hover { background: #4A6950 !important; }
  .lp-btn-sec:hover { border-color: #5C7F62 !important; }
  .lp-btn-ghost:hover { border-color: #FFFDF8 !important; background: rgba(255,253,248,.08) !important; }
    .lp-reveal { opacity: 0; transform: translateY(12px); transition: opacity 500ms ease-out, transform 500ms ease-out; }
  .lp-reveal.in { opacity: 1; transform: none; }
  .lp button:focus-visible, .lp a:focus-visible { outline: 2px solid #5C7F62; outline-offset: 2px; }

  /* texto longo (desktop) x curto (celular) */
  .lp-m { display: none !important; }

  /* Cabeçalho A: transparente sobre a foto do hero; ao rolar (ou com o menu
     do celular aberto) vira barra clara. Fica fixo e fora do fluxo, por isso
     o hero começa atrás dele. */
  .lp-head { position: fixed; top: 0; left: 0; right: 0; z-index: 50; border-bottom: 1px solid transparent; transition: background-color 200ms ease-out, box-shadow 200ms ease-out, border-color 200ms ease-out; }
  .lp-head.topo { background-color: rgba(0,0,0,0); border-bottom-color: rgba(255,255,255,.12); }
  .lp-head.scrolled { background-color: rgba(251,250,246,.92); -webkit-backdrop-filter: saturate(1.4) blur(12px); backdrop-filter: saturate(1.4) blur(12px); border-bottom-color: #ECEAE3; box-shadow: 0 6px 20px rgba(34,31,24,.07); }
  .lp-top { height: var(--lp-head-h); display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 var(--gut); }
  .lp-head.topo .lp-nav-links { color: rgba(255,255,255,.82); }
  .lp-head.topo .lp-nav:hover, .lp-head.topo .lp-nav.ativo { color: #FFFFFF; }
  .lp-head.topo .lp-nav.ativo { border-bottom-color: #6FA176; }
  .lp-head.topo .lp-sep { background: rgba(255,255,255,.25); }
  .lp-head.topo .lp-btn-entrar { border-color: rgba(255,255,255,.45) !important; color: #FFFFFF !important; }
  .lp-head.topo .lp-btn-entrar:hover { border-color: #FFFFFF !important; background: rgba(255,255,255,.08) !important; }
  .lp-head.topo .lp-btn-criar { background: #FFFFFF !important; color: #1E3A2C !important; }
  .lp-head.topo .lp-btn-criar:hover { background: #E9F1E8 !important; }
  .lp-head.topo .lp-menu-btn { color: #FFFFFF; border-color: rgba(255,255,255,.45); }
  .lp-logo { display: flex; align-items: center; gap: 10px; }
  .lp-logo-box { width: 36px; height: 36px; border-radius: 10px; background: #E6EEE3; display: flex; align-items: center; justify-content: center; }
  .lp-logo-txt { font-family: 'Plus Jakarta Sans', Inter, sans-serif; font-size: 17px; font-weight: 800; }
  .lp-nav-links { display: flex; align-items: stretch; gap: 32px; height: var(--lp-head-h); font-size: 14px; font-weight: 400; color: #4A4538; }
  .lp-nav { height: var(--lp-head-h); padding: 0 2px; display: flex; align-items: center; border-bottom: 2px solid transparent; margin-bottom: -1px; }
  .lp-nav:hover { color: #221F18; }
  .lp-nav.ativo { color: #4A6950; font-weight: 600; border-bottom-color: #4A6950; }
  .lp-actions { display: flex; align-items: center; justify-content: flex-end; gap: 12px; }
  .lp-sep { width: 1px; height: 24px; background: #E3DDCF; margin-right: 4px; }
  .lp-menu-btn { display: none; width: 44px; height: 44px; border-radius: 12px; border: 1px solid #D8D1C0; background: transparent; color: #221F18; align-items: center; justify-content: center; justify-self: end; }
  .lp-menu { display: none; position: absolute; left: 0; right: 0; top: 100%; background: #FFFDF8; border-bottom: 1px solid #E3DDCF; box-shadow: 0 16px 32px rgba(34,31,24,.10); padding: 8px 20px 20px; }
  .lp-menu-link { width: 100%; height: 48px; display: flex; align-items: center; justify-content: space-between; font-size: 16px; color: #221F18; border-bottom: 1px solid #EFEBE0; text-align: left; }
  .lp-menu-link.ativo { color: #4A6950; font-weight: 600; }

  /* Hero: texto à esquerda e o Dashboard real à direita, numa moldura de
     navegador que sobe ao abrir a página. O degradê do topo deixa o
     cabeçalho transparente legível. */
  .lp-hero { position: relative; overflow: hidden; background-color: #0E1A12; background-image: url('/images/hero-fundo-1440.jpg'); background-size: cover; background-position: center 40%; }
  @media (min-width: 1441px), (min-resolution: 1.5dppx) { .lp-hero { background-image: url('/images/hero-fundo-2880.jpg'); } }
  .lp-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(10,22,14,.55) 0%, rgba(10,22,14,0) 22%), linear-gradient(100deg, rgba(10,22,14,.93) 0%, rgba(10,22,14,.74) 42%, rgba(10,22,14,.38) 100%); }
  .lp-hero-in { position: relative; min-height: 720px; display: grid; grid-template-columns: .95fr 1.15fr; gap: 56px; align-items: center; padding: calc(var(--lp-head-h) + 74px) var(--gut) 90px; }
  .lp-sobre { font-size: 12px; font-weight: 700; letter-spacing: .14em; color: #A9C9AE; }
  .lp-h1 { margin: 18px 0 0; font-family: Newsreader, Georgia, serif; font-size: 72px; line-height: 72px; font-weight: 500; letter-spacing: -.01em; color: #FFFDF8; }
  .lp-hero-p { margin: 22px 0 0; font-size: 19px; line-height: 29px; color: rgba(255,255,255,.84); max-width: 470px; text-wrap: pretty; }
  .lp-hero-btns { display: flex; gap: 12px; margin-top: 32px; flex-wrap: wrap; }
  .lp-provas { display: flex; flex-wrap: wrap; gap: 10px 26px; margin-top: 40px; font-size: 14px; color: rgba(255,255,255,.72); }
  .lp-provas span { display: inline-flex; align-items: center; gap: 8px; }
  .lp-palco { position: relative; perspective: 1600px; }
  .lp-brilho { position: absolute; top: -60px; right: -40px; width: 520px; height: 420px; background: radial-gradient(closest-side, rgba(111,161,118,.35), transparent); pointer-events: none; }
  .lp-painel { position: relative; background: #FFFFFF; border-radius: 14px; overflow: hidden; border: 1px solid rgba(255,255,255,.18); box-shadow: 0 40px 90px rgba(0,0,0,.45); transform-origin: 50% 100%; animation: lpSobe 1.1s cubic-bezier(.2,.7,.2,1) .15s both; }
  .lp-painel-barra { height: 34px; display: flex; align-items: center; gap: 7px; padding: 0 14px; background: #F3F2EE; border-bottom: 1px solid #E7E5DE; }
  .lp-painel-barra i { width: 10px; height: 10px; border-radius: 50%; background: #D9D7CF; }
  .lp-painel-url { margin-left: 14px; height: 20px; padding: 0 10px; border-radius: 6px; background: #FFFFFF; border: 1px solid #E7E5DE; font-size: 11.5px; color: #8B8D82; display: flex; align-items: center; }
  .lp-painel img { display: block; width: 100%; height: auto; }
  .lp-hero-txt > * { animation: lpTexto .7s ease-out both; }
  .lp-hero-txt > :nth-child(2) { animation-delay: .08s; } .lp-hero-txt > :nth-child(3) { animation-delay: .16s; }
  .lp-hero-txt > :nth-child(4) { animation-delay: .24s; } .lp-hero-txt > :nth-child(5) { animation-delay: .32s; }
  @keyframes lpSobe { from { opacity: 0; transform: translateY(90px) rotateX(10deg) scale(.97); } to { opacity: 1; transform: none; } }
  @keyframes lpTexto { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }



  .lp-sec { display: grid; grid-template-columns: repeat(12, 1fr); gap: 32px; align-items: center; padding: 96px var(--gut); }
  .lp-sec.lote { background: #F5F2EA; }
  .lp-sec.mercado { padding: 96px var(--gut) 120px; }
  .lp-c6L { grid-column: 1 / span 6; } .lp-c6R { grid-column: 7 / span 6; }
  .lp-c5L { grid-column: 1 / span 5; } .lp-c5R { grid-column: 8 / span 5; grid-row: 1; }
  .lp-c7L { grid-column: 1 / span 7; grid-row: 1; } .lp-c7R { grid-column: 6 / span 7; }
  .lp-tela { border-radius: 12px; overflow: hidden; border: 1px solid #E7E5DE; background: #FFFFFF; box-shadow: 0 18px 44px rgba(20,30,22,.14); }
  .lp-tela img { display: block; width: 100%; height: auto; }
  .lp-check { display: flex; gap: 10px; align-items: flex-start; margin-top: 12px; font-size: 16px; line-height: 24px; color: #33352E; }
  .lp-como { display: grid; grid-template-columns: .9fr 2fr; gap: 56px; align-items: start; padding: 84px var(--gut); background: #1E3A2C; color: #FFFFFF; }
  .lp-passos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 22px; }
  .lp-passo { border-top: 2px solid #6FA176; padding-top: 22px; }
  .lp-passo h3 { margin: 14px 0 8px; font-family: 'Plus Jakarta Sans', Inter, sans-serif; font-size: 20px; }
  .lp-passo p { margin: 0; color: rgba(255,255,255,.75); font-size: 15px; line-height: 23px; }
  .lp-h2 { margin: 14px 0 0; font-family: 'Plus Jakarta Sans', Inter, sans-serif; font-size: 40px; line-height: 46px; font-weight: 700; letter-spacing: -.025em; }
  .lp-p { margin: 20px 0 0; font-size: 17px; line-height: 27px; color: #4A4538; }


  .lp-personas { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
  .lp-persona { border: 1px solid #E7E5DE; border-radius: 16px; background: #FFFFFF; padding: 36px; }
  .lp-quem { padding: 104px var(--gut); }
  .lp-nums { padding: 64px var(--gut); background: #F5F2EA; border-top: 1px solid #E3DDCF; display: grid; grid-template-columns: repeat(4, 1fr); gap: 32px; }
  .lp-num-cell { padding-left: 24px; border-left: 1px solid #E3DDCF; }
  .lp-num-cell:first-child { padding-left: 0; border-left: 0; }
  .lp-num { margin-top: 12px; font-family: 'Plus Jakarta Sans', Inter, sans-serif; font-size: 44px; line-height: 48px; font-weight: 800; letter-spacing: -.025em; font-variant-numeric: tabular-nums; color: #1F211D; }
  .lp-cta { position: relative; background-color: #0E1A12; background-image: linear-gradient(rgba(14,26,18,.78), rgba(14,26,18,.78)), url('/images/hero-fundo-1440.jpg'); background-size: cover; background-position: center 70%; color: #FFFDF8; padding: 104px var(--gut); text-align: center; }
  .lp-cta-h { margin: 0; font-family: Newsreader, Georgia, serif; font-size: 56px; line-height: 60px; font-weight: 500; letter-spacing: -.01em; }
  .lp-cta-p { margin: 14px 0 0; font-size: 18px; line-height: 27px; color: rgba(255,255,255,.82); }
  .lp-cta-btns { display: flex; gap: 12px; justify-content: center; margin-top: 32px; flex-wrap: wrap; }
  .lp-rodape { position: relative; background: #FFFFFF; border-top: 1px solid #ECEAE3; padding: 72px var(--gut) 0; color: #55574E; }
  .lp-rodape-topo { display: flex; flex-direction: column; align-items: center; text-align: center; max-width: 860px; margin: 0 auto; }
  .lp-rodape-frase { margin: 26px 0 0; font-family: Newsreader, Georgia, serif; font-size: 48px; line-height: 52px; font-weight: 500; letter-spacing: -.01em; color: #254F3E; text-wrap: balance; }
  .lp-rodape-p { margin: 22px 0 0; max-width: 760px; font-size: 18px; line-height: 29px; color: #55574E; text-wrap: pretty; }
  .lp-rodape-dados { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px 22px; margin-top: 56px; padding-top: 20px; border-top: 1px solid #ECEAE3; font-size: 13px; color: #6B6D63; }
  .lp-rodape-dados-rot { font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: #8B8D82; }
  .lp-rodape-dado { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .lp-rodape-fim { display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-top: 18px; padding: 18px 0 28px; border-top: 1px solid #ECEAE3; font-size: 13px; color: #8B8D82; }
  .lp-tab-scroll { overflow-x: auto; }
  .lp-rec { padding: 104px var(--gut); background: #FFFDF8; border-top: 1px solid #ECEAE3; }
  .lp-rec-topo { max-width: 680px; }
  .lp-rec-grade { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; margin-top: 48px; }
  .lp-rec-card { border: 1px solid #E7E5DE; border-radius: 16px; background: #FFFFFF; padding: 26px; }
  .lp-rec-ic { width: 44px; height: 44px; border-radius: 12px; background: #E9F1E8; display: flex; align-items: center; justify-content: center; }
  .lp-rec-card h3 { margin: 18px 0 8px; font-family: 'Plus Jakarta Sans', Inter, sans-serif; font-size: 18px; line-height: 24px; font-weight: 700; color: #221F18; }
  .lp-rec-card p { margin: 0; font-size: 15px; line-height: 23px; color: #55574E; }
  .lp-faq { display: grid; grid-template-columns: .8fr 1.4fr; gap: 64px; align-items: start; padding: 104px var(--gut); background: #F5F2EA; border-top: 1px solid #E3DDCF; }
  .lp-faq-lista { border-top: 1px solid #DDD6C6; }
  .lp-faq-item { border-bottom: 1px solid #DDD6C6; }
  .lp-faq-item summary { list-style: none; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 22px 0; font-family: 'Plus Jakarta Sans', Inter, sans-serif; font-size: 18px; line-height: 25px; font-weight: 600; color: #221F18; }
  .lp-faq-item summary::-webkit-details-marker { display: none; }
  .lp-faq-item summary:focus-visible { outline: 2px solid #5C7F62; outline-offset: 2px; }
  .lp-faq-mais { flex-shrink: 0; color: #4A6950; transition: transform 200ms ease-out; }
  .lp-faq-item[open] .lp-faq-mais { transform: rotate(45deg); }
  .lp-faq-item p { margin: -6px 0 22px; max-width: 640px; font-size: 16px; line-height: 25px; color: #4A4538; }

  /* ----- Movimento: entrada em sequência, telas que sobem, linhas que se desenham ----- */
  .lp-prog { position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: #6FA176; transform-origin: 0 50%; transform: scaleX(0); pointer-events: none; }
  .lp-st { opacity: 0; transform: translateY(18px); transition: opacity 650ms cubic-bezier(.2,.7,.2,1), transform 650ms cubic-bezier(.2,.7,.2,1); transition-delay: calc(var(--i, 0) * 80ms + 100ms); }
  .lp-reveal.in .lp-st { opacity: 1; transform: none; }
  .lp-tela-anim { opacity: 0; transform: translateY(40px) scale(.96); transition: opacity 900ms ease-out 200ms, transform 1100ms cubic-bezier(.16,.8,.2,1) 200ms; }
  .lp-reveal.in .lp-tela-anim { opacity: 1; transform: none; }
  .lp-tela { transition: transform 300ms ease-out, box-shadow 300ms ease-out; }
  .lp-tela:hover { transform: translateY(-6px); box-shadow: 0 30px 64px rgba(20,30,22,.2); }
  .lp-check .lp-ok { display: inline-flex; transform: scale(0); transition: transform 450ms cubic-bezier(.3,1.6,.5,1); transition-delay: calc(var(--i, 0) * 110ms + 450ms); }
  .lp-reveal.in .lp-check .lp-ok { transform: scale(1); }
  .lp-rec-card { height: 100%; box-sizing: border-box; transition: transform 250ms ease-out, box-shadow 250ms ease-out, border-color 250ms ease-out; }
  .lp-rec-card:hover { transform: translateY(-5px); border-color: #C9DCC9; box-shadow: 0 18px 40px rgba(20,30,22,.10); }
  .lp-rec-ic { transition: background 250ms ease-out, transform 250ms ease-out; }
  .lp-rec-ic span { transition: color 250ms ease-out; }
  .lp-rec-card:hover .lp-rec-ic { background: #3F6B4A; transform: rotate(-6deg); }
  .lp-rec-card:hover .lp-rec-ic span { color: #FFFFFF !important; }
  .lp-persona { transition: transform 250ms ease-out, box-shadow 250ms ease-out, border-color 250ms ease-out; }
  .lp-persona:hover { transform: translateY(-4px); border-color: #C9DCC9; box-shadow: 0 18px 40px rgba(20,30,22,.08); }
  .lp-passo { position: relative; border-top-color: transparent !important; }
  .lp-passo::before { content: ''; position: absolute; top: -2px; left: 0; right: 0; height: 2px; background: #6FA176; transform: scaleX(0); transform-origin: 0 50%; transition: transform 900ms cubic-bezier(.2,.7,.2,1); transition-delay: calc(var(--i, 0) * 220ms + 200ms); }
  .lp-reveal.in .lp-passo::before { transform: scaleX(1); }
  .lp-seta { display: inline-flex; transition: transform 200ms ease-out; }
  .lp-btn-primary:hover .lp-seta { transform: translateX(4px); }
  .lp-faq { interpolate-size: allow-keywords; }
  .lp-faq-item::details-content { block-size: 0; overflow: hidden; transition: block-size 320ms ease-out, content-visibility 320ms allow-discrete; }
  .lp-faq-item[open]::details-content { block-size: auto; }
  .lp-faq-item summary { transition: color 150ms ease-out; }
  .lp-faq-item summary:hover { color: #3F6B4A; }
  .lp-paralaxe { will-change: transform; }
  @media (max-width: 1100px) {
    .lp { --gut: 32px; }
    .lp-nav-links { gap: 18px; }
    .lp-rec-grade { grid-template-columns: repeat(2, 1fr); }
  }
  @media (max-width: 899px) {
    .lp { --gut: 20px; --lp-head-h: 59px; }
    .lp-d { display: none !important; }
    .lp-m { display: inline !important; }
    .lp-top { grid-template-columns: 1fr auto; }
    .lp-logo { gap: 8px; }
    .lp-logo-box { width: 32px; height: 32px; border-radius: 9px; }
    .lp-logo-txt { font-size: 16px; }
    .lp-nav-links, .lp-sep, .lp-actions { display: none; }
    .lp-menu-btn { display: flex; }
    .lp-menu.aberto { display: block; }
    .lp-hero { background-image: url('/images/hero-fundo-900.jpg'); background-position: 40% center; }
    .lp-scrim { background: linear-gradient(180deg, rgba(10,22,14,.6) 0%, rgba(10,22,14,.82) 60%, rgba(10,22,14,.9) 100%); }
    .lp-hero-in { grid-template-columns: 1fr; gap: 36px; min-height: 0; padding: calc(var(--lp-head-h) + 40px) var(--gut) 56px; }
    .lp-h1 { margin-top: 14px; font-size: 44px; line-height: 46px; }
    .lp-hero-p { margin-top: 14px; font-size: 16px; line-height: 24px; max-width: none; }
    .lp-hero-btns { display: grid; gap: 10px; margin-top: 22px; }
    .lp-hero-btns button { width: 100%; justify-content: center; }
    .lp-provas { margin-top: 24px; gap: 8px 18px; font-size: 13px; }
    .lp-brilho { display: none; }
    .lp-sec, .lp-sec.mercado { grid-template-columns: 1fr; padding-top: 56px; padding-bottom: 56px; gap: 24px; }
    .lp-c6L, .lp-c6R, .lp-c5L, .lp-c5R, .lp-c7L, .lp-c7R { grid-column: 1 / -1; grid-row: auto; }
    .lp-como, .lp-passos { grid-template-columns: 1fr; gap: 28px; }
    .lp-como { padding-top: 56px; padding-bottom: 56px; }
    .lp-txt { order: -1; }
    .lp-h2 { margin-top: 10px; font-size: 32px; line-height: 36px; }
    .lp-p { margin-top: 12px; font-size: 16px; line-height: 24px; }
    .lp-personas { grid-template-columns: 1fr; gap: 14px; }
    .lp-persona { padding: 24px; }
    .lp-quem { padding-top: 56px; padding-bottom: 56px; }
    .lp-nums { padding-top: 44px; padding-bottom: 44px; grid-template-columns: 1fr 1fr; row-gap: 28px; }
    .lp-num-cell, .lp-num-cell:first-child { border-left: 0; padding-left: 0; }
    .lp-num { font-size: 34px; line-height: 38px; }
    .lp-cta { padding: 64px var(--gut); background-image: linear-gradient(rgba(14,26,18,.8), rgba(14,26,18,.8)), url('/images/hero-fundo-900.jpg'); }
    .lp-cta-h { font-size: 34px; line-height: 38px; }
    .lp-cta-p { font-size: 16px; line-height: 24px; }
    .lp-cta-btns { display: grid; gap: 10px; }
    .lp-cta-btns button { width: 100%; }
    .lp-rodape { padding-top: 48px; }
    .lp-rodape-frase { font-size: 32px; line-height: 36px; }
    .lp-rodape-p { font-size: 16px; line-height: 25px; }
    .lp-rodape-fim { justify-content: center; text-align: center; }
    .lp-rec, .lp-faq { padding-top: 56px; padding-bottom: 56px; }
    .lp-rec-grade { grid-template-columns: 1fr; gap: 12px; margin-top: 28px; }
    .lp-rec-card { padding: 20px; display: grid; grid-template-columns: 44px 1fr; column-gap: 16px; }
    .lp-rec-card h3 { margin: 0 0 4px; align-self: center; }
    .lp-rec-card p { grid-column: 2; }
    .lp-faq { grid-template-columns: 1fr; gap: 24px; }
    .lp-faq-item summary { font-size: 16px; line-height: 23px; padding: 18px 0; }
    .lp-faq-item p { font-size: 15px; line-height: 23px; }
    .lp-rodape-dados { margin-top: 40px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .lp-reveal { opacity: 1; transform: none; transition: none; }
    .lp-painel, .lp-hero-txt > * { animation: none; }
    .lp-hover, .lp-head { transition: none; }
    .lp-st, .lp-tela-anim, .lp-check .lp-ok { opacity: 1; transform: none; transition: none; }
    .lp-passo::before { transform: none; transition: none; }
    .lp-tela, .lp-rec-card, .lp-rec-ic, .lp-persona, .lp-seta, .lp-faq-item::details-content { transition: none; }
    .lp-tela:hover, .lp-rec-card:hover, .lp-persona:hover, .lp-rec-card:hover .lp-rec-ic { transform: none; }
    .lp-prog { display: none; }
  }
`;

// ---------------------------------------------------------------------------
// Peças pequenas
// ---------------------------------------------------------------------------
function Ic({ nome, size = 18, color }: { nome: string; size?: number; color?: string }) {
  return (
    <span aria-hidden="true" style={{ fontFamily: "'Material Symbols Outlined'", fontFeatureSettings: "'liga'", fontSize: `${size}px`, lineHeight: 1, color }}>
      {nome}
    </span>
  );
}

const sobrelinha: CSSProperties = { fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', color: '#6A6455' };
const fontLabel = "'Plus Jakarta Sans', Inter, sans-serif";

// [rótulo, id da seção] do header, na ordem da página
const SECOES: [string, string][] = [['Clima', 'clima'], ['Lote', 'lote'], ['Mercado', 'mercado'], ['Recursos', 'recursos'], ['Dúvidas', 'duvidas']];
const rolar = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

// Tela real do sistema (captura da conta de demonstração), carregada sob demanda
function Tela({ nome, alt, h }: { nome: 'clima' | 'lote' | 'exportacao'; alt: string; h: number }) {
  return (
    <div className="lp-tela">
      <img
        src={`/images/landing/${nome}-1440.webp`}
        srcSet={`/images/landing/${nome}-720.webp 720w, /images/landing/${nome}-1440.webp 1440w`}
        sizes="(max-width: 899px) 92vw, 680px"
        width={1440}
        height={h}
        loading="lazy"
        decoding="async"
        alt={alt}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------
export default function LandingPage() {
  const navigate = useNavigate();
  const numsRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const progRef = useRef<HTMLDivElement>(null);
  const palcoRef = useRef<HTMLDivElement>(null);
  const [rolou, setRolou] = useState(false);
  const [ativo, setAtivo] = useState<string>('');
  const [menuAberto, setMenuAberto] = useState(false);

  // Header: sombra ao rolar e destaque da seção em tela.
  useEffect(() => {
    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let quadro = 0;
    // barra de progresso da leitura e leve paralaxe do painel do hero (só no computador)
    const movimento = () => {
      quadro = 0;
      const y = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (progRef.current) progRef.current.style.transform = `scaleX(${total > 0 ? Math.min(1, y / total) : 0})`;
      if (palcoRef.current && !reduz && window.innerWidth > 899 && y < 1000) palcoRef.current.style.transform = `translate3d(0, ${(-y * 0.08).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      setRolou(window.scrollY > 8);
      if (!quadro) quadro = requestAnimationFrame(movimento);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAtivo(e.target.id); }), { rootMargin: '-40% 0px -55% 0px' });
      SECOES.forEach(([, id]) => { const el = document.getElementById(id); if (el) io!.observe(el); });
    }
    return () => { window.removeEventListener('scroll', onScroll); io?.disconnect(); cancelAnimationFrame(quadro); };
  }, []);

  // Menu do celular: Esc fecha e devolve o foco ao botão.
  useEffect(() => {
    if (!menuAberto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenuAberto(false); menuBtnRef.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuAberto]);

  useEffect(() => {
    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Revelação ao rolar: fade + 12px, uma vez por seção.
    const alvos = Array.from(document.querySelectorAll<HTMLElement>('.lp-reveal'));
    let ioReveal: IntersectionObserver | null = null;
    if (reduz || typeof IntersectionObserver === 'undefined') {
      alvos.forEach((el) => el.classList.add('in'));
    } else {
      ioReveal = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); ioReveal?.unobserve(e.target); }
      }), { threshold: 0.15 });
      alvos.forEach((el) => ioReveal!.observe(el));
    }

    // Contadores: 0 → valor em 700ms, uma vez, quando a faixa entra na tela.
    const faixa = numsRef.current;
    const nums = faixa ? Array.from(faixa.querySelectorAll<HTMLElement>('[data-alvo]')) : [];
    let ioNums: IntersectionObserver | null = null;
    let raf = 0;
    if (faixa && !reduz && typeof IntersectionObserver !== 'undefined') {
      const fmt = (el: HTMLElement, v: number) => { el.textContent = Math.round(v).toLocaleString('pt-BR') + (el.dataset.unidade ?? ''); };
      nums.forEach((el) => fmt(el, 0));
      ioNums = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return;
        ioNums?.disconnect();
        const ini = performance.now();
        const passo = (t: number) => {
          const p = Math.min(1, (t - ini) / 700);
          const suave = 1 - Math.pow(1 - p, 3);
          nums.forEach((el) => fmt(el, Number(el.dataset.alvo) * suave));
          if (p < 1) raf = requestAnimationFrame(passo);
        };
        raf = requestAnimationFrame(passo);
      }, { threshold: 0.4 });
      ioNums.observe(faixa);
    }

    return () => { ioReveal?.disconnect(); ioNums?.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  const irPara = (id: string) => { setMenuAberto(false); rolar(id); };
  // Barra clara quando a página rolou ou o menu do celular está aberto
  const solido = rolou || menuAberto;
  return (
    <div className="lp hp-page-in">
      <style>{LANDING_CSS}</style>
      <div>
        {/* Topbar */}
        <header className={`lp-head ${solido ? 'scrolled' : 'topo'}`}>
          <div className="lp-top">
            <div className="lp-logo">
              <Logo size={36} textColor={solido ? '#254F3E' : '#FFFFFF'} />
            </div>
            <nav className="lp-nav-links" aria-label="Seções">
              {SECOES.map(([rotulo, id]) => (
                <button key={id} className={`lp-reset lp-hover lp-nav${ativo === id ? ' ativo' : ''}`} aria-current={ativo === id ? 'true' : undefined} onClick={() => rolar(id)}>{rotulo}</button>
              ))}
            </nav>
            <div className="lp-actions">
              <span className="lp-sep" aria-hidden="true" />
              <button className="lp-hover lp-btn-sec lp-btn-entrar" onClick={() => navigate('/login')} style={{ height: '40px', padding: '0 16px', borderRadius: '12px', border: '1px solid #D8D1C0', background: 'transparent', color: '#221F18', fontSize: '14px', fontWeight: 600 }}>Entrar</button>
              <button className="lp-hover lp-btn-primary lp-btn-criar" onClick={() => navigate('/criar-conta')} style={{ height: '40px', padding: '0 18px', borderRadius: '12px', border: 0, background: '#3F6B4A', color: '#FFFFFF', fontSize: '14px', fontWeight: 600 }}>Criar conta</button>
            </div>
            <button ref={menuBtnRef} type="button" className="lp-hover lp-menu-btn" aria-label={menuAberto ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuAberto} aria-controls="lp-menu" onClick={() => setMenuAberto((v) => !v)}>
              <Ic nome={menuAberto ? 'close' : 'menu'} size={22} />
            </button>
          </div>
          <div className="lp-prog" ref={progRef} aria-hidden="true" />
          <div id="lp-menu" className={`lp-menu${menuAberto ? ' aberto' : ''}`}>
            {SECOES.map(([rotulo, id]) => (
              <button key={id} type="button" className={`lp-reset lp-menu-link${ativo === id ? ' ativo' : ''}`} onClick={() => irPara(id)}>{rotulo}</button>
            ))}
            <div style={{ display: 'grid', gap: '10px', marginTop: '16px' }}>
              <button className="lp-hover lp-btn-sec" onClick={() => navigate('/login')} style={{ height: '52px', borderRadius: '12px', border: '1px solid #D8D1C0', background: 'transparent', color: '#221F18', fontSize: '15px', fontWeight: 600 }}>Entrar</button>
              <button className="lp-hover lp-btn-primary" onClick={() => navigate('/criar-conta')} style={{ height: '52px', borderRadius: '12px', border: 0, background: '#5C7F62', color: '#FFFFFF', fontSize: '15px', fontWeight: 600 }}>Criar conta</button>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="lp-hero" aria-label="Apresentação">
          <div className="lp-scrim" />
          <div className="lp-hero-in">
            <div className="lp-hero-txt">
              <div className="lp-sobre">MANGA E UVA · VALE DO SÃO FRANCISCO</div>
              <h1 className="lp-h1">Cada lote,<br />no tempo certo.</h1>
              <p className="lp-hero-p">
                Temperatura e umidade medidas no próprio lote, alertas pela faixa da cultura e a janela de colheita cruzada com o calendário de exportação.
              </p>
              <div className="lp-hero-btns">
                <button className="lp-hover lp-btn-primary" onClick={() => navigate('/criar-conta')} style={{ height: '52px', padding: '0 26px', borderRadius: '12px', border: 0, background: '#3F6B4A', color: '#FFFFFF', fontSize: '15px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 8px 22px rgba(63,107,74,.45)' }}>
                  Criar conta <span className="lp-seta"><Ic nome="arrow_forward" /></span>
                </button>
                <button className="lp-hover lp-btn-ghost" onClick={() => navigate('/login')} style={{ height: '52px', padding: '0 24px', borderRadius: '12px', border: '1px solid rgba(255,255,255,.45)', background: 'transparent', color: '#FFFDF8', fontSize: '15px', fontWeight: 600 }}>
                  Entrar
                </button>
              </div>
              <div className="lp-provas">
                <span><Ic nome="sensors" size={20} color="#A9C9AE" />Sensor no lote</span>
                <span><Ic nome="notifications_active" size={20} color="#A9C9AE" />Alertas automáticos</span>
                <span><Ic nome="public" size={20} color="#A9C9AE" />Dados oficiais</span>
              </div>
            </div>
            <div className="lp-palco lp-paralaxe" ref={palcoRef}>
              <div className="lp-brilho" aria-hidden="true" />
              <div className="lp-painel">
                <div className="lp-painel-barra" aria-hidden="true"><i /><i /><i /><span className="lp-painel-url">harvestpoint.app/dashboard</span></div>
                <img
                  src="/images/landing/painel-1440.webp"
                  srcSet="/images/landing/painel-720.webp 720w, /images/landing/painel-1440.webp 1440w"
                  sizes="(max-width: 899px) 92vw, 640px"
                  width={1440}
                  height={900}
                  fetchPriority="high"
                  alt="Dashboard do HarvestPoint com alertas, temperatura, umidade, lotes, sensores e o clima da região da Fazenda Demonstração"
                />
              </div>
            </div>
          </div>
        </section>

        {capitulos.map((c, i) => (
          <section key={c.id} id={c.id} className={`lp-sec lp-reveal${i % 2 ? ' lote' : ''}`}>
            <div className={`${i % 2 ? 'lp-c5R' : 'lp-c5L'} lp-txt`}>
              <div className="lp-st" style={{ ...sobrelinha, color: '#3F6B4A', '--i': 0 } as CSSProperties}>{c.sobre}</div>
              <h2 className="lp-h2 lp-st" style={{ '--i': 1 } as CSSProperties}>{c.titulo}</h2>
              <p className="lp-p lp-st" style={{ '--i': 2 } as CSSProperties}>{c.texto}</p>
              {c.itens.map((t, k) => (
                <div key={t} className="lp-check lp-st" style={{ '--i': 3 + k } as CSSProperties}>
                  <span className="lp-ok" style={{ '--i': k } as CSSProperties}><Ic nome="check_circle" size={22} color="#3F6B4A" /></span>{t}
                </div>
              ))}
            </div>
            <div className={`${i % 2 ? 'lp-c7L' : 'lp-c7R'} lp-tela-anim`}>
              <Tela nome={c.tela} alt={c.alt} h={c.h} />
            </div>
          </section>
        ))}

        {/* Tudo num só lugar: as outras telas do sistema */}
        <section id="recursos" className="lp-rec lp-reveal">
          <div className="lp-rec-topo">
            <div className="lp-st" style={{ ...sobrelinha, color: '#3F6B4A', '--i': 0 } as CSSProperties}>04 · TUDO NUM SÓ LUGAR</div>
            <h2 className="lp-h2 lp-st" style={{ '--i': 1 } as CSSProperties}>Além do clima, o que mais você encontra.</h2>
            <p className="lp-p lp-st" style={{ '--i': 2 } as CSSProperties}>Do alerta no lote à saída pelo porto, cada parte da safra tem a sua tela, todas com os mesmos dados.</p>
          </div>
          <div className="lp-rec-grade">
            {recursos.map(([ic, titulo, texto], k) => (
              <div key={titulo} className="lp-st" style={{ '--i': 3 + k } as CSSProperties}>
                <div className="lp-rec-card">
                  <div className="lp-rec-ic"><Ic nome={ic} size={24} color="#3F6B4A" /></div>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Como funciona */}
        <section className="lp-como lp-reveal" aria-label="Como funciona">
          <div>
            <div style={{ ...sobrelinha, color: '#A9C9AE' }}>COMO FUNCIONA</div>
            <h2 className="lp-h2" style={{ color: '#FFFFFF' }}>Do sensor à decisão, em três passos.</h2>
          </div>
          <div className="lp-passos">
            {passos.map(([ic, titulo, texto], k) => (
              <div key={titulo} className="lp-passo" style={{ '--i': k } as CSSProperties}>
                <div className="lp-st" style={{ '--i': 1 + k * 2 } as CSSProperties}><Ic nome={ic} size={34} color="#A9C9AE" /><h3>{titulo}</h3><p>{texto}</p></div>
              </div>
            ))}
          </div>
        </section>

        {/* Para quem */}
        <section id="paraquem" className="lp-quem lp-reveal">
          <h2 className="lp-h2" style={{ margin: '0 0 44px', textAlign: 'center' }}>Feito para quem vive a safra.</h2>
          <div className="lp-personas">
            {personas.map((p, k) => (
              <div key={p.nome} className="lp-st" style={{ '--i': k } as CSSProperties}>
                <div className="lp-persona" style={{ height: '100%', boxSizing: 'border-box' }}>
                  <Ic nome={p.icone} size={32} color="#3F6B4A" />
                  <div style={{ fontFamily: fontLabel, fontSize: '22px', fontWeight: 700, marginTop: '16px' }}>{p.nome}</div>
                  <div style={{ fontSize: '16px', lineHeight: '25px', color: '#55574E', marginTop: '8px' }}>
                    <span className="lp-d">{p.texto}</span><span className="lp-m">{p.curto}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Números (Comex Stat, nov/2025 a out/2026) */}
        <div className="lp-nums lp-reveal" ref={numsRef}>
          {numeros.map((n, k) => (
            <div key={n.legenda} className="lp-num-cell lp-st" style={{ '--i': k } as CSSProperties}>
              <Ic nome={n.icone} size={26} color="#3F6B4A" />
              <div className="lp-num" data-alvo={n.valor} data-unidade={n.unidade ?? ''}>
                {n.valor.toLocaleString('pt-BR')}{n.unidade}
              </div>
              <div style={{ fontSize: '14px', lineHeight: '21px', color: '#55574E', marginTop: '6px' }}>{n.legenda}</div>
            </div>
          ))}
        </div>

        {/* Perguntas frequentes */}
        <section id="duvidas" className="lp-faq lp-reveal">
          <div>
            <div style={{ ...sobrelinha, color: '#3F6B4A' }}>DÚVIDAS</div>
            <h2 className="lp-h2">Perguntas frequentes.</h2>
            <p className="lp-p">O que costuma surgir antes de criar a conta.</p>
          </div>
          <div className="lp-faq-lista">
            {duvidas.map(([pergunta, resposta], k) => (
              <details key={pergunta} className="lp-faq-item lp-st" style={{ '--i': k } as CSSProperties}>
                <summary>{pergunta}<span className="lp-faq-mais"><Ic nome="add" size={22} /></span></summary>
                <p>{resposta}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Chamada final sobre a foto */}
        <section className="lp-cta lp-reveal" aria-label="Comece agora">
          <div className="lp-cta-in">
            <h2 className="lp-cta-h lp-st" style={{ '--i': 0 } as CSSProperties}>Comece pela próxima safra.</h2>
            <p className="lp-cta-p lp-st" style={{ '--i': 1 } as CSSProperties}>Crie sua conta e cadastre a primeira fazenda em poucos minutos.</p>
            <div className="lp-cta-btns lp-st" style={{ '--i': 2 } as CSSProperties}>
              <button className="lp-hover lp-btn-primary" onClick={() => navigate('/criar-conta')} style={{ height: '52px', padding: '0 26px', borderRadius: '12px', border: 0, background: '#3F6B4A', color: '#FFFFFF', fontSize: '15px', fontWeight: 600 }}>
                Criar conta
              </button>
              <button className="lp-hover lp-btn-ghost" onClick={() => navigate('/login')} style={{ height: '52px', padding: '0 24px', borderRadius: '12px', border: '1px solid rgba(255,255,255,.45)', background: 'transparent', color: '#FFFDF8', fontSize: '15px', fontWeight: 600 }}>
                Entrar
              </button>
            </div>
          </div>
        </section>

        {/* Rodapé: missão, onde atua, o projeto, a equipe e as fontes de dados */}
        <footer className="lp-rodape">
          <div className="lp-rodape-topo lp-reveal">
            <div className="lp-st" style={{ '--i': 0 } as CSSProperties}><Logo size={40} textColor="#254F3E" /></div>
            <p className="lp-rodape-frase lp-st" style={{ '--i': 1 } as CSSProperties}>Informação certa, no hectare certo, na hora certa.</p>
            <p className="lp-rodape-p lp-st" style={{ '--i': 2 } as CSSProperties}>
              Na mesma fazenda, cada talhão tem o seu microclima, e a previsão da região não mostra essa diferença. Uma colheita
              fora da hora perde a melhor janela de venda. Por isso o HarvestPoint junta a leitura do sensor em cada lote, a
              previsão do tempo e os dados oficiais de exportação, para que produtores de manga e uva do Vale do São Francisco
              decidam com dado a hora de colher e de vender.
            </p>
          </div>
          <div className="lp-rodape-dados" aria-label="De onde vêm os dados">
            <span className="lp-rodape-dados-rot">Dados de</span>
            {fontes.map((f) => (
              <span key={f.icone} className="lp-rodape-dado"><Ic nome={f.icone} size={16} color="#6B6D63" />{f.texto}</span>
            ))}
          </div>
          <div className="lp-rodape-fim">
            <span>© 2026 HarvestPoint · Vale do São Francisco</span>
            <span className="lp-rodape-legal"><Link to="/termos">Termos de Uso</Link> · <Link to="/privacidade">Política de Privacidade</Link> · Projeto Integrador · Senac</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
