-- Clientiva · Fase 3 · Etapas do funil, produtos e negócios

create table public.etapas_funil (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  ordem int not null,
  tipo text not null default 'aberta' check (tipo in ('aberta','ganho','perdido'))
);
create index etapas_empresa_idx on public.etapas_funil (empresa_id, ordem);

create table public.produtos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  valor_padrao numeric(12,2) not null default 0
);

create table public.negocios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  contato_id uuid not null references public.contatos(id) on delete cascade,
  produto_id uuid references public.produtos(id) on delete set null,
  titulo text not null,
  valor numeric(12,2) not null default 0,
  etapa_id uuid not null references public.etapas_funil(id),
  status text not null default 'aberto' check (status in ('aberto','ganho','perdido')),
  data_prevista date,
  responsavel_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index negocios_empresa_idx on public.negocios (empresa_id, etapa_id);

-- O status do negócio sempre acompanha o tipo da etapa
create or replace function public.negocio_status_da_etapa()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  select case tipo when 'ganho' then 'ganho' when 'perdido' then 'perdido' else 'aberto' end
    into new.status from public.etapas_funil where id = new.etapa_id and empresa_id = new.empresa_id;
  if new.status is null then raise exception 'Etapa inválida para esta empresa'; end if;
  return new;
end $$;
create trigger negocios_status before insert or update of etapa_id on public.negocios
  for each row execute function public.negocio_status_da_etapa();

alter table public.etapas_funil enable row level security;
alter table public.produtos enable row level security;
alter table public.negocios enable row level security;

create policy etapas_ver on public.etapas_funil for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
create policy etapas_gerir on public.etapas_funil for all to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'))
  with check (public.meu_papel(empresa_id) in ('dono','gestor'));

create policy produtos_ver on public.produtos for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
create policy produtos_gerir on public.produtos for all to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'))
  with check (public.meu_papel(empresa_id) in ('dono','gestor'));

-- Negócios: dono/gestor veem todos; vendedor só os seus
create policy negocios_ver on public.negocios for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')
         or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()));
create policy negocios_criar on public.negocios for insert to authenticated
  with check (public.meu_papel(empresa_id) is not null
              and (public.meu_papel(empresa_id) in ('dono','gestor') or responsavel_id = auth.uid()));
create policy negocios_editar on public.negocios for update to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')
         or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()))
  with check (public.meu_papel(empresa_id) is not null);
create policy negocios_apagar on public.negocios for delete to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'));

grant select, insert, update, delete on public.etapas_funil, public.produtos, public.negocios to authenticated;

-- Etapas padrão para empresa nova (editáveis depois)
create or replace function public.criar_etapas_padrao()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.etapas_funil (empresa_id, nome, ordem, tipo) values
    (new.id,'Novo lead',1,'aberta'),(new.id,'Em contato',2,'aberta'),
    (new.id,'Proposta enviada',3,'aberta'),(new.id,'Negociação',4,'aberta'),
    (new.id,'Fechado (ganho)',5,'ganho'),(new.id,'Perdido',6,'perdido');
  return new;
end $$;
create trigger empresas_etapas_padrao after insert on public.empresas
  for each row execute function public.criar_etapas_padrao();

-- Empresas que já existem (A e B de teste)
insert into public.etapas_funil (empresa_id, nome, ordem, tipo)
select e.id, v.nome, v.ordem, v.tipo from public.empresas e,
  (values ('Novo lead',1,'aberta'),('Em contato',2,'aberta'),('Proposta enviada',3,'aberta'),
          ('Negociação',4,'aberta'),('Fechado (ganho)',5,'ganho'),('Perdido',6,'perdido')) v(nome, ordem, tipo)
where not exists (select 1 from public.etapas_funil x where x.empresa_id = e.id);
