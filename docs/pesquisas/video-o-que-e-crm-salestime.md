# Relatório: "O que é CRM? Como funciona, para que serve e qual o melhor?"

- Canal: Salestime - Vendas Consultivas (Felipe Traina, COO) · 8min16 · https://youtu.be/D8Ds5b4IKQg
- Fonte: transcrição automática do YouTube + descrição. Não vi as imagens.
- Data da análise: 18/12/2026
- Complementa: `video-crm-claude-code-supabase.md` e `video-crm-ia-whatsapp-deskcomm.md`

## Resumo
Vídeo educativo, da ótica de **quem compra e implanta** CRM (consultoria de vendas B2B, parceira do Pipedrive). Não ensina a construir: explica por que a empresa precisa de CRM e **quais critérios usar para escolher um**. Os outros dois vídeos mostram o lado de quem constrói; este mostra o que o cliente da Clientiva vai avaliar.

## Ideias principais
1. **A dor (o "antes"):** comercial "vendendo no escuro"; cada vendedor trabalha do seu jeito; leads perdidos no WhatsApp; o gestor depende de planilha, grupo de WhatsApp e da palavra do vendedor; sem previsibilidade.
2. **Exemplo prático:** sem CRM, o lead chega, o vendedor anota no caderno, esquece o follow-up e o lead esfria. Com CRM, o lead entra no funil com **responsável, etapa e data do último contato**; o vendedor é **lembrado do follow-up** e vê as **anotações da última conversa**; o gestor vê em tempo real quem está quente, frio, no início ou no fim do funil.
3. **Automação:** e-mail automático de follow-up e notificação ao vendedor.
4. **Frase-chave:** "o melhor CRM não é o mais caro, é o que você de fato usa".

## Critérios para escolher um CRM (segundo o vídeo)
| Critério | O que significa |
| --- | --- |
| Espelho do processo comercial | O CRM se adapta ao processo, não o contrário |
| Múltiplos funis | Cadastrar vários funis/processos |
| Etapas e atividades personalizáveis | Personalizar etapas e as atividades de cada etapa |
| Campos personalizados | Criar campos novos para informações específicas do negócio |
| Relatórios e painel configuráveis | Indicadores sobre esses campos, sem planilha externa |
| Integrações | E-mail, ligações, ERP, agenda; Zapier e Pluga como ponte |
| Preenchimento automático | Integrações e automações que preenchem dados, criam atividades, movem etapas e geram follow-ups, porque "todo vendedor odeia preencher CRM" |

## Pontos de atenção
- Conteúdo de venda: o canal é afiliado do Pipedrive e vende o serviço de implantação.
- Foco B2B consultivo (reuniões, propostas, e-mail). O público da Clientiva vende mais pelo WhatsApp, então e-mail pesa menos e WhatsApp pesa mais.

## Como a Clientiva se sai nesses critérios hoje
| Critério | Clientiva | Situação |
| --- | --- | --- |
| Responsável, etapa e último contato no lead | contatos.responsavel_id, negocios.etapa_id, interacoes | Atende |
| Lembrete de follow-up | Tarefas + tela "Hoje" | Atende (manual) |
| Anotações da última conversa | Interações no detalhe do contato | Atende |
| Visão do gestor em tempo real | Painel com filtro por vendedor | Atende parcialmente (não mostra "quente/frio") |
| Etapas personalizáveis | etapas_funil por empresa | Atende |
| Múltiplos funis | Um funil por empresa | **Não atende** |
| Atividades sugeridas por etapa | Não existe | **Não atende** |
| Campos personalizados | Planejado para depois do MVP | **Não atende** |
| Painel configurável | Painel fixo | **Não atende** |
| Integrações (Zapier/Pluga/webhook) | Só importação CSV | **Não atende** |
| Automações (criar tarefa, mover etapa) | Não existe | **Não atende** |

## O que faz sentido aplicar (por prioridade)
1. **Vários funis por empresa** (também apareceu no vídeo do Deskcomm). Tabela `funis` e `etapas_funil.funil_id`. É critério de escolha de CRM citado por quem vende CRM, então pesa na venda.
2. **Campos personalizados** (antecipar do pós-MVP). Tabela `campos_personalizados` (empresa_id, entidade contato/negócio, nome, tipo texto/número/data/lista) e valores em uma coluna JSON. É o principal remédio contra "CRM engessado" e mantém a regra de nada chumbado por empresa.
3. **Indicador de lead quente/frio e "último contato"** visível na lista e no Kanban (ex.: há 2 dias / há 12 dias em vermelho). Une com o "radar de leads esfriando" do vídeo anterior.
4. **Atividade padrão por etapa:** ao mover um negócio para "Proposta enviada", criar automaticamente a tarefa "Cobrar retorno em 3 dias". Configurável por empresa. É a automação mais simples e útil e responde ao "vendedor odeia preencher".
5. **Webhook de entrada e saída** (o de entrada já estava sugerido): permite ligar a Clientiva ao Zapier, Pluga e Make sem fazer cada integração. Uma integração genérica no lugar de dez específicas.
6. **Painel com filtros salvos ou alguns gráficos escolhíveis**, depois dos campos personalizados. Começar simples: filtrar o painel por funil e por campo personalizado de lista.

**Não prioritário para o público da Clientiva:** integração com e-mail, telefonia e ERP.

## Material para a venda e a demonstração
Este vídeo dá um roteiro pronto para a reunião com clientes (ver `reuniao-demonstracao.md`):
- Abrir com as perguntas de dor: "quantas propostas estão em aberto hoje?", "qual vendedor mais vende?", "vocês dependem de planilha e grupo de WhatsApp?".
- Mostrar o "antes e depois" do lead que esfria.
- Usar a frase "o melhor CRM é o que sua equipe usa", e reforçar que a Clientiva é simples, configurada pela equipe do Victor e com treinamento incluído. O modelo da Salestime (diagnóstico, desenho do processo, configuração, treinamento e importação de dados) é exatamente o serviço de implantação que a Clientiva pode cobrar à parte.

## Visão consolidada dos 3 vídeos
| Ideia | Vídeo 1 (demo Claude Code) | Vídeo 2 (Deskcomm) | Vídeo 3 (Salestime) | Prioridade Clientiva |
| --- | --- | --- | --- | --- |
| Lead esfriando / último contato | | Radar de risco | Lead frio vs. quente | **Alta** |
| Vários funis | | Sim | Critério de escolha | **Alta** |
| Campos personalizados | | | Critério de escolha | **Alta** |
| Captura automática de leads (webhook) | | Sim | Integrações | **Alta** |
| Tarefa automática por etapa / follow-up | | Follow-up em blocos | Automação | **Média-alta** |
| Exportação CSV/Excel | Sim | | | Média |
| WhatsApp API oficial + inbox | | Sim | | Média (próximo ciclo) |
| Painel configurável | | | Sim | Média |
| Financeiro simples | Sim | | | Baixa |
| IA com ferramentas, RAG, roteador | | Sim | | Baixa (futuro) |

**Sugestão de próximo pacote de desenvolvimento:** vários funis + campos personalizados + "último contato" e radar de leads esfriando + webhook de entrada + tarefa automática por etapa. Juntos respondem às três mensagens que se repetem nos vídeos: não perder lead, adaptar o CRM ao processo e não depender do vendedor preencher tudo.
