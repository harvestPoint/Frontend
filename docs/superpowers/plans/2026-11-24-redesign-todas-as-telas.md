# Redesign integral das 17 telas · plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar as 17 telas do HarvestPoint pela sequência do briefing (auditoria → base de componentes → pesquisa → propostas A/B/C → aprovação por tela → implementação + QA), sem implementar nenhuma tela antes da aprovação do Kauã.

**Architecture:** Este plano cobre a Fase 0 (auditoria), a Fase 3 (base de componentes em `src/components/ui/`), a pesquisa de referências, o Canvas com A/B/C das 17 telas e o ciclo de implementação de **uma** tela aprovada. As fases 6 (movimento) e 7 (performance e segurança) ganham planos próprios depois que as telas estiverem estáveis (escopo do briefing, seções 10 e 11). Cada tela aprovada ganha um mini-spec e é implementada pela Tarefa 9, repetida tela a tela.

**Tech Stack:** React 19 + TypeScript + Vite 8, react-router 7, CSS com variáveis `--hp-*`; checagens por CDP num Edge sem janela (padrão de `verifica-landing.mjs`/`verifica-auth.mjs`/`verifica-lotes.mjs`); Claude in Chrome (Brave do Kauã) para Mobbin, Pinterest e Behance; Canvas = um Artifact publicado.

**Spec:** `docs/superpowers/specs/2026-11-24-briefing-redesign-todas-as-telas.md` (cópia legível de `C:\Users\Kaua\Downloads\HarvestPoint_Briefing_Redesign_Todas_as_Telas.docx`) + estado em `HarvestPoint-Situacao-do-projeto.docx` (24/11/2026).

## Global Constraints

- **Nenhum comando git que altere índice, branch ou histórico** (add, commit, push, merge, rebase, reset, clean, stash, checkout/switch, cherry-pick). Só leitura: `git status`, `git diff`, `git log`. O Kauã commita.
- **Não tocar** em `components/automacao/`, `components/overlay/`, `15_AutomacaoPage.tsx`, `AutomacaoDemo.tsx` (apagados por outra origem). Não restaurar, não recriar com o mesmo nome.
- **Nenhuma tela é implementada sem aprovação explícita** no formato: tela + opção (A/B/C ou ajustada) + alterações + escopo. Aprovação de uma tela não vale para outra; silêncio ou elogio genérico não é aprovação.
- Sem mudança de API, banco, regra de negócio, permissão, cálculo ou firmware por motivo visual → registrar como dependência e propor alternativa visual (regra de pausa, seção 12).
- Rotas reais: `/`, `/login`, `/criar-conta`, `/dashboard`, `/alertas`, `/lotes`, `/lotes/:id`, `/leituras`, `/inteligencia/colheita`, `/inteligencia/exportacao`, `/mercado`, `/logistica`, `/conta`, `/cadastros/produtores`, `/cadastros/propriedades`, `/cadastros/culturas`, `/cadastros/sensores`.
- Identidade: ação `#6B8F71` (`--hp-accent`), `#254F3E`, `#44A53E`; fundos `#F7F7F4`/`#FFFFFF` e `#0B0C0A`/`#131410`; crítico `#B14C40`, atenção `#B07A34`, informação `#4C7EA8` (conferir contra `--hp-*` antes de usar). Fontes: Plus Jakarta Sans (títulos internos), Newsreader (públicas), Inter (texto), JetBrains Mono (códigos de sensor). Ícones: Material Symbols Outlined.
- Usar tokens `--hp-*`; não duplicar token existente. Espaço em passos de 4/8 px (4, 8, 12, 16, 20, 24, 32, 40, 48, 64).
- Sem glassmorphism, blur, gradiente ou neon nas telas internas; foto só nas públicas.
- Dados de protótipo sempre rotulados "dados fictícios de protótipo" e nunca copiados para o código.
- Não prometer frequência de telemetria além do firmware (15 s é "intervalo de teste"); não exibir "online" sem regra verificável; limites agronômicos de culturas são provisórios e não mudam.
- QA de cada tela em 1440, 1280, 1024, 768, 390 e 360 px, tema claro e escuro, teclado, toque, zoom 200 %, movimento reduzido e estados (carregando, vazio, erro, sem permissão, sucesso).
- Senhas e tokens só lidos de arquivo local (`demo_senha.txt` no scratchpad), nunca impressos.

## Review Focus

1. **Selecao nas 4 telas depois dos tokens novos:** lista legível e operável por teclado nos temas claro e escuro em Lotes, Alertas, Leituras e Sensores. → regressão `verifica-lotes.mjs` na Tarefa 2 e na Tarefa 4.
2. **Controles nativos no tema escuro** (`input type=date`, barra de rolagem, autofill): ícone e texto legíveis, nada branco sobre branco. → checagem `color-scheme` na Tarefa 2.
3. **Texto longo e poucos/muitos dados** nos componentes de lista e tabela: nome de propriedade de 60 caracteres, 0 linhas e 200 linhas sem quebrar layout nem rolar a página para o lado em 360 px. → Tarefa 3.
4. **Camadas de Esc e foco:** Selecao dentro da Gaveta fecha só a lista; segundo Esc fecha a gaveta e o foco volta ao botão que a abriu; Dialogo prende o foco. → Tarefa 4.
5. **Perfil de acesso:** Técnico de campo e Proprietário veem dados diferentes; o inventário e o QA cobrem os dois perfis (ou registram que o técnico não pôde ser testado por falta de convite). → Tarefa 1 e Tarefa 9.

## Arquivos

| Arquivo | Responsabilidade |
| --- | --- |
| `docs/redesign/inventario.md` | Fase 0: estado das 17 telas (campos da seção 2 do briefing) + git status anotado |
| `docs/redesign/todo.md` | 17 telas × subtarefas e status (espelha o Canvas) |
| `docs/redesign/referencias.md` + `docs/redesign/referencias/` | Pesquisa: link, pergunta respondida, o que adaptar, capturas |
| `docs/redesign/telas/<nn>-<tela>.md` | Mini-spec da opção aprovada de cada tela |
| `src/components/ui/tokens.css` | Tokens de espaço, raio, elevação, altura de controle, foco, `color-scheme` |
| `src/components/ui/*.tsx` + `.css` | Componentes da Fase 3 (abaixo) |
| `src/screens-dev/GaleriaComponentes.tsx` | Galeria de estados (rota `/dev/componentes`, só em `import.meta.env.DEV`) |
| scratchpad `verifica-*.mjs`, `foto-telas.mjs` | Checagens CDP e capturas (fora do repositório) |

---

### Task 1: Fase 0 — auditoria e inventário das 17 telas

**Files:**
- Create: `docs/redesign/inventario.md`, `docs/redesign/todo.md`, `docs/redesign/estado-atual/` (capturas)
- Create (scratchpad): `foto-telas.mjs`, `verifica-inventario.mjs`

**Interfaces:**
- Produces: `inventario.md` com uma seção `## <nn> — <Tela> — <rota>` por tela e os campos fixos `Objetivo`, `Perfil`, `Componentes e dados`, `Problemas visuais`, `Responsivo`, `Temas e acessibilidade`, `Estados`, `Risco funcional`; `todo.md` com 17 itens e as subtarefas `auditoria, referências, protótipo A/B/C, revisão do usuário, implementação, responsividade, acessibilidade, testes, documentação` e o status de controle (`Não analisada` … `Testada`).

- [ ] **Step 1: Checagem que falha** — `verifica-inventario.mjs` lê `inventario.md` e `todo.md` e exige: 17 seções com as 17 rotas reais (Global Constraints), os 8 campos em cada uma, nenhum campo vazio; `todo.md` com 17 itens × 9 subtarefas. Hoje → falha (arquivos não existem).
- [ ] **Step 2: Baseline** — rodar `verifica-landing.mjs todas`, `verifica-auth.mjs todas` e `verifica-lotes.mjs` com o backend no ar e anotar o resultado em `inventario.md` como "revalidado em <data>" (esperado 24/24, 26/26 + login real, 16/16). Qualquer falha vira item de risco, não é corrigida aqui.
- [ ] **Step 3: Capturas** — `foto-telas.mjs` entra com a conta demo e fotografa as 17 rotas (em `/lotes/:id`, o primeiro lote da lista) em 1440, 1280, 1024, 768, 390 e 360 px × claro/escuro → `docs/redesign/estado-atual/<nn>-<tela>-<largura>-<tema>.png`; anota rotas com rolagem lateral (`scrollWidth > innerWidth`).
- [ ] **Step 4: Preencher** `inventario.md` lendo cada tela e as capturas; `git status --short` copiado com a origem de cada mudança (esta etapa / outra pessoa). Perfil técnico: testar se houver convite, senão registrar "não testado".
- [ ] **Step 5: Verificar** — `verifica-inventario.mjs` → passa. Atualizar `todo.md`: as 17 telas em `Em pesquisa` só depois da Tarefa 5.

### Task 2: Fase 3a — tokens, Botao, Campo e SeloStatus

**Files:**
- Create: `src/components/ui/tokens.css`, `Botao.tsx`, `Campo.tsx`, `SeloStatus.tsx`, `ui.css`, `src/screens-dev/GaleriaComponentes.tsx`
- Modify: `src/main.tsx` (importar `tokens.css`), `src/routes/index.tsx` (rota `/dev/componentes` só em DEV)

**Interfaces:**
- Produces:
  - Tokens: `--hp-esp-1…10` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 px; `--hp-raio-p` 8, `--hp-raio-m` 12, `--hp-raio-g` 16; `--hp-controle-p` 36, `--hp-controle-m` 44; `--hp-foco` (anel 3 px `--hp-accent-soft` + borda `--hp-accent`); `color-scheme: light` em `:root` e `dark` em `[data-theme="dark"]`.
  - `Botao(props: { variante?: 'primario'|'secundario'|'fantasma'|'perigo'; tamanho?: 'p'|'m'; carregando?: boolean; icone?: string; iconeDireita?: string } & ButtonHTMLAttributes<HTMLButtonElement>)` — `carregando` ⇒ `disabled` + `aria-busy`.
  - `Campo(props: { id: string; rotulo: string; ajuda?: string; erro?: string; obrigatorio?: boolean; opcional?: boolean; icone?: string; children: ReactElement })` — liga `aria-describedby` a ajuda/erro e `aria-invalid`; o `children` é o `<input>`, `<textarea>` ou `<Selecao>`.
  - `SeloStatus(props: { tipo: 'ativo'|'inativo'|'finalizado'|'critico'|'atencao'|'info'|'pendente'|'resolvido'; children?: ReactNode })` — ícone + texto (nunca só cor); rótulo padrão do tipo quando sem `children`; cores de `corStatusLote` para os 3 de lote.

- [ ] **Step 1: Checagem que falha** — `verifica-componentes.mjs 2` em `/dev/componentes`, nos dois temas: existem `[data-galeria=botao]` (4 variantes × 2 tamanhos × normal/carregando/disabled), `[data-galeria=campo]` (normal, ajuda, erro, obrigatório, disabled) e `[data-galeria=selo]` (8 tipos, cada um com ícone `aria-hidden` + texto); `getComputedStyle(document.documentElement).colorScheme` = `light`/`dark`; botão em `carregando` tem `disabled` e `aria-busy=true`; campo com erro tem `aria-invalid=true` e `aria-describedby` apontando para o texto do erro. Hoje → falha (rota não existe).
- [ ] **Step 2: Implementar** os quatro arquivos com os contratos acima; contraste ≥ 4.5:1 do texto dos selos nos dois temas.
- [ ] **Step 3: Verificar** — `verifica-componentes.mjs 2` → passa; `verifica-lotes.mjs` → 16/16 (Review Focus 1); `npx tsc -b && npx oxlint && npx vite build` sem erro novo; abrir `/lotes` no tema escuro e ver o ícone do `input type=date` legível (Review Focus 2).

### Task 3: Fase 3b — Painel, ItemLista, TabelaDados, EstadoVazio e Esqueleto

**Files:**
- Create: `src/components/ui/Painel.tsx`, `ItemLista.tsx`, `TabelaDados.tsx`, `EstadoVazio.tsx`, `Esqueleto.tsx` (+ regras em `ui.css`)
- Modify: `src/screens-dev/GaleriaComponentes.tsx`

**Interfaces:**
- Consumes: tokens, `Botao`, `SeloStatus` (Tarefa 2).
- Produces:
  - `Painel(props: { titulo?: string; descricao?: string; acoes?: ReactNode; variante?: 'cartao'|'plano'; children: ReactNode })` — altura pelo conteúdo.
  - `ItemLista(props: { titulo: ReactNode; meta?: ReactNode[]; estado?: ReactNode; acoes?: ReactNode; href?: string; aoClicar?: () => void })` — linha clicável vira `<a>`/`<button>`, não `div` com onClick.
  - `TabelaDados<T>(props: { colunas: { chave: string; rotulo: string; largura?: string; alinhar?: 'esq'|'dir'; ordenavel?: boolean; render: (linha: T) => ReactNode }[]; linhas: T[]; chaveLinha: (linha: T) => string; ordem?: { chave: string; dir: 'asc'|'desc' }; aoOrdenar?: (chave: string) => void; carregando?: boolean; erro?: string; vazio?: ReactNode; aoAbrirLinha?: (linha: T) => void; densidade?: 40|48|64; modoLista?: (linha: T) => ReactNode })` — `<th aria-sort>`; abaixo de 768 px usa `modoLista` quando dado (lista empilhada no lugar de rolagem lateral).
  - `EstadoVazio(props: { icone: string; titulo: string; texto?: string; acao?: ReactNode; tipo?: 'vazio'|'sem-resultado'|'erro' })` e `Esqueleto(props: { linhas?: number; altura?: number })`.

- [ ] **Step 1: Checagem que falha** — `verifica-componentes.mjs 3`: galeria mostra `TabelaDados` com 0, 1 e 200 linhas, nome de 60 caracteres, `carregando` (Esqueleto, `aria-busy`), `erro` (EstadoVazio tipo erro, distinto de vazio); clique no cabeçalho ordenável muda `aria-sort` de `ascending` para `descending`; em 360 px `document.documentElement.scrollWidth <= innerWidth` e a tabela com `modoLista` vira lista (`role=list`). Hoje → falha.
- [ ] **Step 2: Implementar** os cinco componentes; linhas com altura igual por densidade; hover/foco/selecionado não só por cor (borda ou marcador).
- [ ] **Step 3: Verificar** — `verifica-componentes.mjs 2 3` → passa nos dois temas (Review Focus 3); tsc/oxlint/build.

### Task 4: Fase 3c — Gaveta, Dialogo, Avisos e MolduraGrafico

**Files:**
- Create: `src/components/ui/Gaveta.tsx`, `Dialogo.tsx`, `Avisos.tsx` (provider + hook), `MolduraGrafico.tsx`
- Modify: `src/App.tsx` (`AvisosProvider` dentro do `ThemeProvider`, por fora do `AuthProvider`), `GaleriaComponentes.tsx`

**Interfaces:**
- Consumes: `Botao`, `EstadoVazio` (Tarefas 2–3).
- Produces:
  - `Gaveta(props: { aberta: boolean; titulo: string; aoFechar: () => void; rodape?: ReactNode; largura?: number; children: ReactNode })` — portal, véu, `role=dialog` + `aria-modal`, foco inicial no primeiro campo, foco preso, Esc ignora evento com `nativeEvent.defaultPrevented` (camadas, como em Lotes), foco volta ao gatilho, corpo com rolagem própria, largura `min(largura ?? 480, 100vw - 24px)`.
  - `Dialogo(props: { aberto: boolean; titulo: string; descricao?: ReactNode; aoFechar: () => void; acoes: ReactNode; tom?: 'normal'|'perigo' })`.
  - `useAvisos(): { avisar(a: { tipo: 'sucesso'|'atencao'|'erro'; texto: string; acao?: { rotulo: string; aoClicar: () => void } }): void }` — região `aria-live=polite` (erro: `assertive`), some em 6 s, pausa com foco/hover.
  - `MolduraGrafico(props: { titulo: string; periodo?: string; unidade?: string; fonte: string; atualizadoEm?: string; resumo: string; children: ReactNode })` — `resumo` = alternativa textual; fonte e data sempre visíveis.

- [ ] **Step 1: Checagem que falha** — `verifica-componentes.mjs 4`: abrir a Gaveta da galeria por teclado → foco no primeiro campo; Tab no último elemento volta ao primeiro; com a Selecao aberta dentro dela, Esc fecha só a lista e o segundo Esc fecha a gaveta, com foco de volta no botão que a abriu (Review Focus 4); Dialogo idem com foco preso; `avisar({tipo:'sucesso'})` cria texto dentro de `[aria-live]`; MolduraGrafico mostra fonte e data. Hoje → falha.
- [ ] **Step 2: Implementar** os quatro componentes. Não migrar a gaveta de Lotes aqui (isso entra na implementação aprovada de Lotes).
- [ ] **Step 3: Verificar** — `verifica-componentes.mjs todas` + `verifica-lotes.mjs` 16/16 + tsc/oxlint/build. Marcar no `todo.md` a base como pronta só se os 6 critérios da seção 9 do briefing estiverem atendidos.

### Task 5: Pesquisa de referências (Mobbin, Pinterest, Behance, documentação)

**Files:**
- Create: `docs/redesign/referencias.md`, `docs/redesign/referencias/` (capturas)

**Interfaces:**
- Produces: `referencias.md` com uma seção por tela (17) e uma geral; cada referência = `fonte · link · produto/autor · viewport · pergunta que responde · o que adaptar · o que não copiar`.

- [ ] **Step 1: Checagem que falha** — `verifica-inventario.mjs referencias`: 17 seções de tela; cada uma com ≥ 3 referências de pelo menos 2 fontes diferentes entre Mobbin, Pinterest e Behance, todas com link `https://` e o campo "pergunta que responde" preenchido; os 5 projetos Behance do briefing abertos e registrados. Hoje → falha.
- [ ] **Step 2: Pesquisar** no Brave do Kauã (Claude in Chrome), com os termos obrigatórios da seção 5. Mobbin no plano gratuito do Kauã (sem compra); Pinterest só com pins realmente abertos. Captura por referência em `referencias/<nn>-<fonte>-<slug>.png`.
- [ ] **Step 3: Verificar** — checagem → passa; `todo.md`: telas em `Em pesquisa` → subtarefa "referências" feita.

### Task 6: Canvas — quadro "HarvestPoint — Redesign integral"

**Files:**
- Create: Artifact publicado (página HTML) + fonte em `docs/redesign/canvas/index.html`

**Interfaces:**
- Produces: página com (1) visão geral das fases, (2) índice das 17 telas com o status de controle igual ao `todo.md`, (3) seção por tela `#tela-<nn>` com estado atual (captura 1440 + 390) e lugares para A/B/C, (4) quadro comparativo dos componentes compartilhados (Botao, Campo, SeloStatus, Painel, TabelaDados, Gaveta, Dialogo, Avisos, Esqueleto, EstadoVazio) em claro/escuro.

- [ ] **Step 1: Checagem que falha** — `verifica-canvas.mjs` na página publicada: 17 âncoras `#tela-01…#tela-17`, cada uma com status válido e duas capturas do estado atual; o quadro de componentes existe. Hoje → falha.
- [ ] **Step 2: Montar e publicar** (privado); link no `todo.md`.
- [ ] **Step 3: Verificar** — checagem → passa.

### Task 7: Propostas A/B/C — uma tela por vez, na ordem do briefing

Ordem: 04 Dashboard → lote 1 (05 Alertas, 06 Lotes, 07 Detalhe do lote, 08 Leituras, 17 Sensores) → lote 2 (09 Colheita, 10 Exportação, 11 Mercado, 12 Logística) → lote 3 (13 Perfil, 14 Produtores, 15 Propriedades, 16 Culturas) → públicas 01–03 (só ajustes incrementais com problema demonstrado).

**Files:** Modify: Canvas (`#tela-<nn>`), `todo.md`

**Interfaces:**
- Consumes: inventário (Tarefa 1), componentes (Tarefas 2–4), referências (Tarefa 5).
- Produces, por tela: A (refinamento), B (reorganização), C (alternativa de layout), cada uma em 1440 + 390 px, com os 10 itens de "Conteúdo obrigatório" da seção 6 (objetivo, grid/gaps/altura, conteúdo longo/pouco/muito, estados, temas, teclado/toque, animação proposta, prós/contras/riscos, recomendação sem escolher). Direções de partida = seção 7 do briefing.

- [ ] **Step 1: Checagem que falha** — `verifica-canvas.mjs <nn>`: a seção tem A, B e C, cada uma com captura desktop e mobile, os 10 itens e o selo "dados fictícios de protótipo" onde houver número inventado. Hoje → falha.
- [ ] **Step 2: Desenhar** A/B/C usando só os componentes da Fase 3 e textos reais da tela.
- [ ] **Step 3: Verificar** — checagem → passa; status `Proposta pronta` → `Em revisão do usuário`.
- [ ] **Step 4: PARAR.** Mostrar a tela ao Kauã e esperar a decisão no formato da seção 8. Pode-se seguir desenhando a próxima tela enquanto ele decide; **não** se implementa nada.

### Task 8: Ajustes pedidos na revisão

**Files:** Modify: Canvas `#tela-<nn>`, `todo.md`, `docs/redesign/telas/<nn>-<tela>.md`

- [ ] **Step 1:** Registrar a decisão literal do Kauã na seção da tela e no mini-spec `telas/<nn>-<tela>.md` (opção, ajustes, escopo, arquivos que serão tocados e por quê, dependências de backend).
- [ ] **Step 2:** Atualizar o protótipo com os ajustes e detalhar tablet (1024/768) e 360 px.
- [ ] **Step 3:** Status `Aprovada A/B/C` ou `Aprovada com ajustes` só depois de ele confirmar a versão ajustada.

### Task 9: Implementação de UMA tela aprovada (repetir por tela)

**Files:** só os listados no mini-spec da tela (normalmente `src/screens/<nn>_<Tela>Page.tsx` + componentes `ui/`); nunca arquivos de outra tela.

**Interfaces:**
- Consumes: componentes `ui/` (Tarefas 2–4); mini-spec aprovado (Tarefa 8).

- [ ] **Step 1: Checagem que falha** — `verifica-<tela>.mjs` com: os elementos da opção aprovada (por texto/role, não por classe), as funções que já existiam (criar/editar/excluir/filtrar/ordenar/abrir detalhe), estados carregando/vazio/erro (API simulada por CDP `Fetch`), as 6 larguras sem rolagem lateral, tema escuro sem controle branco, teclado e Esc em camadas. Para Lotes, incluir as 16 checagens de `verifica-lotes.mjs`. Rodar antes → falha nos itens novos.
- [ ] **Step 2: Implementar** só a tela aprovada, mantendo chamadas de API, permissões e regras.
- [ ] **Step 3: Verificar** — `verifica-<tela>.mjs` → passa com o backend real; regressões das telas que usam componentes alterados; tsc/oxlint/build sem erro novo (os 4 avisos antigos de `set-state-in-effect` ficam listados como preexistentes); perfil técnico testado ou registrado (Review Focus 5); zoom 200 % e movimento reduzido nos fluxos críticos.
- [ ] **Step 4: Registrar** — capturas antes/depois em `docs/redesign/telas/<nn>/`, relatório da tela com os 9 campos da seção 14, status `Implementada` → `Testada` no `todo.md` e no Canvas. Avisar o Kauã dos arquivos para ele commitar. Próxima tela só com nova aprovação.
