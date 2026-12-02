# Login e cadastro · plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Levar login e cadastro para a direção A (continuação da landing): mesma foto e cabeçalho transparente, cartão branco à direita, cadastro com o perfil primeiro e o passo a passo "Tenha em mãos" à esquerda.

**Architecture:** Mudam só o visual e a ordem dos blocos em `2_LoginPage.tsx`, `3_SignupPage.tsx` e no `auth.css` compartilhado. Estado, validação e chamadas à API ficam exatamente como estão.

**Tech Stack:** React 19 + TypeScript + Vite 8, CSS puro (`auth.css`).

**Spec:** `docs/superpowers/specs/2026-11-24-login-cadastro-design.md`

## Global Constraints

- Não mudam: `login`, `signup`, `readApiError`, `validarConta`, `validarFazenda`, `fazendaParaApi`, `errosDoBackend`, `pegarLocalizacao`, os estados (`cad`, `convite`, `role`, `fazendaAgora`, `fazenda`, `erros`, `erroGeral`, `errosLista`, `enviando`) nem os `id` dos campos (`login-email`, `login-senha`, `cad-nome`, `cad-email`, `cad-senha`, `cad-convite`, `faz-nome`, `faz-municipio`, `faz-area`, `faz-lat`, `faz-lon`).
- Fundo das duas telas: `hero-fundo-1440.jpg` (≥1441 px ou alta densidade: `hero-fundo-2880.jpg`; <900 px: `hero-fundo-900.jpg`), véu `linear-gradient(180deg, rgba(10,22,14,.55), rgba(10,22,14,0) 22%), linear-gradient(100deg, rgba(10,22,14,.93), rgba(10,22,14,.72) 48%, rgba(10,22,14,.45))`.
- Cartão: 470 px, raio 20, sombra `0 40px 90px rgba(0,0,0,.4)`, sempre à direita no desktop. Verde de ação `#3F6B4A`; foco com borda `#3F6B4A` e anel `rgba(63,107,74,.16)`.
- Sem "Plataforma ativa no Vale do São Francisco", sem ícone no topo do cartão e sem "esqueci a senha". O rótulo do e-mail passa a ser "E-mail".
- Ninguém commita: o Kauã commita.

## Review Focus

1. **Erro do backend no cadastro de técnico** (convite errado): a mensagem precisa aparecer embaixo do campo de convite, que continua visível. → teste na Tarefa 2.
2. **Trocar de perfil depois de preencher:** ao voltar de Técnico para Proprietário, os campos da fazenda reaparecem com o que já estava digitado. → teste na Tarefa 2.
3. **Celular baixo (375×667):** o botão "Criar conta" é alcançado rolando a página, sem rolagem dentro do cartão. → teste na Tarefa 3.
4. **Envio duplo:** clicar duas vezes em "Entrar" envia uma vez só, e o botão fica desativado com "Entrando…". → teste na Tarefa 1.
5. **Teclado:** Tab percorre perfil, campos e botão em ordem visual, com foco visível. → teste na Tarefa 3.

## Como verificar

Script de checagem por CDP (Edge sem janela), no mesmo padrão do `verifica-landing.mjs`: `verifica-auth.mjs <1|2|3|todas>` contra `http://localhost:5173`. Cada expressão abaixo roda na página, e o valor esperado vem depois da seta. Checagens técnicas: `npx tsc -b && npx oxlint && npx vite build`.

---

### Task 1: Base compartilhada (`auth.css`) e login

**Files:**
- Modify: `apps/web/src/screens-public/auth.css` (fundo, véu, topo, `.hp-auth-main` em grid, cartão, campos, botão; remove `.hp-auth-status`, `.hp-auth-card-icone`, regras `--signup` invertidas)
- Modify: `apps/web/src/screens-public/2_LoginPage.tsx` (JSX do topo, do texto da esquerda e do cartão)

**Interfaces:**
- Produces: classes `.hp-auth-main` (grid `1fr 470px`, gap 72 px; abaixo de 1024 px vira coluna com `.hp-auth-card` em `order: -1`), `.hp-auth-esq` (coluna da esquerda), `.hp-auth-itens` (lista com ícones), `.hp-auth-topo-link` ("Ainda não tem conta? Criar conta" / "Já tem conta? Entrar"). A Tarefa 2 usa as mesmas.

- [ ] **Step 1: Checagem que falha** — em 1280 px, em `/login`: `[getComputedStyle(document.querySelector('.hp-auth')).backgroundImage.includes('hero-fundo'), document.body.innerText.includes('Plataforma ativa'), !!document.querySelector('.hp-auth-card-icone'), document.querySelector('.hp-auth-card').getBoundingClientRect().left > innerWidth / 2, document.querySelector('label[for=login-email]').textContent.trim()]` → esperado `[true, false, false, true, "E-mail"]`. Hoje retorna `[false, true, true, true, "E-mail profissional"]`.
- [ ] **Step 2: Implementar.** Fundo e véu da landing (Global Constraints) aplicados direto em `.hp-auth`, nas duas telas, por CSS e não por `style` inline. Topo de 76 px, transparente, com borda `rgba(255,255,255,.12)`: logo (link para `/`, como hoje) e `.hp-auth-topo-link`. Esquerda do login: sobrelinha "MANGA E UVA · VALE DO SÃO FRANCISCO", h1 "Bem-vindo de volta." (Newsreader 60/62), texto "Veja como estão seus lotes agora: leituras do sensor, alertas e a janela de colheita." e 3 itens (`sensors` "Leitura do lote a cada 15 segundos", `notifications_active` "Alertas pela faixa da cultura", `event_available` "Janela de colheita × exportação"). Cartão: título "Entrar" (Plus Jakarta 28, alinhado à esquerda), sub "Acesse sua conta do HarvestPoint.", campos E-mail e Senha (mostrar/ocultar como hoje), botão "Entrar →" (mostra "Entrando…" enquanto `enviando`, com `disabled`) e "Não tem uma conta? Criar conta". O rodapé `.hp-auth-foot` continua.
- [ ] **Step 3: Verificar.** O Step 1 → `[true, false, false, true, "E-mail"]`. **(Review Focus 4)** Interceptar `/api/auth/login` com 1 s de atraso (CDP `Fetch`); dois cliques em "Entrar" → só 1 requisição, e durante a espera o botão está `disabled` com "Entrando". Em seguida, `tsc` sem erros.

### Task 2: Cadastro (perfil primeiro, passo a passo à esquerda)

**Files:**
- Modify: `apps/web/src/screens-public/3_SignupPage.tsx` (ordem dos blocos, textos, esquerda)
- Modify: `apps/web/src/screens-public/auth.css` (`.hp-auth-passos`, `.hp-auth-passo`, `.hp-auth-caixa`; ajustes de `.hp-auth-perfil` e `.hp-auth-alterna`)

**Interfaces:**
- Consumes: `.hp-auth-main`, `.hp-auth-esq`, `.hp-auth-itens` e `.hp-auth-topo-link` (Tarefa 1).
- Produces: `.hp-auth-passos` (4 itens `.hp-auth-passo`; o 1º com a classe `agora`) e `.hp-auth-caixa` ("Tenha em mãos").

- [ ] **Step 1: Checagem que falha** — em 1280 px, em `/criar-conta`: `[!!(document.querySelector('.hp-auth-perfis').compareDocumentPosition(document.getElementById('cad-nome')) & 4), document.querySelectorAll('.hp-auth-passo').length, document.querySelector('.hp-auth-caixa')?.innerText.includes('Tenha em mãos'), document.querySelector('.hp-auth-card').getBoundingClientRect().left > innerWidth / 2]` → esperado `[true, 4, true, true]`. Hoje é `[false, 0, undefined, false]`.
- [ ] **Step 2: Implementar.** Esquerda: sobrelinha "COMECE PELA PRÓXIMA SAFRA", h1 "Crie sua conta.", texto "Em poucos minutos você cadastra a fazenda e começa a acompanhar cada lote.", e os passos com estes textos (título / linha):
  1. "Crie a conta e a fazenda" / "Agora, neste formulário. A fazenda pode ficar para depois."
  2. "Cadastre os lotes" / "Nome, área e a cultura de cada um (manga ou uva)."
  3. "Ligue o kit ESP32 no lote" / "Ele mede temperatura e umidade do ar a cada 15 segundos."
  4. "Acompanhe os alertas" / "Fora da faixa da cultura, o painel avisa e mostra a janela de colheita."

  Caixa "Tenha em mãos": `mail` "Um e-mail e uma senha de pelo menos 6 caracteres"; `location_on` "Município, área (ha) e a localização da fazenda (o GPS do celular preenche)"; `key` "Técnico de campo: o código de convite da coordenação".

  Cartão: título "Criar conta", sub "Primeiro, como você vai usar o HarvestPoint?", os perfis (Proprietário "Gestor da fazenda" / Técnico de campo "Com código de convite"), Nome completo, E-mail e Senha lado a lado (`.hp-auth-grade`), e a fazenda (para proprietário: título "SUA FAZENDA" com o alterna "Cadastrar agora / Depois", campos e "Usar minha localização (GPS)") **ou** o convite (para técnico) com o texto "O técnico vê todas as propriedades, por isso o cadastro precisa do convite.". Depois, o resumo de erros (como hoje), o botão "Criar conta" ("Criando conta…" enquanto `enviando`) e "Já tem uma conta? Entrar".
- [ ] **Step 3: Verificar.** O Step 1 → `[true, 4, true, true]`.
  - Clicar em Técnico → `[!!document.getElementById('faz-nome'), !!document.getElementById('cad-convite')]` → `[false, true]`. Enviar com nome, e-mail e senha válidos e o convite vazio → `document.getElementById('cad-convite-erro').textContent` → `"Informe o código de convite"`.
  - **(Review Focus 1)** Com o backend rodando, digitar o convite "chute" e enviar → o erro do backend aparece em `#cad-convite-erro`, e `#cad-convite` continua no DOM.
  - **(Review Focus 2)** Como proprietário, digitar "Fazenda Teste" em `#faz-nome`, trocar para Técnico e voltar para Proprietário → `document.getElementById('faz-nome').value` → `"Fazenda Teste"`.

### Task 3: Celular, teclado e verificação final

**Files:** `auth.css` (só as regras de largura que alguma checagem pedir)

- [ ] **Step 1: Sem rolagem horizontal nem dentro do cartão** — em 1440, 1280, 768, 390 e 375 px, nas duas rotas: `[document.documentElement.scrollWidth <= innerWidth, (c => c.scrollHeight <= c.clientHeight + 1)(document.querySelector('.hp-auth-card'))]` → `[true, true]`.
- [ ] **Step 2: Ordem no celular** — em 375 px: em `/login`, o topo de `.hp-auth-card` fica acima do topo de `.hp-auth-itens`; em `/criar-conta`, fica acima do topo de `.hp-auth-passos` → `true` nos dois casos. **(Review Focus 3)** Em 375×667, `/criar-conta`: rolar até o fim → o botão "Criar conta" fica visível (`getBoundingClientRect().bottom <= innerHeight`).
- [ ] **Step 3: Teclado (Review Focus 5)** — em `/criar-conta`, a partir do topo, Tab segue a ordem: link do logo → link "Entrar" do topo → Proprietário → Técnico → Nome → E-mail → Senha. `getComputedStyle(document.activeElement).outlineStyle !== 'none'` em cada passo.
- [ ] **Step 4: Login real** — com o backend rodando e a conta de demonstração (senha no arquivo local do scratchpad), entrar leva a `/dashboard`; com a senha errada, aparece a mensagem genérica do backend.
- [ ] **Step 5: Checagens técnicas** — `npx tsc -b && npx oxlint && npx vite build` → sem erros, `✓ built`. Movimento reduzido: `.hp-auth-card` sem animação.
- [ ] **Step 6: Fotos** — fotografar as duas telas em 1440 e 375 px e mostrar ao Kauã ao lado dos esboços aprovados.
