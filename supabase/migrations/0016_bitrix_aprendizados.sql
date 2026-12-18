-- Aprendizados do curso Bitrix24: cor por etapa, empresas clientes, checklist/timer em tarefas, orçamentos
alter table public.etapas_funil add column if not exists cor text check (cor is null or cor ~ '^#[0-9a-fA-F]{6}$');

create table public.organizacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 120),
  telefone text check (telefone is null or char_length(telefone) <= 30),
  site text check (site is null or char_length(site) <= 160),
  criado_em timestamptz not null default now()
);
create index organizacoes_emp_idx on public.organizacoes (empresa_id, nome);
alter table public.organizacoes enable row level security;
create policy org_ver on public.organizacoes for select to authenticated using (empresa_id in (select public.minhas_empresas()));
create policy org_criar on public.organizacoes for insert to authenticated with check (empresa_id in (select public.minhas_empresas()));
create policy org_editar on public.organizacoes for update to authenticated using (empresa_id in (select public.minhas_empresas())) with check (empresa_id in (select public.minhas_empresas()));
create policy org_apagar on public.organizacoes for delete to authenticated using (public.meu_papel(empresa_id) in ('dono','gestor'));
grant select, insert, update, delete on public.organizacoes to authenticated;

alter table public.contatos add column if not exists organizacao_id uuid references public.organizacoes(id) on delete set null;
create or replace function public.checar_organizacao() returns trigger language plpgsql as $$
begin
  if new.organizacao_id is not null and not exists (select 1 from public.organizacoes where id = new.organizacao_id and empresa_id = new.empresa_id) then
    raise exception 'Empresa cliente não pertence à empresa'; end if;
  return new;
end $$;
drop trigger if exists contatos_checar_org on public.contatos;
create trigger contatos_checar_org before insert or update of organizacao_id on public.contatos for each row execute function public.checar_organizacao();

alter table public.tarefas add column if not exists checklist jsonb not null default '[]'::jsonb check (jsonb_typeof(checklist) = 'array' and jsonb_array_length(checklist) <= 30);
alter table public.tarefas add column if not exists tempo_segundos int not null default 0 check (tempo_segundos >= 0);
alter table public.tarefas add column if not exists timer_inicio timestamptz;
alter table public.tarefas add column if not exists concluida_em timestamptz;
create or replace function public.tarefa_concluida() returns trigger language plpgsql as $$
begin
  if new.concluida and not old.concluida then
    new.concluida_em := now();
    if new.timer_inicio is not null then
      new.tempo_segundos := new.tempo_segundos + greatest(0, extract(epoch from now() - new.timer_inicio)::int);
      new.timer_inicio := null;
    end if;
  elsif not new.concluida and old.concluida then
    new.concluida_em := null;
  end if;
  return new;
end $$;
drop trigger if exists tarefas_concluida on public.tarefas;
create trigger tarefas_concluida before update on public.tarefas for each row execute function public.tarefa_concluida();

create table public.orcamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  negocio_id uuid not null references public.negocios(id) on delete cascade,
  numero int not null,
  validade date,
  desconto numeric(12,2) not null default 0 check (desconto >= 0),
  observacoes text check (observacoes is null or char_length(observacoes) <= 1000),
  criado_em timestamptz not null default now(),
  unique (empresa_id, numero)
);
create table public.orcamento_itens (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  orcamento_id uuid not null references public.orcamentos(id) on delete cascade,
  descricao text not null check (char_length(descricao) between 1 and 200),
  quantidade numeric(10,2) not null default 1 check (quantidade > 0),
  valor_unit numeric(12,2) not null default 0 check (valor_unit >= 0)
);
alter table public.orcamentos enable row level security;
alter table public.orcamento_itens enable row level security;
-- vale o RLS dos negócios: vendedor só vê orçamento de negócio dele
create policy orc_todos on public.orcamentos for all to authenticated
  using (exists (select 1 from public.negocios n where n.id = negocio_id and n.empresa_id = orcamentos.empresa_id))
  with check (exists (select 1 from public.negocios n where n.id = negocio_id and n.empresa_id = orcamentos.empresa_id));
create policy orci_todos on public.orcamento_itens for all to authenticated
  using (exists (select 1 from public.orcamentos o where o.id = orcamento_id and o.empresa_id = orcamento_itens.empresa_id))
  with check (exists (select 1 from public.orcamentos o where o.id = orcamento_id and o.empresa_id = orcamento_itens.empresa_id));
grant select, insert, update, delete on public.orcamentos, public.orcamento_itens to authenticated;
