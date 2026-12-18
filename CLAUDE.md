# Clientiva — contexto do projeto

Leia este arquivo inteiro antes de começar. Ele resume tudo o que já foi decidido, para que qualquer conversa com o Claude (em qualquer conta) continue o projeto de onde parou. Atualize a seção "Estado atual" ao fim de cada sessão de trabalho.

Última atualização: 18/12/2026.

---

## 1. Quem é o dono do projeto

- **Victor**, empresário de vendas pela internet e marketing digital (infoprodutos, venda de sites e serviços).
- **Não sabe programar, está aprendendo.** Explique tudo passo a passo, de forma bem mastigada.
- Usa **Windows**, **VS Code** e o **Claude Code no terminal**. Quando ele precisar digitar um comando, diga exatamente o que digitar, em qual pasta e o que deve aparecer se der certo.
- Fale sempre em **português do Brasil**. Fuso horário: Cuiabá (America/Cuiaba).

## 2. O que é a Clientiva

Um **CRM vendido como produto para várias empresas** (multiempresa / SaaS). O mesmo sistema atende muitos clientes; cada empresa vê só os próprios dados e ajusta o CRM ao seu jeito de vender, sem mexer no código. A equipe da Clientiva (Victor) cadastra as empresas, configura e faz a manutenção conforme a necessidade de cada cliente.

**Regra de ouro: nada "chumbado" para uma empresa.** Tudo que muda de cliente para cliente vira configuração no banco de dados (etapas do funil, origens de lead, produtos, tags, nome e logo). Pedidos específicos viram configuração ou opção liga/desliga, nunca uma cópia do sistema.

Público: pequenas empresas e profissionais que vendem pela internet e hoje controlam leads em WhatsApp e planilhas.

O CRM responde, para cada empresa: quem são meus leads e clientes; em que etapa cada um está; o que a equipe precisa fazer hoje; quanto estamos vendendo. Funciona no computador e no celular (responsivo).

> Atenção: a especificação original (`especificacao-original.md`, nesta pasta) descreve um CRM pessoal de um só usuário. **Este arquivo (CLAUDE.md) vale mais que ela** onde os dois divergem (multiempresa, equipe, tabelas, fases).

## 3. Decisões já tomadas

| Decisão | Escolha |
| --- | --- |
| Nome | **Clientiva** |
| Modelo | Produto multiempresa, configurável por cliente |
| Etapas do funil | Configuráveis por empresa. Padrão para empresa nova: Novo lead → Em contato → Proposta enviada → Negociação → Fechado (ganho) → Perdido |
| Identidade visual | Clara, leve e sofisticada (abaixo) |
| Stack | Next.js (App Router) + TypeScript, Tailwind CSS + shadcn/ui, Supabase (Postgres + Auth + RLS), GitHub, Vercel |

**Paleta de cores**

| Cor | Código | Uso |
| --- | --- | --- |
| Marfim | `#FAF8F4` | Fundo das telas |
| Areia | `#F0EBE3` | Fundo de apoio, menu lateral, colunas do Kanban |
| Champanhe | `#C9A96E` | Destaque: botões principais, bordas, ícones (texto grafite por cima, nunca branco) |
| Sálvia | `#A7B59E` | Sucesso: venda ganha, tarefa concluída |
| Bronze | `#7D5D35` | Textos de destaque e links |
| Grafite | `#2D2C33` | Títulos e textos (no lugar do preto) |

Fontes: títulos em **Cormorant Garamond** (serifada), textos em **Inter**. Sem preto puro nem cores fortes.

**Ainda em aberto:** a primeira empresa piloto (sugestão: o próprio negócio do Victor como cliente nº 1) e o domínio (ex.: clientiva.com.br — verificar no Registro.br e a marca no INPI antes de divulgar).

## 4. Estrutura de dados

Toda tabela tem `empresa_id` e **RLS ativado**: um usuário só vê linhas da empresa de que é membro.

| Tabela | Campos principais |
| --- | --- |
| empresas | id, nome, logo, plano, ativa, criado_em |
| membros | empresa_id, usuario_id, papel (dono / gestor / vendedor) |
| convites | empresa_id, email, papel, aceito |
| etapas_funil | empresa_id, nome, ordem, tipo (aberta / ganho / perdido) |
| origens | empresa_id, nome |
| produtos | empresa_id, nome, valor_padrao |
| contatos | empresa_id, nome, telefone, email, origem_id, tags, observacoes, responsavel_id, criado_em |
| negocios | empresa_id, contato_id, produto_id, titulo, valor, etapa_id, status (aberto/ganho/perdido), data_prevista, responsavel_id, criado_em |
| tarefas | empresa_id, contato_id, negocio_id, titulo, data_hora, concluida, responsavel_id, criado_em |
| interacoes | empresa_id, contato_id, tipo (ligação/mensagem/reunião/nota), descricao, data, autor_id |

Papéis: **dono** (tudo, inclusive equipe e configurações), **gestor** (vê e edita tudo, sem equipe e configurações), **vendedor** (seus contatos, negócios e tarefas). Acima deles, o **administrador da Clientiva** (equipe do Victor) cria, ativa e desativa empresas.

Telas do MVP: Login e convite · Hoje · Contatos · Detalhe do contato · Funil (Kanban) · Painel · Configurações da empresa · Administração Clientiva.

## 5. Fases (uma por vez, com confirmação do Victor ao fim de cada uma)

| Fase | Conteúdo | Estimativa |
| --- | --- | --- |
| 0 | Preparar o computador: Node.js LTS, Git, contas GitHub/Supabase/Vercel, pasta do projeto `C:\Projetos\Clientiva` (já criada, fora do OneDrive) | 1 a 2 dias |
| 1 | Base multiempresa e login: projeto Next.js com paleta e fontes, Supabase, tabelas empresas e membros com RLS, login, duas empresas de teste (A e B), menu lateral | 5 a 7 dias |
| 2 | Contatos: cadastro, lista, busca, filtros, detalhe, botão WhatsApp | 4 a 6 dias |
| 3 | Funil e negócios: etapas padrão por empresa, produtos, Kanban com arrastar e soltar | 5 a 7 dias |
| 4 | Tarefas e histórico: tela "Hoje" por usuário, interações | 4 a 6 dias |
| 5 | Painel: vendido no mês, leads novos, conversão, valor por etapa, filtro por vendedor | 3 a 4 dias |
| 6 | Equipe, configurações e administração: convites, papéis, configurações da empresa, painel admin | 5 a 7 dias |
| 7 | Importação CSV (com prévia e aviso de duplicados) e ajustes | 3 a 5 dias |
| 8 | No ar e empresa piloto: Vercel, domínio, termos e privacidade (LGPD), backups, primeira empresa real | 2 a 3 dias |

Total: cerca de 9 a 10 semanas com 1 a 2 horas por dia. **Teste obrigatório em toda fase:** dados criados na Empresa A não podem aparecer na Empresa B.

Fica para depois do MVP: planos e cobrança recorrente, leads automáticos (formulários e Meta), automações, WhatsApp, campos personalizados, marca própria por cliente, IA.

## 6. Regras de trabalho para o Claude

1. Antes de escrever código, explique em poucas palavras o que vai fazer e por quê.
2. Peça confirmação antes de instalar pacotes, apagar arquivos ou mudar algo grande.
3. Nunca coloque senhas ou chaves no código. Use `.env.local` (no `.gitignore`). A chave `service_role` do Supabase nunca vai para o navegador.
4. Commit no Git ao fim de cada etapa, com mensagem clara.
5. Se der erro, explique em português simples e como resolver.
6. Código organizado e comentado em português nos pontos importantes.
7. Priorize o simples que funciona.
8. Nada específico de um cliente escrito no código.
9. Use os plugins e skills disponíveis na conta (por exemplo, a skill de design de interface ao criar as telas) e confirme com o Victor quando usar uma ferramenta nova.

## 7. Custos

Construir e testar: grátis (planos gratuitos de Supabase, Vercel, GitHub). Com o primeiro cliente pagante: Supabase Pro (a partir de US$ 25/mês, evita pausa por inatividade e tem backup) e Vercel Pro (a partir de US$ 20/mês por pessoa; o plano Hobby é só para uso pessoal). Domínio .com.br: cerca de R$ 40/ano. Preços de dezembro de 2026.

## 8. Materiais

- Planejamento detalhado (doc com checklists por fase): https://claude.ai/artifact/F7aNBGyBteCi6tMyPxcn76
- Portfólio / apresentação (13 slides): https://claude.ai/artifact/D1ZyRcB5ENLVhSEU7xoNEz
- Especificação original: `especificacao-original.md` nesta pasta

Os links acima abrem na conta onde foram criados. Em outra conta, use este arquivo como fonte principal.

## 9. Estado atual

- 18/12/2026: escopo, nome, cores e plano definidos; portfólio e planejamento prontos.
- 18/12/2026: pasta do projeto movida para `C:\Projetos\Clientiva` (fora do OneDrive), com este CLAUDE.md e a `especificacao-original.md`. A cópia antiga em `Documentos\CRM Clientiva` não vale mais.
- 18/12/2026: **Fase 0 concluída.** Já estavam instalados: Node.js v26.14.0, npm 11.21.3, Git 2.56.0 e VS Code. Git configurado (nome "Clientiva", e-mail contato.clientiva@gmail.com). Contas: GitHub (usa a conta pessoal já existente do Victor, `victorgabrielcostadesousa6-ai`), Supabase (login com GitHub, ainda sem organização/projeto) e Vercel (plano Hobby, time `clientivacrm`, login com GitHub). Não há repositório nem código ainda. O GitHub CLI (`gh`) não está instalado; ver na Fase 1 como enviar o código (login do Git/GitHub). Um e-mail @gmail.com serve por ora; e-mail profissional com domínio fica para a Fase 8.
- 18/12/2026: **Fase 1 concluída (código).** Next.js 16 (usa `proxy.ts` no lugar de middleware; `cacheComponents` desligado) com paleta e fontes, login por e-mail/senha, menu lateral (Hoje, Contatos, Funil, Painel, Configurações; as 4 últimas são placeholders). Supabase: organização "Clientiva", projeto `clientiva` (ref `mvtvupngnmwtqjzyfszv`, região Americas, plano Free), tabelas `empresas`, `membros`, `administradores` com RLS (SQL em `supabase/migrations/0001_base_multiempresa.sql`); funções `minhas_empresas()` e `sou_admin_clientiva()`. Chave pública em `.env.local` (fora do Git; recriar em Settings > API Keys se perder). Empresas de teste A e B com donos `dono.a@teste.clientiva.dev` e `dono.b@teste.clientiva.dev` (senha de teste no arquivo local `supabase/seed-teste.sql`, fora do Git; **apagar antes de produção**). Teste de isolamento A x B passou (cada dono vê só a própria empresa; anônimo não vê nada). Repositório privado: github.com/victorgabrielcostadesousa6-ai/clientiva (branch `main`).
- Envio ao GitHub feito via GitHub CLI (`gh`, instalado e logado; `gh auth setup-git` configurado). Senha do banco do Supabase foi gerada no painel e não foi guardada; se precisar, redefinir em Settings > Database.
- 18/12/2026: **Fase 2 concluída.** Migração `supabase/migrations/0002_contatos.sql` (já rodada no Supabase): tabelas `origens` (padrão criado por trigger em toda empresa nova: WhatsApp, Instagram, Indicação, Site, Anúncio, Outro) e `contatos`, função `meu_papel()`. RLS: dono/gestor veem e editam todos os contatos da empresa e podem apagar; vendedor só os seus. Telas: lista com busca (nome/telefone/e-mail), filtro por origem e tag, botão WhatsApp (wa.me, assume +55), novo contato e detalhe/edição/apagar. Teste A x B passou (B não vê, não cria na A, não apaga da A). Existe um contato de teste "Cliente da A".
- Dica técnica: para rodar SQL no Supabase sem senha do banco, o SQL Editor do painel aceita `monaco.editor.getModels()[0].setValue(...)` via navegador, depois Ctrl+Enter. Sempre salvar a migração em `supabase/migrations/`.
- 18/12/2026: **Fase 3 concluída.** Migrações `0003_funil_negocios.sql` e `0004_integridade_empresa.sql` (rodadas no Supabase): `etapas_funil` (6 etapas padrão por empresa via trigger, tipo aberta/ganho/perdido), `produtos`, `negocios` (status acompanha o tipo da etapa por trigger; triggers impedem ligar contato/produto/origem de outra empresa). RLS igual aos contatos (vendedor só vê os seus negócios; dono/gestor gerenciam etapas e produtos). Telas: Funil em Kanban com arrastar e soltar (HTML5, sem biblioteca; total por coluna), Novo negócio, e cadastro simples de Produtos em Configurações. Teste A x B passou. Ainda não há edição/apagar de negócio na interface (só mover), nem edição das etapas (Fase 6).
- 18/12/2026: **Fase 4 concluída.** Migração `0005_tarefas_interacoes.sql` (rodada; inclui correção do trigger `checar_mesma_empresa_2`): `tarefas` e `interacoes` com RLS (tarefas: dono/gestor veem todas, vendedor só as suas; interações visíveis a quem enxerga o contato). Tela **Hoje** pessoal (só tarefas do usuário logado: atrasadas e de hoje, no fuso de Cuiabá, helper em `src/lib/datas.ts`), com criar/concluir/apagar tarefa; no detalhe do contato há Tarefas e Histórico (ligação, mensagem, reunião, nota). Server actions em `src/app/(app)/tarefas-actions.ts`. Teste A x B passou.
- 18/12/2026: **Fase 5 concluída.** Migração `0006_painel.sql` (rodada): `negocios.fechado_em` (preenchido por trigger ao ganhar/perder) e `membros.nome`. Tela Painel (mês atual em Cuiabá): vendido no mês, leads novos, conversão (ganhos / fechados), total em aberto e barras de valor por etapa; dono/gestor filtram por vendedor, vendedor vê só os próprios números. Cálculo feito no servidor Next a partir das tabelas (sem views).
- 18/12/2026: **Fase 6 concluída.** Migração `0007_equipe_admin.sql` (rodada): `convites`, políticas para o dono gerir equipe/empresa (nome e logo), funções `aceitar_convite()` (chamada automaticamente no primeiro acesso em `empresaAtual()`), `admin_criar_empresa()` e `admin_definir_ativa()` (só administradores) e `meu_papel()` agora exige empresa ativa (empresa desativada perde o acesso). Telas: `/cadastro` (convidado cria acesso com o e-mail do convite; e-mail de confirmação do Supabase, rota `/auth/confirm`), Configurações (dono: nome da empresa, equipe e convites, etapas do funil com renomear/ordenar/apagar, origens; dono e gestor: produtos) e `/admin` (só administradores Clientiva: criar empresa com convite ao dono, desativar/reativar). Convite NÃO envia e-mail próprio: o dono avisa a pessoa para usar /cadastro. Decisão: sem chave `service_role`/secret no projeto (nada de segredo no servidor). Testes A x B, papéis e admin passaram. Contas de teste extras (local): `admin@teste.clientiva.dev`, `vendedor.a@teste.clientiva.dev` (senha de teste no seed local).
- **Para o Victor virar administrador de verdade (fazer na Fase 8):** cadastrar-se no sistema com o e-mail real e inserir o `usuario_id` dele na tabela `administradores` pelo SQL Editor (`insert into administradores select id from auth.users where email = '...'`). Também apagar as contas `@teste.clientiva.dev` antes de ir para produção.
- 18/12/2026: **Fase 7 concluída.** Tela `/contatos/importar` (botão "Importar CSV" na lista): leitura do CSV no navegador (`src/lib/csv.ts`, aceita `;` ou `,`, aspas, BOM), mapeamento automático de colunas (nome, telefone, e-mail, origem, tags) ajustável, prévia das 8 primeiras linhas, aviso de duplicados (mesmo telefone ignorando +55/formatação ou mesmo e-mail, na empresa ou repetido no próprio arquivo), opção de importar duplicados e inserção em lotes de 200 (máx. 2000 linhas por arquivo). Origem do CSV só é ligada se o nome bater com uma origem existente. Testado com arquivo de exemplo (3 importados, 2 duplicados e 1 sem nome ignorados).
- 18/12/2026: **Fase 8 (parcial) — sistema NO AR** em https://clientiva-gold.vercel.app (Vercel, time `clientivacrm`, Hobby; deploy automático a cada push na `main`). Variáveis de ambiente na Vercel: NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Supabase Auth: Site URL = produção; Redirect URL `https://clientiva-gold.vercel.app/**`. Páginas /termos e /privacidade (modelos) criadas, públicas. /login, /termos e /privacidade respondem 200 em produção.
- **Pendências da Fase 8 (só o Victor pode / decisões dele):**
  1. Domínio próprio (ex.: clientiva.com.br; checar Registro.br e INPI; ~R$ 40/ano) e depois e-mail profissional; ao ligar, trocar Site URL/Redirect no Supabase.
  2. Virar administrador: cadastrar-se com e-mail real e rodar `insert into administradores select id from auth.users where email = '...'`.
  3. Antes do 1º cliente real: apagar contas `@teste.clientiva.dev` e dados de teste (Empresa A/B); criar a empresa piloto pelo /admin (sugestão: negócio do próprio Victor como cliente nº 1).
  4. Planos: Supabase Free não tem backup e pausa por inatividade (Pro ~US$ 25/mês); Vercel Hobby é só uso não comercial (Pro ~US$ 20/mês). Contratar ambos ao ter o 1º cliente pagante.
  5. Revisão jurídica dos Termos e da Privacidade antes de cobrar clientes.
- 18/12/2026: **Rodada de melhorias (migração 0008, já rodada no Supabase):** status do contato (lead/cliente/descartado; negócio ganho vira cliente automaticamente) com filtro e etiqueta na lista; exportar contatos e negócios em CSV para Excel (`/exportar/contatos`, `/exportar/negocios`, separador `;`, proteção contra fórmulas); busca global (`/busca`, caixa no menu); módulo financeiro opcional (`empresas.financeiro_ativo`, ligado pelo dono em Configurações; tabela `lancamentos`, só dono/gestor; página `/financeiro` com receitas, despesas, a receber/pagar do mês). Isolamento testado por REST: B não lê/insere/ativa na A, vendedor não lê, desativado não lê. Conta do Victor (contato.clientiva@gmail.com) é admin e dono da "Empresa Demonstração" (dados de exemplo).
- 18/12/2026: **Redesenho visual:** menu lateral grafite com ícones e busca, títulos serifados só no nível da página (seções em Inter), cartões brancos com borda `linha` (#e6dfd3), contatos em tabela com iniciais/status, kanban com contadores e cartões com avatar, KPIs do painel. Paleta e fontes mantidas. Documentos de reunião e contexto em `docs/`.
- 18/12/2026: **Layout vinho + funções extras (migração 0009, já rodada):** paleta vinho #781f3e / creme #fbf5e9 / menu #211a1b (tokens antigos em globals.css mantêm os nomes, mas com os novos valores); menu com Espaço de trabalho, cabeçalho com busca Ctrl K, atalhos de teclado (`?` mostra), funil com Quadro/Lista, filtros e situação (abertos/fechados/todos), cartões de métricas com minigráfico real (14 dias), Hoje agrupada (Atrasadas/Para hoje/Próximas/Concluídas), editar negócio (`/funil/[id]`) com fechar como ganho/perdido + motivo de perda, painel com meta do mês e motivos de perda, **modo escuro** por usuário (cookie `tema` + user_metadata), **formulário público de leads** (`/f/<token>`, RPC `capturar_lead` com anon, honeypot), **metas por vendedor**, **campos personalizados** nos contatos, linha do tempo e negócios no contato, adiar tarefas (+1 dia/+1 semana). Isolamento testado por REST (anon, B, vendedor). Falta (ideias): lembretes por e-mail/WhatsApp, detecção de duplicados, tags em negócios, anexos.
- **Deploy na Vercel:** commits precisam ter e-mail de autor ligado à conta do GitHub, senão a Vercel marca "Blocked". O e-mail do Git deste repositório é o noreply do GitHub (365774669+victorgabrielcostadesousa6-ai@users.noreply.github.com). Não usar contato.clientiva@gmail.com como autor.
- 18/12/2026 (fim do dia): **Modo escuro refeito** com paleta invertida (fundo #1b1415, cartões #261d20, texto creme, vinho de destaque; variáveis em `html.escuro` no globals.css; use `bg-card`/`bg-white`, não cores fixas). **Deploy corrigido:** Vercel bloqueava commits com autor contato.clientiva@gmail.com; agora o autor é o e-mail noreply do GitHub. Produção: https://clientiva-gold.vercel.app (deploy automático a cada push na `main`). Conta do Victor (contato.clientiva@gmail.com) é admin e dono da "Empresa Demonstração" (e-mail confirmado manualmente no banco porque o e-mail do cadastro não chegou; SMTP próprio é pendência antes de clientes reais). Migrações aplicadas até a 0009.
- 18/12/2026 (noite): **Layout v2 incorporado** (HTML novo do Victor): fonte Schibsted Grotesk, vidro (backdrop-filter) em botões/cabeçalho/menu, pílula vinho animada que desliza no item ativo do menu, entrada animada das páginas (`.pagina`), números que sobem (`valor-animado.tsx`), cartões do funil que deslizam (FLIP) ao mover, destaque verde + aviso ao ganhar negócio, diálogos (Ctrl K e ajuda) com saída animada, `prefers-reduced-motion` respeitado, e 3 logos extras (Órbita, Estrela, Elo) escolhíveis em Configurações (`components/logo.tsx`, coluna `empresas.logo`). Modo escuro mantido com as mesmas variáveis (`--vidro*`, `--cabecalho`).
- **PLANEJAMENTO — pacote dos vídeos + notificações (pedido do Victor, ainda NÃO feito; fazer em lotes, uma migração por lote, com teste de isolamento A x B):**
  1. **Lote A — FEITO (0010_radar_leads.sql, rodada):** view `contatos_radar` (security_invoker) com pontos por interação x recência e temperatura quente/morno/frio; regras por empresa em `empresas.regras_lead` (Configurações, dono); selo em Contatos (filtro + coluna Radar), Funil (cartões) e detalhe; painel "Leads quentes" em Hoje; aviso de contato duplicado (e-mail/telefone igual) ao criar; LGPD no contato: baixar dados (JSON) e anonimizar. Isolamento A x B testado.
  2. **Lote B — FEITO (0011_varios_funis.sql, rodada):** tabela `funis`, `etapas_funil.funil_id`, RPC `criar_funil_modelo` (modelos: em branco, serviços, imobiliária, clínica, loja online, infoproduto); abas de funil no Funil de vendas, funis e etapas em Configurações (dono), etapa escolhida com o nome do funil no formulário de negócio, "fechar negócio" usa o ganho/perdido do mesmo funil, Painel mostra etapas com o nome do funil. Isolamento A x B testado.
  3. **Lote C — FEITO (0012_automacao_webhook.sql, rodada):** tarefa automática ao entrar numa etapa (`etapas_funil.tarefa_titulo/tarefa_dias`, trigger no negócio, responsável do negócio); webhook de saída por empresa (tabela `empresa_segredos`, só o dono lê: URL https + segredo no cabeçalho X-Clientiva-Segredo; eventos lead_novo, negocio_ganho, negocio_perdido, enviados do banco via pg_net, falha nunca bloqueia). Isolamento testado; envio real a um endpoint externo ainda não testado.
  4. **Lote D — FEITO (0013_notificacoes.sql):** sino com contador (tabela `notificacoes`), preferências por tipo (`preferencias_notif`), Web Push (`public/sw.js`, `/api/push`, `inscricoes_push`; chaves VAPID e PUSH_SEGREDO nas variáveis da Vercel, segredo e URL também em `config_interna` no banco, nunca no repositório). Eventos: novo lead, negócio atribuído/ganho/perdido, meta atingida, convite aceito (triggers) e lead quente/esfriando, tarefa vencendo/atrasada (pg_cron a cada 10 min). Aviso no computador ainda precisa ser aceito por cada usuário em Configurações > Notificações.
  5. **Lote E — FEITO (0014_previsao_filtros.sql):** probabilidade por etapa (Configurações) e previsão de vendas no topo do funil; filtros salvos por usuário em Contatos e Funil (tags já existiam e filtram); tela Tarefas da equipe (`/equipe`, dono/gestor, filtro por responsável); Painel com leads, ganhos, vendido e conversão por origem.
  6. **Lote F — FEITO (0015_rodizio_automacoes_utm.sql):** rodízio de leads sem responsável entre vendedores (`empresas.rodizio`); automações prontas ligáveis em Configurações (follow-up 3 dias, reativação 30/60/90 dias, aniversário) rodando por pg_cron na função `varredura_automacoes`; campo aniversário no contato; formulário público aceita `?utm_campaign=` e `?utm_source=` (gravados em `contatos.campanha/fonte_utm`); Painel mostra conversão por campanha. Follow-up/reativação testados só sem erro de execução (sem dados que casem).
  7. **Aprendizados do curso Bitrix24 — FEITO (0016_bitrix_aprendizados.sql):** cor por etapa (Configurações), cadastro rápido de negócio criando contato + empresa cliente juntos, empresas clientes (`organizacoes`, tela /contatos/empresas, campo no contato), checklist e cronômetro nas tarefas com painel de eficiência por pessoa em /equipe, orçamento gerado a partir do negócio (/funil/[id]/orcamento, imprime/PDF), soma de valor por coluna do funil (já existia). Fica para depois: caixa de entrada única e widget de chat (junto do WhatsApp oficial). O relatório curso-bitrix24.md não estava no repositório; implementado a partir da lista do pedido.
  8. **Caixa de entrada única + chat no site — FEITO (0017_caixa_entrada_chat.sql):** tabelas `conversas`/`mensagens` com RLS (vendedor só vê as atribuídas a ele; dono/gestor veem todas), atribuição e transferência entre atendentes (trigger confere que o responsável é da empresa), notificação `mensagem_nova`. Canais: chat do site (`public/widget.js` + iframe `/chat/[token]`, RPCs públicas `chat_iniciar/enviar/ler` com chave aleatória do visitante, limite de 30 conversas/hora) e e-mail registrado à mão (resposta por mailto). Canal `whatsapp` já previsto no banco, aguardando a conta Meta. Trecho do script em Configurações > Chat no seu site. LGPD, duplicados e modelos de funil já estavam feitos (Lotes A e B). Pendente: Bento virar admin (ainda não se cadastrou), legendas 01/04/15/17 (YouTube 429).
  9. **Mensagens prontas, PF/PJ e agente de WhatsApp — FEITO (0018_mensagens_pf_pj_agente.sql):** `/mensagens` (abordagem, datas comemorativas com calendário, aniversários; variáveis {nome} {empresa} {vendedor}; copiar e abrir no wa.me; dono/gestor editam, 13 modelos semeados por empresa, inclusive empresas novas); botão "Mensagens prontas" no contato (para a mensagem de aniversário da automação). Contato PF (CPF) ou PJ (CNPJ, razão social, empresa) com campos que se adaptam. Painel do vendedor mostra as vendas dele, meta e progresso (aviso quando não há meta). Agente de WhatsApp em `/whatsapp` (só dono): configuração, horário, saudação e regras palavra→mensagem; tabelas `agente_whatsapp`/`agente_regras`; NADA é enviado até existir a conta Meta e a IA. Decisão do Victor: logo e layout já definidos, não mexer.
  10. **Hierarquia de permissões — FEITO (0019_hierarquia_gestor.sql, aba /vendedores):** administrador da plataforma (Victor e Bento, tabela `administradores`, /admin) > dono > gestor > vendedor (vê só o que é dele). O gestor cadastra/convida vendedores, remove quem saiu e define metas sem depender do dono; só o dono cria gestores e muda papéis. Remoção é só pela função `remover_membro` (security definer): reatribui contatos, negócios, tarefas e conversas do vendedor a quem removeu, apaga as metas dele e tira o acesso; não há mais DELETE direto em `membros`. Bug achado em teste e corrigido: papel nulo (outra empresa) passava na checagem.
  11. **Cadastro fechado (0020_convite_seguro.sql):** o signup aberto do Supabase Auth está DESLIGADO ("Allow new users to sign up" off, confirmado: signup direto devolve signup_disabled). Só entra quem tem convite: `convites.token` (24 bytes aleatórios), vale 7 dias, uso único, preso ao e-mail; o app não chama mais signUp, e sim a função `criar_usuario_convite` (cria o usuário no banco, sem service_role). Link do convite `/cadastro?t=TOKEN` (botão "copiar link do convite" em Vendedores e /admin, para enviar por WhatsApp). Alternativa sem link: "Criar com senha provisória" (`criar_usuario_provisorio`: admin cria dono; dono cria gestor/vendedor; gestor cria vendedor); a senha aparece uma vez e o proxy obriga a trocar em `/trocar-senha` (flag `trocar_senha` no app_metadata, limpa por `marcar_senha_trocada`). `aceitar_convite()` virou no-op (antes bastava o e-mail coincidir). Testes acharam o mesmo bug de papel nulo duas vezes (usar sempre coalesce nas checagens de papel). SMTP/Resend ainda NÃO ligado: criar conta no Resend, verificar um domínio próprio, gerar API key e colocar em Supabase > Auth > SMTP (smtp.resend.com, porta 465, usuário resend, senha = API key); só então reativar e-mails de convite/recuperação. Usuário de teste do Victor: victor@demo.clientiva.dev, dono da Empresa Demo (senha entregue por chat, não fica no repositório). ATENÇÃO antes de clientes reais: apagar as contas @teste.clientiva.dev (senha conhecida) e a Empresa Demo.
  12. **Aba Metas (/metas, 0021_total_loja.sql):** dono/gestor veem a meta e o realizado de cada vendedor mais o total da loja; o vendedor vê só a própria meta, quanto vendeu e quanto falta, e o total vendido pela loja (função `total_vendido_loja`, que devolve só a soma; ele não vê negócios nem metas dos colegas). Números em gráficos de rosca/pizza em SVG puro (`components/rosca.tsx`): meta da loja, de cada vendedor e do próprio vendedor (percentual no centro, vendido × falta) e, para o gestor, pizza de participação de cada vendedor. Conferido no celular (375 px). Testado por REST: vendedor sem negócios/metas alheios, empresa B negada, anon negado.
  13. **Menu em seções e login com código da empresa (0022_codigo_empresa.sql):** o menu lateral agora tem seções recolhíveis (lembradas no aparelho): Início (Hoje, Painel), Vendas (Funil, Metas, Financeiro se ativo), Relacionamento (Contatos, Empresas, Caixa de entrada, Mensagens), Equipe (Vendedores, Tarefas da equipe; só dono/gestor); rodapé: Configurações, Agente de WhatsApp (só dono), Administração (só admin). Login com 3 campos: Empresa (código de 6 caracteres digitado, `empresas.codigo`, único, não é lista para não expor clientes), e-mail e senha. O servidor entra e depois confere por `login_valido(codigo)` que o usuário pertence à empresa ativa daquele código (admin da plataforma entra sem código); qualquer falha dá a mesma mensagem genérica. O código fica lembrado no aparelho, aparece ao dono em Configurações, a dono/gestor em Vendedores e no convite (/cadastro). Limitação: quem pertence a mais de uma empresa ainda cai na primeira (o código só valida). Códigos atuais: ver Configurações de cada empresa (Empresa Demo: 222H2Y).
  14. **Gestão de equipe, metas mensais e relatórios (0023_niveis_vendedor.sql):** divisão de telas. SÓ DO GESTOR/DONO: Vendedores, Desempenho (`/equipe/desempenho`: leads recebidos, vendas, contatos feitos, tarefas cumpridas/atrasadas, leads sem contato, quentes/frios, meta do mês por vendedor), Cadastro de metas (`/metas/cadastro`), Tarefas da equipe, Relatórios (`/relatorios`), Agente de WhatsApp (só dono). SÓ DO VENDEDOR (e visível a ele): Hoje, Funil, Contatos, Caixa, Mensagens, Painel pessoal e Metas (a própria meta e o total da loja). Cadastro de metas: navegação por mês (cada mês começa sem meta), níveis de vendedor (`niveis_vendedor`, `membros.nivel_id`, padrão Júnior/Pleno/Sênior com meta padrão), botões "Copiar metas do mês anterior" e "Usar meta padrão do nível" (só preenchem quem está sem meta), `definir_nivel()` security definer com coalesce. Relatórios (`src/lib/relatorios.ts`): resumo, vendas, leads por origem, leads quentes/frios, conversão (vendas ÷ leads recebidos) e assertividade (ganhos ÷ fechados), motivos de perda, atividades, meta x realizado dos últimos 6 meses; filtros de período e vendedor; gráfico de barras; CSV em `/exportar/relatorio`; impressão/PDF pelo navegador. Tudo agregado no servidor sob RLS (vendedor nunca vê dados de outros). Menu Equipe: Vendedores, Desempenho, Cadastro de metas, Tarefas da equipe, Relatórios.
  15. **Ambiente de QA (testes) separado da produção:** fluxo a partir de agora: desenvolver na branch `qa`, testar e validar na URL de QA, e só depois fazer merge `qa` -> `main` (a `main` sobe para a produção sozinha). Nunca testar na produção. QA = projeto Supabase próprio `clientiva-qa` (ref `cxrvzjywfoxfabgoenuc`, URL https://cxrvzjywfoxfabgoenuc.supabase.co, banco vazio de clientes reais, migrações 0001 a 0023 aplicadas) + o mesmo projeto Vercel, onde as variáveis `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_AMBIENTE=qa` existem só para Preview da branch `qa` (as de Production continuam no banco atual). O app mostra a faixa amarela "AMBIENTE DE TESTE" quando `NEXT_PUBLIC_AMBIENTE=qa` ou a URL do Supabase é a de QA. Toda migração nova (`supabase/migrations/00NN_*.sql`) é aplicada PRIMEIRO no QA (SQL editor do projeto clientiva-qa), validada, e só depois na produção, junto com o merge. Dados de teste do QA: `supabase/seed-qa.sql` (local, fora do Git; Empresa QA com dono, gestor, vendedor e admin; senha só com o Victor/coordenador). Push e VAPID não estão ligados no QA. Branches de Preview que não sejam a `qa` usariam o banco de produção: não crie outras sem ajustar as variáveis.
  16. **App instalável (PWA) e importação de planilha (feitos na qa):** `src/app/manifest.ts` + ícones PNG em `public/` (192, 512, maskable, apple-touch), `public/sw.js` (tela `offline.html` sem internet, nunca guarda dados em cache, mantém o push) registrado no layout do app; botão "Instalar aplicativo" em Configurações (`components/instalar-app.tsx`; no iPhone mostra o passo a passo). Importar contatos (`/contatos/importar`) aceita .csv e .xlsx (`read-excel-file`), planilha modelo para baixar, colunas CPF/CNPJ e razão social (define PF/PJ), detecta duplicados, até 2.000 por vez. Pendente: validar no celular de verdade e promover qa -> main.
- **Colaborador:** Bento (conta GitHub `bentogianasi-bot`, sócio e dev) tem escrita no repositório e adicionou a pasta `landing/` (landing page e logos). O repositório é público desde 18/12/2026 (histórico varrido, sem segredos). Sempre `git pull --rebase` antes de `git push`.
- **Documentos do projeto (leia ao retomar):** `docs/CONTEXTO.md` (visão geral e decisões), `docs/reuniao-demonstracao.md` (roteiro de venda/demo), `docs/pesquisas/mercado-crm-brasil-e-roadmap.md` (mercado e roadmap), `docs/pesquisas/video-crm-claude-code-supabase.md` (ideias do vídeo), `docs/layout-clientiva.html` (cópia estática do layout). Não há segredos nesses arquivos.
- **Próximo passo: pendências da Fase 8 acima; depois ideias: SMTP próprio para e-mails de cadastro, domínio, página de vendas e proposta comercial.**

## 10. Como continuar em outra conta

1. Abra uma conversa nova (ou o Claude Code na pasta do projeto).
2. Envie este arquivo e diga: "Leia o CONTEXTO.md e continue o projeto Clientiva a partir do Estado atual."
3. No Claude Code, salve este conteúdo como `CLAUDE.md` na raiz do projeto: ele é lido automaticamente em toda sessão.
