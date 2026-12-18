-- Mensagens prontas, cadastro PF/PJ e estrutura do agente de WhatsApp
alter table public.contatos add column if not exists tipo_pessoa text not null default 'pf' check (tipo_pessoa in ('pf','pj'));
alter table public.contatos add column if not exists documento text check (documento is null or char_length(documento) <= 20);
alter table public.contatos add column if not exists razao_social text check (razao_social is null or char_length(razao_social) <= 120);

create table public.modelos_mensagem (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo text not null check (tipo in ('abordagem','data','aniversario')),
  titulo text not null check (char_length(titulo) between 1 and 60),
  texto text not null check (char_length(texto) between 1 and 1000),
  mes int check (mes between 1 and 12),
  dia int check (dia between 1 and 31),
  criado_em timestamptz not null default now()
);
create index modelos_emp_idx on public.modelos_mensagem (empresa_id, tipo);
alter table public.modelos_mensagem enable row level security;
create policy mod_ver on public.modelos_mensagem for select to authenticated using (empresa_id in (select public.minhas_empresas()));
create policy mod_criar on public.modelos_mensagem for insert to authenticated with check (public.meu_papel(empresa_id) in ('dono','gestor'));
create policy mod_editar on public.modelos_mensagem for update to authenticated using (public.meu_papel(empresa_id) in ('dono','gestor')) with check (public.meu_papel(empresa_id) in ('dono','gestor'));
create policy mod_apagar on public.modelos_mensagem for delete to authenticated using (public.meu_papel(empresa_id) in ('dono','gestor'));
grant select, insert, update, delete on public.modelos_mensagem to authenticated;

create or replace function public.semear_modelos(p_empresa uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.modelos_mensagem where empresa_id = p_empresa) then return; end if;
  insert into public.modelos_mensagem (empresa_id, tipo, titulo, texto, mes, dia) values
   (p_empresa,'abordagem','Primeiro contato','Olá, {nome}! Aqui é {vendedor}, da {empresa}. Vi que você demonstrou interesse e queria entender como podemos ajudar. Pode falar agora?',null,null),
   (p_empresa,'abordagem','Retomar conversa','Oi, {nome}, tudo bem? É {vendedor}, da {empresa}. Passando para saber se ficou alguma dúvida sobre a nossa conversa. Posso ajudar?',null,null),
   (p_empresa,'abordagem','Envio de proposta','{nome}, enviei a proposta da {empresa}. Se quiser, ajusto qualquer ponto. Qual o melhor horário para conversarmos? — {vendedor}',null,null),
   (p_empresa,'aniversario','Parabéns simples','Feliz aniversário, {nome}! A equipe da {empresa} deseja um dia especial e um ano cheio de conquistas. Um abraço, {vendedor}.',null,null),
   (p_empresa,'aniversario','Parabéns com convite','Parabéns, {nome}! Hoje o dia é seu. Como presente, a {empresa} preparou uma condição especial para você. Quer saber mais? — {vendedor}',null,null),
   (p_empresa,'data','Ano Novo','Feliz Ano Novo, {nome}! Que seja um ano de muitos resultados. Conte com a {empresa}. — {vendedor}',1,1),
   (p_empresa,'data','Dia da Mulher','Feliz Dia da Mulher, {nome}! A {empresa} agradece a parceria. — {vendedor}',3,8),
   (p_empresa,'data','Dia das Mães','Feliz Dia das Mães, {nome}! Um abraço carinhoso da equipe {empresa}. — {vendedor}',5,10),
   (p_empresa,'data','Dia dos Namorados','Feliz Dia dos Namorados, {nome}! A {empresa} preparou novidades para você. — {vendedor}',6,12),
   (p_empresa,'data','Dia dos Pais','Feliz Dia dos Pais, {nome}! Um abraço da equipe {empresa}. — {vendedor}',8,9),
   (p_empresa,'data','Dia do Cliente','{nome}, hoje é o Dia do Cliente e a {empresa} agradece pela confiança. — {vendedor}',9,15),
   (p_empresa,'data','Black Friday','{nome}, a Black Friday chegou na {empresa}! Condições especiais só por poucos dias. Quer ver? — {vendedor}',11,27),
   (p_empresa,'data','Natal','Feliz Natal, {nome}! A {empresa} deseja paz, saúde e muita alegria. — {vendedor}',12,25);
end $$;
revoke all on function public.semear_modelos(uuid) from public, anon, authenticated;
select public.semear_modelos(id) from public.empresas;
create or replace function public.semear_modelos_nova() returns trigger language plpgsql security definer set search_path = public as $$
begin perform public.semear_modelos(new.id); return new; end $$;
drop trigger if exists empresas_semear_modelos on public.empresas;
create trigger empresas_semear_modelos after insert on public.empresas for each row execute function public.semear_modelos_nova();

-- Agente de WhatsApp: só a estrutura (nada é enviado até existir a conta Meta e a IA)
create table public.agente_whatsapp (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  ativo boolean not null default false,
  saudacao_id uuid references public.modelos_mensagem(id) on delete set null,
  fora_horario text check (fora_horario is null or char_length(fora_horario) <= 500),
  hora_inicio int not null default 8 check (hora_inicio between 0 and 23),
  hora_fim int not null default 18 check (hora_fim between 1 and 24)
);
create table public.agente_regras (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  gatilho text not null check (char_length(gatilho) between 1 and 60),
  modelo_id uuid not null references public.modelos_mensagem(id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table public.agente_whatsapp enable row level security;
alter table public.agente_regras enable row level security;
create policy ag_dono on public.agente_whatsapp for all to authenticated using (public.meu_papel(empresa_id) = 'dono') with check (public.meu_papel(empresa_id) = 'dono');
create policy agr_ver on public.agente_regras for select to authenticated using (empresa_id in (select public.minhas_empresas()));
create policy agr_dono on public.agente_regras for all to authenticated using (public.meu_papel(empresa_id) = 'dono') with check (public.meu_papel(empresa_id) = 'dono');
grant select, insert, update, delete on public.agente_whatsapp, public.agente_regras to authenticated;
create or replace function public.checar_agente() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'agente_regras' and not exists (select 1 from public.modelos_mensagem where id = new.modelo_id and empresa_id = new.empresa_id) then raise exception 'Modelo não pertence à empresa'; end if;
  if tg_table_name = 'agente_whatsapp' and new.saudacao_id is not null and not exists (select 1 from public.modelos_mensagem where id = new.saudacao_id and empresa_id = new.empresa_id) then raise exception 'Modelo não pertence à empresa'; end if;
  return new;
end $$;
create trigger agente_regras_checar before insert or update on public.agente_regras for each row execute function public.checar_agente();
create trigger agente_cfg_checar before insert or update on public.agente_whatsapp for each row execute function public.checar_agente();

-- Correção aplicada em seguida: gatilhos separados (um por tabela)
drop trigger if exists agente_regras_checar on public.agente_regras;
drop trigger if exists agente_cfg_checar on public.agente_whatsapp;
create or replace function public.checar_regra() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from public.modelos_mensagem where id = new.modelo_id and empresa_id = new.empresa_id) then raise exception 'Modelo não pertence à empresa'; end if;
  return new;
end $$;
create or replace function public.checar_agente_cfg() returns trigger language plpgsql as $$
begin
  if new.saudacao_id is not null and not exists (select 1 from public.modelos_mensagem where id = new.saudacao_id and empresa_id = new.empresa_id) then raise exception 'Modelo não pertence à empresa'; end if;
  return new;
end $$;
drop function if exists public.checar_agente();
create trigger agente_regras_checar before insert or update on public.agente_regras for each row execute function public.checar_regra();
create trigger agente_cfg_checar before insert or update on public.agente_whatsapp for each row execute function public.checar_agente_cfg();
