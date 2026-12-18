# Relatório: "Como criar o seu próprio CRM com IA e WhatsApp usando Claude Code ou Codex"

- Canal: Rafael Melgaço · 16min17 · link: https://youtu.be/FL1pcBC9x_U
- Fonte: transcrição automática do YouTube + capítulos da descrição + página do projeto no GitHub. Não vi as imagens.
- Data da análise: 18/12/2026

## Resumo
O autor apresenta o **Deskcomm CRM**, um CRM de código aberto (licença MIT, cerca de 5,8 mil estrelas no GitHub hoje, 35 contribuidores segundo o vídeo) que ele chama de "Sistema Operacional de Vendas": inbox de WhatsApp, agentes de IA que operam o sistema, follow-up automático, agenda e funis. A tese central é: **"CRM não é só Kanban"**. Qualquer pessoa faz um Kanban com IA hoje; o valor está em conectar atendimento (WhatsApp), IA com ferramentas e humanos. No fim, ele mostra dois caminhos: fazer do zero (curso pago na comunidade dele) ou clonar o Deskcomm e instalar numa VPS da HostGator (patrocinadora).

## Funcionalidades mostradas
| Recurso | O que faz |
| --- | --- |
| Inbox estilo WhatsApp Web | Fotos, vídeos, áudio, emojis; histórico de atividade do contato; botões **assumir**, **devolver para IA**, **transferir** para outro atendente, lembrete e "demanda" |
| Radar de risco | Lista leads/demandas abertas que **esfriaram** (pararam de responder) para não perder venda |
| Agenda | Inspirada no Cal.com, integra Google Calendar e Google Meet, tipos de agendamento, atribuição por atendente |
| Funis múltiplos | Vários funis por objetivo ou por atendente (comercial da Andreia, suporte etc.) |
| Organizações | Uma conta atende vários clientes com dados, WhatsApp, agentes e funis separados (multiempresa) |
| Tarefas e produtos | Tarefas com lembrete; cadastro de produtos |
| Agentes de IA com 4 ações | Ler, inserir, atualizar e apagar dados de qualquer módulo (mover lead de etapa, agendar, transferir, follow-up). Comportamento definido por instruções |
| Conexão WhatsApp | QR Code (API não oficial) ou **API oficial da Meta** (ID do número, ID da conta Business, token); disparo de templates |
| Modo teste da IA | IA só responde números autorizados; proteção contra banimento (horário comercial, limite e atraso de mensagens) |
| Follow-up em blocos | Editor visual tipo n8n para cadência de mensagens a leads que somem |
| Roteador por intenção | Classifica a mensagem e manda para o agente certo (comercial, recepção, suporte) |
| Webhooks e automações | Formulário de landing page cai no CRM e dispara mensagem no WhatsApp |
| Meta Ads | Mostra dados dos anúncios do Facebook dentro do CRM |
| Base de conhecimento (RAG) | Documentos que a IA consulta para responder |
| "Casos" para humano | Quando a IA não pode decidir (desconto, reembolso), abre um caso; o humano orienta a IA sem entrar na conversa |

## Pontos de atenção
- **Interesse comercial:** o vídeo vende a comunidade paga e a VPS patrocinada. O custo citado de manter um sistema desses (R$ 1.200 a R$ 2.000/mês em IA) é argumento para clonar, não um número verificado.
- **API não oficial do WhatsApp (QR Code)** tem risco de banimento e viola os termos do WhatsApp; para um produto vendido a empresas, só a API oficial é segura.
- **IA que apaga e altera dados sozinha** é arriscado num produto multiempresa: precisa de limites, registro do que fez e confirmação humana.
- Instalação em VPS própria (Docker) não combina com o modelo da Clientiva (Vercel + Supabase gerenciado, sem servidor para manter).
- O caso Klarna citado é real em linhas gerais (a empresa trocou atendentes por IA e depois voltou a contratar humanos), mas os números exatos não foram verificados aqui.

## O que a Clientiva já tem (comparação)
| Item do vídeo | Clientiva hoje |
| --- | --- |
| Multiempresa (organizações) | **Já tem**, com RLS por empresa_id, testado (Fase 1) |
| Funil Kanban com etapas configuráveis | **Já tem** (Fase 3), mas um funil por empresa |
| Tarefas com lembrete | **Já tem** a tela "Hoje" (Fase 4) |
| Produtos | **Já tem** (tabela produtos) |
| Papéis e equipe | **Já tem** dono / gestor / vendedor (Fase 6) |
| Botão de WhatsApp no contato | **Já tem** (abre o WhatsApp, sem inbox) |
| Inbox, IA, follow-up, webhooks, agenda, Meta Ads | **Não tem** (planejado para depois do MVP: WhatsApp, leads automáticos, automações, IA) |

## O que faz sentido aplicar (por prioridade)

**Agora, baratos e de alto valor (sem WhatsApp nem IA)**
1. **Radar de risco / leads esfriando.** Lista de contatos ou negócios abertos sem interação há X dias (X configurável por empresa). Usa só dados que a Clientiva já tem (interacoes, negocios). É a ideia mais aproveitável do vídeo e fala direto com a dor do público ("lead some").
2. **Webhook de captura de leads.** Cada empresa recebe uma URL própria para o formulário do site/landing page; o lead entra como contato com origem preenchida. Já está no roadmap P1 ("captura de leads") e é a ponte para automações futuras.
3. **Vários funis por empresa** (ex.: vendas, pós-venda, suporte). Mudança pequena no banco: tabela `funis` e `etapas_funil.funil_id`. Mantém a regra de "tudo configurável".

**Próximo ciclo (P1)**
4. **WhatsApp pela API oficial da Meta**, começando simples: receber e enviar mensagens num inbox ligado ao contato, com "assumir / transferir". Nada de QR Code.
5. **Follow-up automático simples:** regra "se o lead não respondeu em N dias, criar tarefa ou enviar template". Começar com regras em formulário, não com editor visual de blocos.
6. **Agenda com Google Calendar** para quem vende com reunião (clínicas, serviços).

**Depois (P2/P3), quando houver clientes pedindo**
7. **Agente de IA com ferramentas limitadas:** começar com ler e sugerir (resumo do contato, próxima ação, rascunho de resposta), sem apagar dados. Depois, ações com registro e aprovação.
8. **"Modo teste" e proteção de envio** (só números autorizados, horário comercial, limite por hora) quando houver IA respondendo no WhatsApp.
9. **Escalonamento para humano** (IA abre um caso quando não pode decidir) e **base de conhecimento** por empresa.
10. **Roteador por intenção** e **Meta Ads** só para clientes maiores.

**O que NÃO faz sentido**
- Clonar o Deskcomm e trocar de base: a Clientiva já está no ar, com identidade própria, e a stack dele (Docker em VPS) foge do modelo. A licença MIT permite **olhar o código como referência** (por exemplo, como ele faz o radar de risco ou a conexão com a API oficial), e até reaproveitar trechos mantendo o aviso de licença.
- API não oficial do WhatsApp.
- Competir em "tudo ao mesmo tempo". O diferencial da Clientiva continua sendo simplicidade, visual, implantação e suporte feitos pela equipe do Victor.

## Lição de posicionamento
O vídeo reforça o que a primeira pesquisa já indicava: Kanban sozinho virou commodity. A mensagem de venda da Clientiva pode ser "um CRM que mostra quem está esfriando e o que fazer hoje", e o roadmap deve caminhar para WhatsApp oficial + follow-up, que é onde o público (pequenas empresas que vendem pelo WhatsApp) sente mais dor.
