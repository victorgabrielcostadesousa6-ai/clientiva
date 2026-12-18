# Relatório: vídeo "Claude Code + Supabase: Criei um CRM Profissional que Vale R$5.000"

- Canal: programadorhumilde | Automação com IA (~10 mil inscritos) · publicado em 19/08/2026 · 11min44 · 1,1 mil views
- Link: https://youtu.be/KoRTi6nCLLA
- Fonte desta análise: transcrição automática do YouTube (em pt, com erros de reconhecimento) + descrição. Não vi as imagens do vídeo.

## Resumo em uma frase
Demonstração rápida de como criar um CRM com Claude Code no VS Code, usando o plugin Superpowers (comando brainstorming) para planejar e o plugin frontend-design para a interface, e depois ligar o resultado ao Supabase para guardar os dados e ter login. O objetivo comercial do vídeo é ensinar a VENDER esse tipo de sistema (R$5 mil a R$15 mil) e divulgar a comunidade paga do autor (PH Community).

## Passo a passo mostrado
1. **Ferramentas (só três):** VS Code, extensão do Claude Code (exige assinatura Anthropic) e Supabase.
2. **Plugins:** instala o Superpowers (traz o comando brainstorming) e o frontend-design (opcional, evita interface genérica).
3. **Planejamento antes do código (2:05–5:20):** usa o brainstorming com o modelo mais avançado disponível. O Claude faz perguntas (que tipo de venda a empresa faz, onde hospedar etc.), apresenta fluxo e plano de ação, e só depois executa. Dica do autor: perguntar "o que você precisa saber antes de avançar?" antes de mandar construir.
4. **Interface (5:24–6:15):** o frontend-design define paleta de cores e confirma o layout perguntando ao usuário.
5. **Primeira versão (cerca de 1 minuto de geração):** CRM funcional, mas ainda SEM banco; os dados somem ao atualizar a página.
6. **Supabase (7:54–10:50):** pede ao Claude o guia de conexão; cria projeto no Supabase (nome, senha forte), copia a URL do projeto e a chave de API (o autor alerta que é segredo e não deve ser exposto) e manda o Claude "fazer a conexão". Resultado: tela de cadastro/login, usuário criado como administrador, dados persistidos.

## O que o CRM do vídeo tem
- Contatos separados em leads, clientes e descartados, com detalhe de cada pessoa
- Negócios com filtros (ganho, pedidos) e vínculo a um contato
- Atividades dentro de cada negócio, busca em tempo real
- Tela de financeiro (entrou/saiu) e exportação dos dados
- Login e cadastro de usuário (perfil administrador) via Supabase
- Criar/excluir empresas ("negócios") e funcionários

## Pontos de atenção / avaliação crítica
- É uma demo simples: não mostra multiempresa de verdade, permissões por perfil, RLS (regras de segurança por empresa), testes, backup, LGPD, nem integrações (WhatsApp, e-mail). Mostra "no ar com link público" na descrição, mas isso não aparece no vídeo.
- Segurança: o autor mostrou a chave do Supabase na tela e colou chaves no chat do Claude. Boa prática é usar .env.local e nunca expor a chave de serviço (service_role).
- "Vale R$5.000" é argumento de venda; um CRM de produção exige bem mais que o mostrado.
- O vídeo tem forte viés de venda de comunidade/mentoria.

## O que a Clientiva já faz melhor ou igual
- Já tem planejamento em fases, spec e stack mais robusta (Next.js, Supabase com RLS por empresa_id, Vercel).
- Já é multiempresa e configurável, que é justamente o que o vídeo não mostra.

## Sugestões para a Clientiva (aproveitar do vídeo)
1. **Fluxo de planejamento antes de codar:** manter o hábito de brainstorming com perguntas antes de cada fase (o plugin Superpowers e o frontend-design já estão entre as skills disponíveis aqui; vale usar nas fases de interface).
2. **Separar contatos em leads / clientes / descartados** (visões prontas), além do funil por etapas configuráveis.
3. **Exportação (CSV/Excel) desde cedo:** é um destaque na demo e é algo que o dono de pequena empresa valoriza.
4. **Tela financeira simples** (entradas, saídas, vendas ganhas) como módulo opcional ativável por empresa.
5. **Negócio vinculado a contato + atividades no negócio** (linha do tempo) como núcleo.
6. **Busca global em tempo real** no topo.
7. **Atividade de onboarding:** primeiro acesso cria administrador e empresa, tela de cadastro simples.
8. **Posicionamento comercial:** o público do vídeo (pequenas empresas que usam planilha/caderno) é o mesmo da Clientiva. Argumento forte de venda: "dor já existe, não precisa convencer". Preço de referência citado: R$5 mil a R$15 mil para CRM sob medida; para um produto/assinatura multiempresa, vale definir plano mensal e taxa de implantação.
9. **Segurança como diferencial:** RLS por empresa, perfis (admin/vendedor), segredos só em .env.local. Isso é o que separa a Clientiva das demos de "vibe coding".
10. **Concorrência indireta:** o vídeo mostra que muita gente está ensinando a fazer CRM com IA; o diferencial da Clientiva precisa ser manutenção, suporte e adaptação por cliente, não só o sistema.
