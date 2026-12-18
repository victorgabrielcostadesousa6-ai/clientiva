# Relatório: "How I Built a Custom CRM & Email Marketing Platform"

- Canal: Convology (agência americana, 15 anos; usa o HighLevel no dia a dia) · 39min46 · em inglês · https://youtu.be/CL2mxJ3_SSw
- Fonte: transcrição automática do YouTube + descrição. Não vi as imagens.
- Data da análise: 18/12/2026
- Já planejado ou feito na Clientiva (não repetido aqui como novidade): radar de leads quentes e frios, vários funis, tarefa automática por etapa, webhook e notificações no computador.

## Resumo
O autor mostra uma demo feita com Claude Code que junta **CRM + e-mail marketing** no mesmo sistema, baseada em projetos que já fez para clientes da agência. A tese: hoje CRM e e-mail marketing são quase a mesma coisa (os dados do contato servem para vender para ele), e cada cliente entende "CRM" de um jeito, então o sistema deve ser montado com o que o cliente realmente usa. Termina falando de custos, arquitetura (Cloudflare) e respondendo às objeções de segurança e manutenção.

## O que a demo tem
**CRM**
- **Central de ações / painel inicial:** conversas recentes, atividades, tarefas minhas e da equipe.
- **Funil Kanban** com valor, contato, histórico do negócio; etapas editáveis pela equipe; **probabilidade de ganho por etapa**.
- **Números no topo do próprio funil:** receita em aberto, previsão de fechamento (forecast), quanto fechou, taxa de ganho. Ele diz que clientes reclamam de ter que ir ao painel para ver isso.
- **Papéis e permissões finas:** vendas, suporte, gerente de projetos; funis restritos por equipe.
- **Contatos:** filtros e segmentos, responsável, etapa, campos personalizados criados pelo usuário, **tags**.
- **Ficha do contato:** dados à esquerda, **linha do tempo** no centro (compras, ações, páginas visitadas, e-mails abertos), negócios, tarefas abertas e estatísticas de e-mail do contato.
- **Conversas:** caixa única por canal (e-mail, SMS), quem está atendendo, botão "abrir ficha".
- **Tarefas da equipe:** ver o que está no prato de cada pessoa, ligadas aos contatos.
- **Relatórios:** receita por origem, ciclo de vida dos leads, desempenho da equipe por fechamento. Indicadores sob medida para cada cliente.
- **Integrações:** webhooks de saída, **API própria** e tela para o cliente conectar as ferramentas dele.

**E-mail marketing**
- Painel com estatísticas e "saúde" do envio.
- Público ligado ao CRM: tags e **segmentos por regras** (tem a tag X, abriu e-mail, veio da origem Y, receita acima de Z).
- Disparos (broadcast) com modelos, editor arrastar e soltar, campos de mesclagem ({{nome}}), envio agora ou agendado para um segmento.
- **Automações:** "recebeu a tag → envia e-mail", "negócio entrou na etapa → envia proposta", carrinho abandonado, condições se/senão.
- Configuração do provedor de envio (Amazon SES, SendGrid, Mailgun), checagem de DNS, dupla confirmação (opt-in).

## Opiniões do autor que pesam para a Clientiva
- **Ele NÃO faria uma plataforma única para todos os clientes**; prefere um sistema isolado por cliente para não ter um ponto único de falha. A Clientiva escolheu o caminho contrário (multiempresa com RLS). As duas opções são válidas; a da Clientiva é muito mais barata de manter para muitos clientes pequenos, desde que tenha backup, testes de isolamento entre empresas (já obrigatórios em toda fase) e um caminho de "voltar versão" (a Vercel permite voltar o site a uma publicação anterior em segundos).
- **Custo de rodar é baixo** (US$ 10 a 20/mês por cliente na estrutura dele) e ele cobra cerca de US$ 500/mês do cliente como parte de um serviço de marketing. Reforça o modelo da Clientiva: o valor está no serviço e na adaptação, não no software.
- **Para quem serve:** quem acha o HighLevel (US$ 97/mês) caro ou cheio de recursos que não usa. "Ninguém usa todos os recursos do HighLevel".
- **Objeções:** login seguro por código ou link mágico enviado por e-mail; segurança "boa o bastante" comparada a WordPress com plugins, mas admite que não é igual a uma empresa com certificação SOC 2; manutenção pequena porque o sistema não "estraga sozinho". Esse último ponto é otimista: dependências, APIs de terceiros (WhatsApp, Meta) e o próprio Supabase mudam, então manutenção existe.

## O que faz sentido aplicar (além do já planejado)

**Alta prioridade (baratos, usam o que já existe)**
1. **Números no topo do funil:** valor em aberto, previsão do mês, fechado no mês e taxa de ganho, calculados pelo funil e filtro que estão na tela. Pouco trabalho e muito valor percebido na demonstração.
2. **Probabilidade por etapa** (campo em `etapas_funil`, configurável) para calcular a previsão ponderada (valor × probabilidade). Complementa o item 1.
3. **Linha do tempo unificada na ficha do contato:** interações, tarefas, mudanças de etapa, negócios ganhos ou perdidos e leads vindos do webhook, tudo em ordem de data. Para isso, registrar automaticamente "negócio mudou de etapa" como interação.
4. **Tags + filtros salvos (segmentos simples)** em Contatos: tags já existem no contato; falta filtrar por várias tags, origem, responsável e "sem contato há X dias" e salvar o filtro com nome. Prepara o terreno para disparos futuros.
5. **Tarefas da equipe** para dono e gestor: ver as tarefas de cada vendedor (atrasadas, de hoje, concluídas). A tela "Hoje" já existe por usuário; é um filtro a mais.

**Média prioridade (próximo ciclo)**
6. **Campos personalizados** (se ainda não estiverem no plano): o autor também trata como básico.
7. **Relatório de receita e conversão por origem** no painel: qual canal (Instagram, indicação, site) traz mais venda. A tabela `origens` já existe.
8. **Webhook de saída** (avisar outro sistema quando um negócio é ganho ou um contato é criado) junto do webhook de entrada já planejado. Abre caminho para Zapier, Make e Pluga sem integrar ferramenta por ferramenta.
9. **Permissão por funil** (ex.: funil de suporte visível só para quem é de suporte), quando os vários funis existirem.

**Depois, se os clientes pedirem**
10. **E-mail em massa simples:** enviar um modelo para um segmento usando um provedor (Resend ou Amazon SES), com descadastro obrigatório e consentimento (LGPD). Para o público da Clientiva o WhatsApp vem antes do e-mail, então fica atrás do WhatsApp oficial.
11. **Automações "se acontecer X, faça Y"** além da tarefa por etapa (tag adicionada → tarefa ou mensagem). Começar com regras em formulário; o próprio autor diz que um editor visual de blocos raramente compensa.
12. **API própria documentada** para clientes maiores.
13. **Login por código ou link mágico** no e-mail como opção (o Supabase já oferece). Bom para vendedores que esquecem senha.

**O que não faz sentido**
- Separar um sistema por cliente (contraria a decisão multiempresa e multiplica a manutenção).
- Trocar Supabase e Vercel por Cloudflare: nenhum ganho que justifique a troca.
- Editor de e-mail arrastar e soltar, SMS (pouco usado no Brasil) e carrinho abandonado (isso é de loja virtual).

## Lição de posicionamento
O vídeo confirma que pequenos negócios pagam por algo **mais simples que o HighLevel e ajustado ao jeito deles**, com alguém que configura e mantém. Frase útil para a venda: "você paga pelo que usa, configurado para o seu processo, sem o excesso dos sistemas grandes".
