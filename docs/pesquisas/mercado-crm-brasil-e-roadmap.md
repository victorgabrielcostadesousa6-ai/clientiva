# Pesquisa de CRM para a Clientiva: mercado, WhatsApp, LGPD, segurança e roadmap

Data: 18/12/2026. Foco: pequenas empresas brasileiras que vendem pela internet.
Aviso de confiança: os preços vêm de blogs comparativos (vários são de fornecedores que se colocam em 1º lugar) e mudam com frequência. Confirme nas páginas oficiais antes de usar em proposta comercial. Itens jurídicos não substituem advogado.

## 1. Mercado brasileiro (preços de entrada, dez/2026)

| CRM | Preço de entrada | Observações |
| --- | --- | --- |
| RD Station CRM | Grátis até 4 usuários; Basic R$ 73/usuário/mês; Pro R$ 131 (mín. 4 usuários) | Forte integração com o RD Marketing. Central de conversas (WhatsApp) é produto separado |
| Agendor | Grátis até 3 usuários; Pro R$ 59; Performance R$ 83; Corporativo R$ 156 | WhatsApp: extensão grátis; sincronização desde R$ 49/mês; central desde R$ 312/mês |
| Pipedrive | US$ 14 a US$ 79/usuário/mês (anual) | Funil visual simples, cobrança em dólar, WhatsApp via marketplace |
| HubSpot | CRM grátis; planos pagos em dólar por usuário | Ecossistema enorme, preço sobe rápido |
| Kommo | US$ 20 a US$ 45/usuário/mês, contratos de 6 a 24 meses | Foco em mensageiros (WhatsApp, Instagram) |
| PipeRun | R$ 189,90/mês (1 usuário) + módulos | WhatsApp = módulo de R$ 99,90 |
| Datacrazy | desde R$ 297/mês | Atendimento multiagente no WhatsApp com API oficial e IA |
| Leads360 | R$ 99 a R$ 797/mês por plano | WhatsApp Web grátis, API oficial opcional |
| Ollow (ex-Moskit) | desde R$ 699/mês | Conversas e IA, tarifa Meta à parte |
| Ploomes, Octadesk, Salesforce | sob consulta | Processos complexos, atendimento, grandes empresas |

Leituras que importam para a Clientiva:
1. **O WhatsApp é o centro do CRM brasileiro.** Quase todo concorrente cobra extra por ele. É a maior oportunidade de diferencial.
2. **Preço por usuário engana**: módulos de WhatsApp, marketing e IA somam. Preço simples e previsível, em reais, é argumento de venda.
3. **Dólar assusta**: Pipedrive, HubSpot e Kommo oscilam com o câmbio. Cobrar em reais, sem fidelidade longa, é vantagem.
4. **IA** (qualificar lead, responder, resumir conversa) virou diferencial de venda em 2026.
5. **Planos grátis existem** (RD, Agendor, HubSpot) para equipes de 3 a 4 pessoas. Competir só em preço baixo é difícil; o ângulo da Clientiva é **adaptação por cliente + suporte + preço fixo em reais**.
6. Referência de preço por equipe de 6 usuários (plano de entrada): Agendor R$ 354, RD R$ 438, Leads360 R$ 297. Uma faixa de mercado de R$ 100 a R$ 450/mês para equipes pequenas é razoável como ponto de partida.

## 2. Funcionalidades essenciais de um CRM de pequena empresa

Já na Clientiva: contatos com status, funil Kanban configurável, tarefas e tela Hoje, painel, equipe com papéis, importação e exportação CSV, busca global, financeiro opcional, multiempresa.

Esperado pelo mercado e ainda ausente:
- **Histórico de conversas e botão de WhatsApp com mensagem pronta** (versão simples) e depois integração real.
- **Lembretes e notificações** (e-mail, depois push/WhatsApp) para tarefas e follow-up.
- **Captura automática de leads**: formulário embutível, webhook/API, Meta Lead Ads, Google Forms.
- **Motivos de perda** obrigatórios ao marcar negócio como perdido (gera relatório valioso).
- **Campos personalizados por empresa** (já previsto como pós-MVP; clientes pedem logo no começo).
- **Propostas/orçamentos** em PDF com marca da empresa.
- **Automações simples** (se mover para etapa X, criar tarefa Y; lead parado há N dias gera alerta).
- **Metas por vendedor** e relatório de conversão por origem.
- **Duplicidade** (aviso por telefone/e-mail) e **merge** de contatos.
- **Log de auditoria** (quem mudou o quê), útil também para LGPD.
- **PWA / uso no celular** com instalação na tela inicial.

## 3. WhatsApp: caminhos e custos

Três caminhos, do mais simples ao mais completo:

1. **Link `wa.me` com mensagem pronta** (custo zero, 1 dia de trabalho). O vendedor clica, abre o WhatsApp dele e a Clientiva registra uma interação "mensagem". Já cobre boa parte do que o pequeno negócio usa hoje.
2. **API oficial da Meta (WhatsApp Cloud API)**: caixa de entrada na Clientiva, vários atendentes, mensagens automáticas. Exige conta Meta Business verificada, número dedicado, modelos (templates) aprovados e webhooks. Pode ser feita direto na Cloud API (sem BSP) para controlar custo.
3. **APIs não oficiais (QR code, tipo Evolution/Baileys)**: baratas, mas violam os termos do WhatsApp, o número pode ser banido e há relatos de a Meta bloquear essas APIs em 2026. **Não recomendo como produto vendido a clientes.**

Tarifas da Meta no Brasil (cobradas em reais desde 1/7/2026, por mensagem entregue, segundo blog de fornecedor; conferir a tabela oficial):
- Marketing: cerca de R$ 0,32 por mensagem (campanhas, caro).
- Utilidade e autenticação: cerca de R$ 0,035 (com desconto por volume). Desde 1/10/2026 modelos de utilidade também são cobrados dentro da janela aberta.
- Serviço (resposta ao cliente na janela de 24 h): grátis até 1.000 conversas/mês por número, depois cerca de R$ 0,035.
- Mensagens recebidas não são cobradas.
- Exemplo: 5.000 respostas de atendimento ≈ R$ 140/mês; 2.000 mensagens de marketing ≈ R$ 643/mês. A Meta é cobrada de quem usa; a Clientiva deve repassar o custo sem margem escondida ou deixar o cliente usar a própria conta.

Recomendação: lançar o caminho 1 agora; o caminho 2 como módulo opcional pago (cada empresa conecta o próprio número e paga a Meta direto, a Clientiva cobra pelo módulo). Arquitetura: tabela de `conversas`/`mensagens` por empresa com RLS, webhook em rota segura com verificação de assinatura, fila para reprocessar falhas.

## 4. LGPD: o que a Clientiva precisa ter

Resumo da Lei 13.709/2018 aplicado ao produto (confirmar com advogado):
- **Papéis**: cada empresa cliente é a **controladora** dos dados dos seus leads; a Clientiva é **operadora** (art. 5 e 39). Isso pede contrato (Termos + **acordo de tratamento de dados**) dizendo que a Clientiva só trata os dados conforme instruções da empresa.
- **Direitos do titular (art. 18)**: acesso, correção, eliminação, portabilidade. O CRM precisa permitir **excluir/anonimizar um contato** e **exportar os dados dele** com facilidade (a exportação CSV ajuda).
- **Bases legais (art. 7)**: para CRM, em geral execução de contrato ou legítimo interesse; consentimento para marketing. Vale um campo "origem do consentimento" e data no contato.
- **Segurança (art. 46 a 49)**: medidas desde a concepção; **avisar o controlador rapidamente em incidente** (o controlador comunica a ANPD). Ter um processo escrito de resposta a incidentes.
- **Encarregado (art. 41)**: indicar contato público (e-mail de privacidade) na política.
- **Transferência internacional (art. 33)**: Supabase e Vercel podem estar fora do Brasil. Escolher a região do Supabase mais próxima (São Paulo existe) e listar **subprocessadores** (Supabase, Vercel, e-mail, WhatsApp/Meta) na Política de Privacidade.
- **Sanções (art. 52)**: multa de até 2% do faturamento, limitada a R$ 50 milhões por infração, além de bloqueio de dados.

Checklist prático para a Clientiva: política de privacidade e termos (existem, falta revisão jurídica); DPA (acordo de tratamento) para clientes; botão "excluir/anonimizar contato"; exportação por contato; log de auditoria; região do banco no Brasil; backups e teste de restauração; lista de subprocessadores; registro de incidentes.

## 5. Arquitetura multiempresa e segurança (Supabase)

Boas práticas oficiais do Supabase para RLS:
- **Indexar** as colunas usadas nas políticas (`empresa_id`, `usuario_id`). Ganhos de mais de 100x relatados em tabelas grandes.
- Usar `(select auth.uid())` nas políticas, para o Postgres calcular uma vez e guardar em cache.
- Não depender só da RLS: manter também o filtro explícito `.eq('empresa_id', ...)` nas consultas, por desempenho e defesa em camadas.
- Funções `security definer` (ex.: `empresas_do_usuario()`) em schema não exposto para consultar `membros` sem laço de políticas.
- Preferir `TO authenticated` nas políticas.
- Evitar subconsultas correlacionadas; usar `empresa_id in (select empresa_id from membros where usuario_id = (select auth.uid()))`.
- Alternativa avançada: colocar a(s) empresa(s) do usuário no JWT (custom claims) para eliminar a consulta a `membros`; só vale se o desempenho exigir.

Outros pontos: `service_role` apenas no servidor; testes automatizados de isolamento (Empresa A não vê B) a cada tabela nova; limites de taxa nas rotas públicas (formulários, webhooks); validação de entrada (zod); backups (Supabase Pro) e teste de restauração; monitoramento de erros (ex.: Sentry) e logs; domínio próprio e e-mail transacional (SPF/DKIM) antes do primeiro cliente.

## 6. Modelo de negócio (sugestão)

- Assinatura mensal em reais por empresa, com **faixas por número de usuários** (ex.: Essencial, Equipe, Negócio), e **taxa de implantação** opcional (configurar funil, importar planilha, treinar).
- Sem fidelidade longa, teste de 7 a 14 dias e desconto no anual.
- Módulos pagos: WhatsApp oficial, automações, propostas, financeiro, IA.
- Diferencial a comunicar: "seu CRM ajustado ao seu jeito de vender, com suporte em português e preço fixo em reais".
- Cobrança recorrente: Asaas, Stripe ou Mercado Pago (Pix e boleto importam no Brasil; Asaas e Stripe são as opções mais usadas por SaaS pequenos).

## 7. Roadmap priorizado para a Clientiva

Critério: impacto na venda para o primeiro cliente, risco, esforço.

**P0: antes do primeiro cliente pagante**
1. Domínio próprio, e-mail transacional (convites, recuperação de senha) e tela de recuperação de senha.
2. Limpar dados de teste, criar a empresa piloto (negócio do Victor), checklist de LGPD (DPA, excluir/anonimizar contato, exportar dados do contato).
3. Backups e teste de restauração; região São Paulo no Supabase (se ainda não); Supabase Pro.
4. Revisão jurídica dos Termos e da Privacidade.
5. Índices e `(select auth.uid())` nas políticas RLS, mais testes automatizados de isolamento.

**P1: o que faz o cliente querer pagar (1 a 2 meses)**
6. Botão WhatsApp com mensagem pronta e registro automático da interação.
7. Captura de leads: formulário embutível + webhook/API + importação de Meta Lead Ads.
8. Lembretes de tarefas por e-mail e motivos de perda.
9. Campos personalizados por empresa (texto, número, data, lista).
10. Log de auditoria e merge de duplicados.

**P2: diferenciais (3 a 5 meses)**
11. Automações simples por regra (etapa muda, lead parado).
12. Propostas em PDF com marca da empresa.
13. Planos e cobrança recorrente (Asaas/Stripe), limites por plano.
14. Metas por vendedor e relatórios por origem e motivo de perda.
15. PWA no celular.

**P3: escala (6 meses ou mais)**
16. WhatsApp oficial (Cloud API) com caixa de entrada e atendimento multiagente.
17. IA: resumo de histórico, sugestão de próxima ação, qualificação de lead.
18. Marca própria por cliente (logo e cores), integrações (Google Agenda, Zapier/Make), API pública.

## 8. Riscos e cuidados
- Concorrentes grátis (RD, Agendor, HubSpot): vender adaptação e suporte, não só software.
- WhatsApp não oficial: risco de banimento do cliente. Evitar.
- Responsabilidade por dados de terceiros: contrato e seguro de incidentes.
- Suporte consome tempo do Victor: documentar o onboarding e padronizar configurações (modelos de funil por segmento).

## Fontes consultadas
- Leads360, [CRMs mais usados no Brasil 2026](https://leads360.com.br/crm-mais-usados-brasil/) (fornecedor concorrente, preços de nov/2026)
- SocialHub, [Preço da API oficial do WhatsApp 2026](https://www.socialhub.pro/blog/api-oficial-whatsapp-preco-2026/) (fornecedor)
- Supabase, [RLS Performance and Best Practices](https://supabase.com/docs/guides/troubleshooting/rls-performance-and-best-practices-Z5Jjwv)
- Planalto, [Lei 13.709/2018 (LGPD)](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/L13709.htm)
- Resultados de busca não lidos na íntegra: comparasaas.com.br, marketek.digital, dragapp.com, zenvia.com, rushcrm.com.br, makerkit.dev (RLS)
