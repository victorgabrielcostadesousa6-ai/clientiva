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

> Atenção: a especificação original (`especificacao-original.md`, nesta pasta) descreve um CRM pessoal de um só usuário. **Este CONTEXTO.md vale mais que ela** onde os dois divergem (multiempresa, equipe, tabelas, fases).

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
| 0 | Preparar o computador: Node.js LTS, Git, contas GitHub/Supabase/Vercel, pasta `C:\projetos\clientiva` | 1 a 2 dias |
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
- Roteiro da reunião de demonstração e perguntas ao cliente: `reuniao-demonstracao.md` nesta pasta
- Especificação original: `especificacao-original.md` nesta pasta
- Pesquisas: `pesquisas/video-crm-claude-code-supabase.md` e `pesquisas/mercado-crm-brasil-e-roadmap.md` (mercado BR, preços, WhatsApp, LGPD, RLS e roadmap priorizado P0 a P3)

Os links acima abrem na conta onde foram criados. Em outra conta, use este arquivo como fonte principal.

## 9. Estado atual

- 18/12/2026: escopo, nome, cores e plano definidos; portfólio e planejamento prontos.
- 18/12/2026: **Fase 0 concluída.** Node.js, Git e VS Code instalados; Git configurado (nome Clientiva, e-mail contato.clientiva@gmail.com). GitHub: conta existente do Victor. Supabase: conta ativa, sem projeto. Vercel: plano Hobby, time clientivacrm. Pasta local: C:\Projetos\Clientiva. Nenhum código escrito ainda.
- 18/12/2026: **Fase 1 concluída** (login, menu, Supabase com RLS, empresas de teste A e B; isolamento testado). Código no repositório privado clientiva no GitHub. Fases 2 a 7 concluídas (contatos, funil Kanban, tarefas, painel, equipe/admin, importação CSV, Termos e Privacidade), tudo no GitHub. Publicado em https://clientiva-gold.vercel.app (Vercel). **Pendências do Victor:** domínio, cadastro em /cadastro para virar admin, empresa piloto (apagar dados de teste antes), planos pagos Supabase/Vercel no 1º cliente pagante, revisão jurídica de Termos e Privacidade.

- 18/12/2026: pesquisa de mercado concluída; roadmap priorizado em `pesquisas/mercado-crm-brasil-e-roadmap.md` (P0: domínio, e-mail, LGPD, backups, RLS com índices; P1: WhatsApp simples, captura de leads, campos personalizados).

- 18/12/2026: criado `reuniao-demonstracao.md` (roteiro de 60 min da reunião de demonstração, 68 perguntas ao cliente, ficha de anotação e pós-reunião). Domínio será criado em 19/12.

## 10. Como continuar em outra conta

1. Abra uma conversa nova (ou o Claude Code na pasta do projeto).
2. Envie este arquivo e diga: "Leia o CONTEXTO.md e continue o projeto Clientiva a partir do Estado atual."
3. No Claude Code, salve este conteúdo como `CLAUDE.md` na raiz do projeto: ele é lido automaticamente em toda sessão.

## Logo (18/12/2026)
3 opções criadas no Canva (aguardando escolha do Victor):
- A (wordmark + símbolo champanhe): https://canva.link/wujycom6rh58h30
- B (monograma C bronze/sálvia + "CRM"): https://canva.link/rx8v2xir2u1oi7f
- C (símbolo de duas curvas + wordmark): https://canva.link/d3ecp45h3nnt82c
Obs.: download dos PNGs exportados é bloqueado pela rede da sessão; exportar direto pelo Canva.
