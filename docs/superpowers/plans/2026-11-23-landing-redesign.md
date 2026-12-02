# Redesign da landing · plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reescrever o visual da landing (`/`) conforme o design aprovado: cabeçalho transparente que vira barra clara, hero com o Dashboard real subindo, capítulos com telas reais, Como funciona, Para quem e chamada final, só com Criar conta e Entrar.

**Architecture:** Tudo continua em `src/screens-public/1_LandingPage.tsx`, no padrão atual: CSS em string (`LANDING_CSS`), estilo inline, revelação ao rolar por `IntersectionObserver` e animação em `@keyframes`. As telas do produto viram imagens WebP estáticas em `public/images/landing/`, capturadas de uma base só de demonstração.

**Tech Stack:** React 19 + TypeScript + Vite 8 (frontend). Rails 8.1 só para gerar os dados de demonstração das capturas (nada muda no backend).

**Spec:** `docs/superpowers/specs/2026-11-23-landing-redesign-design.md`

## Global Constraints

- Só este arquivo muda no código: `apps/web/src/screens-public/1_LandingPage.tsx` (e, se preciso, `apps/web/src/components/Logo.tsx`, que já aceita `textColor`). Imagens novas só em `apps/web/public/images/landing/`.
- Sem dependência nova (nada de GSAP).
- Botões: só **Criar conta** (`/criar-conta`, ação principal) e **Entrar** (`/login`). Nada de piloto, contato ou e-mail.
- Cores da marca: "Harvest" `#254F3E`, "Point" `#44A53E`; sobre a foto, "Harvest" `#FFFFFF`. Botão principal `#3F6B4A`.
- Animação do painel: sobe ~90 px, leve inclinação, 1,1 s, `cubic-bezier(.2,.7,.2,1)`; textos em sequência. Sem cartões flutuantes. Com `prefers-reduced-motion: reduce`, tudo parado e visível.
- Nenhum número, depoimento ou logo inventado; nenhuma imagem com dado de teste ou dado pessoal.
- A landing continua só no tema claro (cores fixas, não segue o modo escuro).
- Ninguém commita: o Kauã commita. Ao fim de cada tarefa, rode a verificação e pare.

## Review Focus

1. **Âncoras com cabeçalho fixo:** clicar em "Mercado" deve deixar o título da seção visível abaixo do cabeçalho, sem ficar coberto. → teste na Tarefa 2.
2. **Menu do celular sobre a foto:** com a página no topo, o botão ☰ precisa aparecer (branco); o menu aberto tem fundo claro e texto escuro, e o Esc fecha e devolve o foco. → teste na Tarefa 2.
3. **Movimento reduzido:** o painel do hero não pode ficar preso invisível (opacity 0) quando a animação é desligada. → teste na Tarefa 3.
4. **Imagem lenta:** enquanto o painel carrega, o espaço já está reservado (sem pulo de layout). → teste na Tarefa 3.
5. **Tablet (768 px):** o hero empilha texto e painel sem rolagem horizontal. → teste na Tarefa 6.

## Como verificar (vale para todas as tarefas)

O Vite roda em `http://localhost:5173` (`npm run dev` em `apps/web`). Cada verificação de navegador é uma expressão JavaScript rodada no painel do navegador na largura indicada, com a saída esperada. Comandos de checagem:

```bash
npx tsc -b && npx oxlint && npx vite build
```
Esperado: `tsc` sem erros, `oxlint` com `0 errors` e `✓ built`.

---

### Task 1: Base de demonstração e imagens do produto

**Files:**
- Create (fora do repositório): `scratchpad/demo_landing.rb` (script `rails runner`)
- Create: `apps/web/public/images/landing/{painel,clima,lote,exportacao}-{720,1440}.webp`

**Interfaces:**
- Produces: os 8 arquivos WebP acima, com estas proporções (largura × altura em 1440): `painel` 1440×900 (app inteiro, 1280×800 de origem), `clima` 1440×650, `lote` 1440×920, `exportacao` 1440×880. As Tarefas 3 e 4 usam esses nomes e proporções em `width`/`height`.

- [ ] **Step 1: Script de demonstração (idempotente, só cria dados próprios)**

`demo_landing.rb` cria, com `find_or_create_by!`: usuário PRODUTOR `demo@harvestpoint.local` (senha aleatória gerada pelo script e guardada só em `scratchpad/demo_senha.txt`, nunca impressa nem commitada); propriedade "Fazenda Demonstração" (Petrolina - PE, 120 ha, -9.3891 / -40.5027); lotes "Lote A1 · Manga Palmer" (40 ha), "Lote B2 · Uva Thompson" (25 ha), "Lote C3 · Uva Itália" (18 ha), ligados às culturas existentes (siga o mesmo caminho do `db/seeds.rb` para cultura e plantio); sensores `ESP32-A1`, `ESP32-B2`, `ESP32-C3` (ATIVO); leituras a cada 30 min nas últimas 24 h, dentro da faixa, com 2 leituras do B2 fora da faixa de umidade (gera alerta pelo `after_create` do modelo); uma recomendação de colheita PENDENTE por lote. Não altera nem apaga nenhum outro registro.

- [ ] **Step 2: Rodar e conferir**

Run (em `Backend/harvestpoint`, com as variáveis `DB_*`): `bin/rails runner ../../scratchpad/demo_landing.rb`
Esperado: imprime `demo ok: 1 usuário, 3 lotes, 3 sensores, 144 leituras, N alertas`. Rodar de novo imprime os mesmos totais (idempotente).

- [ ] **Step 3: Capturar e converter**

Com o script de capturas por CDP (Edge sem janela, 1280×800, `deviceScaleFactor: 2`), logar como o usuário demo e fotografar `/dashboard`, `/dashboard` (recorte do bloco "Clima da região × clima no hectare"), `/lotes/<id do B2>` e `/inteligencia/exportacao`. Converter com Pillow para WebP qualidade 82, em 1440 e 720 de largura.

- [ ] **Step 4: Verificar**

Abrir cada `*-1440.webp` e conferir: nenhum "AAAA", "cavera" ou e-mail/CPF; tema claro; nada cortado. Rodar `python -c "from PIL import Image; [print(f, Image.open(f).size) for f in sorted(glob.glob('*.webp'))]"` em `public/images/landing` e confirmar os tamanhos do bloco Interfaces.

---

### Task 2: Cabeçalho A (transparente → barra clara)

**Files:**
- Modify: `apps/web/src/screens-public/1_LandingPage.tsx` (CSS `.lp-head*`, `.lp-menu*`, JSX do `<header>`)

**Interfaces:**
- Consumes: estado `rolou` (já existe, `window.scrollY > 8`).
- Produces: `.lp-head` com `position: fixed` e as classes `topo` (rolou = false) e `scrolled` (rolou = true); variável CSS `--lp-head-h: 76px` (59px abaixo de 900 px), usada pela Tarefa 3 para o `padding-top` do hero.

- [ ] **Step 1: Checagem que falha (antes de mudar)**

Em 1280 px, no topo: `getComputedStyle(document.querySelector('.lp-head')).backgroundColor`
Esperado depois da tarefa: `rgba(0, 0, 0, 0)`. Hoje retorna um bege opaco, então falha.

- [ ] **Step 2: Implementar**

`topo`: fundo transparente, `border-bottom: 1px solid rgba(255,255,255,.12)`, links `rgba(255,255,255,.82)`, ativo branco com sublinhado `#6FA176`, Entrar com borda branca translúcida, Criar conta branco com texto `#1E3A2C`, logo com `textColor="#FFFFFF"`, botão ☰ com ícone branco e borda `rgba(255,255,255,.45)`. `scrolled`: fundo `rgba(251,250,246,.92)` com `backdrop-filter: blur(12px)`, sombra `0 6px 20px rgba(34,31,24,.07)`, cores escuras atuais, logo `textColor="#254F3E"` e Criar conta `#3F6B4A`. Transição de 200 ms (desligada em movimento reduzido). Menu aberto no celular: sempre fundo claro e texto escuro. `scroll-margin-top` das seções = altura do cabeçalho + 16 px.

- [ ] **Step 3: Verificar**

Em 1280 px:
- topo: `[getComputedStyle(document.querySelector('.lp-head')).backgroundColor, getComputedStyle(document.querySelector('.lp-head .lp-logo div span')).color]` → `["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)"]`
- `scrollTo(0, 400)` e repetir → fundo começa com `rgba(251, 250, 246`, e a cor do "Harvest" é `rgb(37, 79, 62)`
- **(Review Focus 1)** clicar em "Mercado", esperar 1 s: `document.querySelector('#mercado h2').getBoundingClientRect().top > document.querySelector('.lp-head').getBoundingClientRect().bottom` → `true`

Em 375 px, no topo:
- **(Review Focus 2)** o botão ☰ está visível com `color: rgb(255, 255, 255)`. Clicar abre o menu com fundo `rgb(255, 253, 248)`; `Escape` fecha e `document.activeElement === document.querySelector('.lp-menu-btn')` → `true`.

---

### Task 3: Hero com o painel que sobe

**Files:**
- Modify: `apps/web/src/screens-public/1_LandingPage.tsx` (CSS `.lp-hero*`, `@keyframes lpSobe`/`lpTexto`, JSX da seção hero; remove `.lp-legenda`)

**Interfaces:**
- Consumes: `--lp-head-h` (Tarefa 2) e `painel-{720,1440}.webp` (Tarefa 1).
- Produces: classes `.lp-hero`, `.lp-hero-txt`, `.lp-painel` (moldura de navegador) e `.lp-provas`.

- [ ] **Step 1: Checagem que falha**

Em 1440 px: `document.querySelector('.lp-painel img')?.getAttribute('loading')` → esperado `null` ou `"eager"`. Hoje `.lp-painel` não existe e o resultado é `undefined`.

- [ ] **Step 2: Implementar**

Hero com `min-height: 720px`, `padding-top: calc(var(--lp-head-h) + 74px)`, grid `.95fr 1.15fr` com `align-items: center`, foto atual (`hero-fundo-1440/2880/900.jpg`, como hoje) e véu `linear-gradient(100deg, rgba(10,22,14,.93) 0%, rgba(10,22,14,.74) 42%, rgba(10,22,14,.38) 100%)` somado a um degradê de 22% no topo, para o cabeçalho transparente ficar legível.

Texto: sobrelinha "MANGA E UVA · VALE DO SÃO FRANCISCO" (`#A9C9AE`); h1 "Cada lote, no tempo certo." (Newsreader, 72/72, quebra depois de "lote,"); parágrafo "Temperatura e umidade medidas no próprio lote, alertas pela faixa da cultura e a janela de colheita cruzada com o calendário de exportação."; botões Criar conta (`#3F6B4A`, seta) e Entrar (borda branca); linha `.lp-provas` com "Sensor no lote", "Alertas automáticos" e "Dados oficiais" (ícones `sensors`, `notifications_active`, `public`).

`.lp-painel`: barra de navegador (3 bolinhas e "harvestpoint.app/dashboard") e `<img srcSet="…painel-720.webp 720w, …painel-1440.webp 1440w" sizes="(max-width: 899px) 92vw, 640px" width="1440" height="900" fetchPriority="high" alt="Dashboard do HarvestPoint com temperatura, umidade, lotes e alertas da Fazenda Demonstração">`. Animação `lpSobe` (de `opacity:0; translateY(90px) rotateX(10deg) scale(.97)` para `none`, 1,1 s, atraso de .15 s, `both`) e `lpTexto` nos filhos do texto (12 px, .7 s, atrasos de 0 a .32 s). Abaixo de 900 px, o painel vai para baixo do texto, com 92% da largura. Com movimento reduzido: `animation: none` e `opacity: 1`.

- [ ] **Step 3: Verificar**

Em 1440 px, depois de 2 s:
- `(() => { const i = document.querySelector('.lp-painel img'); return [i.getAttribute('loading'), i.width > 0, getComputedStyle(document.querySelector('.lp-painel')).animationName, getComputedStyle(document.querySelector('.lp-painel')).opacity]; })()` → `[null, true, "lpSobe", "1"]`
- botões: `[...document.querySelectorAll('.lp-hero button')].map(b => b.textContent.trim())` → `["Criar conta", "Entrar"]`. Clicar em Criar conta leva a `/criar-conta`; voltar e clicar em Entrar leva a `/login`.
- **(Review Focus 3)** com `colorScheme`/emulação de `prefers-reduced-motion: reduce` (DevTools › Rendering) e recarregando: `getComputedStyle(document.querySelector('.lp-painel')).opacity` → `"1"` e `animationName` → `"none"`.
- **(Review Focus 4)** com a rede em "Slow 3G": `document.querySelector('.lp-painel img').getBoundingClientRect().height > 300` logo após carregar o HTML (espaço reservado pela proporção 1440×900).

---

### Task 4: Faixa "Dados de", capítulos com telas reais e Como funciona

**Files:**
- Modify: `apps/web/src/screens-public/1_LandingPage.tsx` (remove `.lp-caps`, `capitulos`, `GraficoSemana`, `destinos`, `OrigemPill`, `Pill` e `Dot`, se ficarem sem uso; reescreve `.lp-chips` e as seções `#clima`, `#lote` e `#mercado`; cria a seção `.lp-como`)

**Interfaces:**
- Consumes: `clima`, `lote` e `exportacao-{720,1440}.webp` (Tarefa 1); `.lp-reveal` (já existe).
- Produces: componente `Tela({ nome, alt, w, h }: { nome: 'clima' | 'lote' | 'exportacao'; alt: string; w: number; h: number })`, que desenha `<img loading="lazy" decoding="async" srcSet sizes width height>` num cartão com borda `#E7E5DE`, raio 12 e sombra `0 18px 44px rgba(20,30,22,.14)`.

- [ ] **Step 1: Checagem que falha**

`[document.querySelectorAll('.lp-card-cap').length, document.querySelectorAll('#clima img, #lote img, #mercado img').length]` → esperado `[0, 3]`. Hoje é `[3, 0]`.

- [ ] **Step 2: Implementar**

**Faixa** branca logo abaixo do hero, com o rótulo "DADOS DE" e 4 itens com ícone: Sensor ESP32 no lote (`sensors`), Open-Meteo (`partly_cloudy_day`), Banco Central · PTAX (`account_balance`), Comex Stat · MDIC (`public`).

**Capítulos** alternados (texto e tela; no Lote, a tela vem à esquerda), mantendo os títulos e a sobrelinha atuais:
- **01 · CLIMA:** ✓ "Leitura a cada 15 segundos" ✓ "Previsão de 7 dias do Open-Meteo" ✓ "Diferença lote × região em °C e umidade".
- **02 · LOTE:** ✓ "Colheita estimada com nível de confiança" ✓ "Alertas pela faixa de cada cultura" ✓ "Gráfico e leituras recentes do lote".
- **03 · MERCADO:** ✓ "Volume exportado por mês (Comex Stat)" ✓ "Dólar oficial e preço médio FOB" ✓ "Na manga, 89,4 % do volume saiu por via marítima (out/2025 a set/2026)".

Os títulos h2 passam para Plus Jakarta Sans 40/46, 700. A sobrelinha fica `#3F6B4A`.

**Como funciona:** seção `.lp-como` com fundo `#1E3A2C`, título "Do sensor à decisão, em três passos." e 3 colunas com borda superior `#6FA176`: "Mede no lote" / "O kit ESP32 envia temperatura e umidade do ar pelo Wi-Fi."; "Compara e avisa" / "Cada leitura é comparada com a faixa ideal da cultura."; "Ajuda a decidir" / "Janela de colheita cruzada com clima e mercado.".

Abaixo de 900 px, tudo vira uma coluna, com o texto antes da tela.

- [ ] **Step 3: Verificar**

Em 1440 px, rolando até o fim e voltando:
- `[...document.querySelectorAll('#clima img, #lote img, #mercado img')].map(i => [i.loading, i.complete && i.naturalWidth > 0])` → três vezes `["lazy", true]`
- `document.querySelector('.lp-como h2').textContent` → `"Do sensor à decisão, em três passos."`
- `npx tsc -b && npx oxlint` sem erros (nenhum componente ou constante sem uso).

---

### Task 5: Para quem, números, chamada final e rodapé

**Files:**
- Modify: `apps/web/src/screens-public/1_LandingPage.tsx` (`personas`, `.lp-quem`, `.lp-nums`, `.lp-cta` e rodapé; remove `CONTATO`)

**Interfaces:**
- Consumes: `numsRef` e o contador (já existem, sem mudança de lógica).

- [ ] **Step 1: Checagem que falha**

`[document.body.innerText.includes('Exportador'), document.body.innerText.includes('contato@'), document.querySelectorAll('.lp-cta button').length]` → esperado `[false, false, 2]`. Hoje é `[true, true, 1]`.

- [ ] **Step 2: Implementar**

**Para quem:** `personas` fica com 2 itens, em grid de 2 colunas: Produtor ("Acompanha as próprias fazendas e decide quando colher com dado do lote, não só pela previsão da região.") e Técnico de campo ("Acompanha várias propriedades e vai direto ao lote que saiu da faixa, sem rodar todos eles.").

**Números:** a faixa continua como está (valores e fontes reais), antes da chamada.

**Chamada final:** fundo com a foto do hero (posição 70%) e véu `rgba(14,26,18,.78)`, texto centralizado "Comece pela próxima safra." (Newsreader 52) e "Crie sua conta e cadastre a primeira fazenda em poucos minutos.", com os botões Criar conta (`#3F6B4A` → `/criar-conta`) e Entrar (borda branca → `/login`).

**Rodapé** claro: "© 2026 HarvestPoint · Vale do São Francisco" e "Projeto Integrador · Senac". Sem "Termos de uso" e "Privacidade".

- [ ] **Step 3: Verificar**

Repetir a expressão do Step 1 → `[false, false, 2]`. Rolar até os números: o primeiro mostra `395 mil t` depois de 1 s.

---

### Task 6: Verificação final e responsividade

**Files:** nenhum (só ajustes pontuais se alguma checagem falhar).

- [ ] **Step 1: Sem rolagem horizontal em nenhuma largura**

Em 1440, 1280, 768, 390 e 375 px: `document.documentElement.scrollWidth <= innerWidth` → `true`. **(Review Focus 5)** Em 768 px, o hero mostra o texto e depois o painel, sem sobreposição: `document.querySelector('.lp-painel').getBoundingClientRect().top > document.querySelector('.lp-hero h1').getBoundingClientRect().bottom` → `true`.

- [ ] **Step 2: Checagens técnicas**

Run: `npx tsc -b && npx oxlint && npx vite build`
Expected: sem erros, `✓ built`.

- [ ] **Step 3: Política de segurança (CSP)**

Servir o `dist/` com os cabeçalhos do `vercel.json` (servidor local de teste) e abrir `/` em 1440 px: o console não tem nenhuma mensagem "Refused to load", e as 4 imagens WebP carregam.

- [ ] **Step 4: Capturas para comparação**

Fotografar a página inteira em 1440 e 375 px e mostrar ao Kauã, ao lado dos esboços aprovados.
