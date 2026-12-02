# Redesign das 17 telas · controle

Espelha o quadro do Canvas. Uma tela só fica "Testada" depois de implementada e testada; protótipo pronto não conta.
Status possíveis: Não analisada → Em pesquisa → Proposta pronta → Em revisão do usuário → Aprovada A/B/C ou Aprovada com ajustes → Implementada → Testada (ou Rejeitada / Pendente de decisão).

Atualizado em 26/11/2026 (responsividade = sem rolagem horizontal em 375 px e 1024 px, conferido no navegador). Canvas: https://claude.ai/artifact/9NiHpwU9tkvmKxdtMnQMyH

### 01 — Landing — `/`
Status: Em pesquisa · Pública · concluída na fase 1; só ajustes com problema demonstrado

- [x] auditoria
- [x] referências
- [ ] protótipo A/B/C
- [ ] revisão do usuário
- [ ] implementação
- [ ] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 02 — Login — `/login`
Status: Em pesquisa · Pública · concluída na fase 2

- [x] auditoria
- [x] referências
- [ ] protótipo A/B/C
- [ ] revisão do usuário
- [ ] implementação
- [ ] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 03 — Cadastro — `/criar-conta`
Status: Em pesquisa · Pública · concluída na fase 2; pendências: foto no celular e ordem de leitura

- [x] auditoria
- [x] referências
- [ ] protótipo A/B/C
- [ ] revisão do usuário
- [ ] implementação
- [ ] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 04 — Dashboard — `/dashboard`
Status: Testada · Fase 4 · Aprovada com ajustes (24/11/2026): manter a base atual, sem tirar nada, organizar sem vãos, aplicar os componentes e animar; as montagens A/B/C foram recusadas

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [x] acessibilidade
- [x] testes
- [ ] documentação

### 05 — Alertas — `/alertas`
Status: Implementada · Aprovada (Em aberto × Resolvidos, popup de resolver)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 06 — Lotes — `/lotes`
Status: Implementada · Aprovada (resumo + tabela ou cartões)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 07 — Detalhe do lote — `/lotes/:id`
Status: Implementada · Aprovada (painel do talhão, dados reais do banco)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 08 — Leituras IoT — `/leituras`
Status: Implementada · Refeita a pedido (sensor → lote → fazenda → produtor, detalhe com gráfico)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 09 — Janela de colheita — `/inteligencia/colheita`
Status: Implementada · Aprovada A (linha do tempo + tabela)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 10 — Janela de exportação — `/inteligencia/exportacao`
Status: Implementada · Aprovada A (painel + gráfico mensal + destinos)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 11 — Mercado — `/mercado`
Status: Implementada · Aprovada A com gráfico melhorado

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 12 — Logística — `/logistica`
Status: Implementada · Aprovada A + 5 ideias (mapa das saídas, distância, valor por saída, dicas, checklist)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 13 — Perfil — `/conta`
Status: Implementada · Refeita no padrão agro (cartão de identificação + abas); título e cartão alinhados às abas

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 14 — Produtores — `/cadastros/produtores`
Status: Implementada · Aprovada A (diretório + e-mail pelo Outlook)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 15 — Propriedades — `/cadastros/propriedades`
Status: Implementada · Aprovada A + página de detalhe com mapa, lotes e sensores

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 16 — Culturas — `/cadastros/culturas`
Status: Implementada · Aprovada A (Herbário)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

### 17 — Sensores — `/cadastros/sensores`
Status: Implementada · Aprovada A (console de frota)

- [x] auditoria
- [x] referências
- [x] protótipo A/B/C
- [x] revisão do usuário
- [x] implementação
- [x] responsividade
- [ ] acessibilidade
- [ ] testes
- [ ] documentação

---

## Auditoria técnica · 26/11/2026

Relatório completo: `harvestpointcompleto/AUDITORIA_2026-11-26.md`.

Corrigido:
- [x] Build de produção quebrado (9 erros de TypeScript de código morto)
- [x] CSP do `vercel.json` bloqueava todos os mapas e a busca por CEP/nome em produção
- [x] Leituras do ESP32 sem autenticação: chave `DISPOSITIVO_CHAVE` (obrigatória em produção), sem autocadastro de sensor em produção, limite de 120/min
- [x] Usuário logado gravava leitura em sensor de outra conta pelo `POST /api/leituras`
- [x] Qualquer usuário registrava cotação de mercado (agora só técnico); dado inválido dava erro 500
- [x] Token de login sem validade (agora 30 dias) e sessão expirada travava o app (agora volta ao login)
- [x] Consultas repetidas (N+1): Dashboard 91 → 31 consultas, Lotes 64 → 5
- [x] `limit` sem teto em `/api/leituras` e CSV aceitando fórmulas do Excel
- [x] Requisições sem tempo limite (axios 30 s, APIs externas 10–15 s)
- [x] Suíte do Rails travava no Windows ao passar de 50 testes (paralelismo desligado por padrão)
- [x] Testes: +13 no Rails (61 no total) e 10 testes de lógica no frontend (`npm test`)

Pendente (precisa de você):
- [ ] Definir `DISPOSITIVO_CHAVE` no servidor e no firmware antes de publicar o backend
- [ ] Configurar SMTP para o e-mail de "Esqueci a senha"
- [ ] Trocar a URL de exemplo do backend no `vercel.json`
- [ ] Commitar e publicar (nada foi commitado)

## Revisão para a apresentação · 01/12/2026

Relatório completo: `REVISAO_2026-12-01.md` na raiz do projeto.

- [x] Foco em manga e uva (maracujá, "cavera" e culturas duplicadas removidos do banco, do seed e das telas)
- [x] Contas de teste vazias apagadas (5, com autorização); cópia do banco feita antes
- [x] Demonstração 1: Sítio Araçá (Glória do Goitá - PE), com o sensor físico ESP32-01 e um sensor simulado
- [x] Demonstração 2: Fazenda Demonstração (Petrolina - PE), leituras simuladas até hoje
- [x] "Fora da faixa" pela faixa da cultura do lote (antes limites fixos)
- [x] Sensor: alerta único, valores inválidos/duplicados/futuros recusados, autocadastro desligado
- [x] Dependências: websocket-driver e react-router atualizados (0 vulnerabilidades)
- [x] Senhas públicas de abraao@ e maria@ trocadas (01/12, autorizado); novas no arquivo de contas
- [ ] Teste com o ESP32 físico (`TESTE_SENSOR_FISICO.md`)
