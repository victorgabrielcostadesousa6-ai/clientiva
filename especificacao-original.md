# Projeto: CRM próprio

Este arquivo é o contexto do projeto. Leia tudo antes de começar e siga as regras abaixo em toda a conversa.

---

## 1. Quem sou eu

- Meu nome é Victor. Sou empresário e trabalho com vendas na internet e marketing digital.
- **Não sei programar, estou aprendendo agora.** Explique tudo passo a passo, de forma bem mastigada, como se fosse para um iniciante.
- Uso **Windows**, com **VS Code** e o **Claude Code no terminal**. Quando eu precisar digitar um comando, me diga exatamente o que digitar, em qual pasta, e o que deve aparecer se der certo.
- Fale comigo sempre em **português do Brasil**.

---

## 2. O que é o projeto

Um **CRM próprio** para organizar meus contatos, leads e vendas dos meus negócios (infoprodutos, venda de sites e serviços).

O CRM precisa me mostrar, de forma simples:
- quem são meus leads e clientes;
- em que etapa da venda cada um está;
- o que eu preciso fazer hoje (follow-ups e tarefas);
- quanto estou vendendo.

Ele deve funcionar bem **no computador e no celular** (site responsivo).

---

## 3. Funcionalidades do MVP (primeira versão)

1. **Login** — só eu acesso (e-mail e senha).
2. **Contatos / Leads** — cadastrar, editar, buscar e filtrar. Campos: nome, telefone/WhatsApp, e-mail, origem do lead (Instagram, TikTok, indicação, anúncio, etc.), tags e observações.
3. **Funil de vendas em Kanban** — colunas que eu possa arrastar os negócios entre elas. Etapas iniciais: Novo lead → Em contato → Proposta enviada → Negociação → Fechado (ganho) → Perdido.
4. **Negócios** — cada negócio ligado a um contato, com produto/serviço, valor, etapa e data prevista de fechamento.
5. **Tarefas e follow-ups** — tarefas com data e hora, ligadas a um contato ou negócio. Tela "Hoje" com o que está atrasado e o que vence hoje.
6. **Histórico de interações** — registrar ligações, mensagens, reuniões e anotações em cada contato, em ordem de data.
7. **Painel (dashboard) simples** — total vendido no mês, quantidade de leads novos, taxa de conversão e valor parado em cada etapa do funil.
8. **Importar contatos por planilha (CSV)**.

### Fica para depois (não fazer agora)
- Integração com WhatsApp, e-mail e Instagram.
- Receber leads automaticamente de formulários e anúncios do Meta.
- Automações (ex.: criar tarefa sozinho quando o lead muda de etapa).
- Vários usuários e equipe.
- Recursos com IA (resumo do contato, sugestão de próxima ação).

---

## 4. Tecnologias sugeridas

Escolhidas por serem gratuitas para começar e boas para iniciante. Se tiver uma opção melhor, me explique o motivo antes de trocar.

- **Next.js** (App Router) com **TypeScript** — o site/sistema.
- **Tailwind CSS** + **shadcn/ui** — visual.
- **Supabase** — banco de dados (PostgreSQL) e login.
- **GitHub** — guardar o código e o histórico de versões.
- **Vercel** — colocar o CRM no ar.

---

## 5. Estrutura de dados inicial

- **contatos**: id, nome, telefone, email, origem, tags, observacoes, criado_em
- **etapas_funil**: id, nome, ordem
- **negocios**: id, contato_id, titulo, produto, valor, etapa_id, status (aberto/ganho/perdido), data_prevista, criado_em
- **tarefas**: id, contato_id, negocio_id, titulo, data_hora, concluida, criado_em
- **interacoes**: id, contato_id, tipo (ligação/mensagem/reunião/nota), descricao, data

Todas as tabelas devem ter segurança ativada no Supabase (RLS), para que só o meu usuário veja os dados.

---

## 6. Fases do projeto

Fazer **uma fase por vez**. Ao terminar cada fase, me mostre o que foi feito, como testar e espere minha confirmação para seguir.

- **Fase 0 — Preparar o computador:** verificar/instalar Node.js e Git, criar conta no GitHub, Supabase e Vercel, criar a pasta do projeto.
- **Fase 1 — Base do projeto:** criar o projeto Next.js, conectar ao Supabase, tela de login e menu lateral.
- **Fase 2 — Contatos:** cadastro, lista, busca, filtros e página de detalhe do contato.
- **Fase 3 — Funil e negócios:** Kanban com arrastar e soltar.
- **Fase 4 — Tarefas e histórico:** follow-ups, tela "Hoje" e registro de interações.
- **Fase 5 — Painel:** números e gráficos do mês.
- **Fase 6 — Importação CSV e ajustes finais.**
- **Fase 7 — Colocar no ar:** publicar na Vercel e testar no celular.

---

## 7. Regras de trabalho para o Claude

1. Antes de escrever código, explique em poucas palavras **o que vai fazer e por quê**.
2. Peça minha confirmação antes de instalar pacotes, apagar arquivos ou mudar algo grande.
3. **Nunca** coloque senhas ou chaves no código. Use o arquivo `.env.local` e garanta que ele está no `.gitignore`.
4. Ao final de cada etapa, faça um **commit no Git** com uma mensagem clara.
5. Se der erro, me explique o erro em português simples e como resolver.
6. Mantenha o código organizado e comentado em português nos pontos importantes.
7. Priorize o simples que funciona. Nada de complicar antes da hora.

---

## 8. Decisões em aberto (preencher)

- Para qual negócio vou usar o CRM primeiro: ______________________
- Nome do CRM: ______________________
- Cores e identidade visual: ______________________
- Etapas do funil diferentes das sugeridas? ______________________
