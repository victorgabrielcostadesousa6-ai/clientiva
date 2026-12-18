-- Status do contato: lead, cliente ou descartado
alter table public.contatos add column status text not null default 'lead'
  check (status in ('lead','cliente','descartado'));

-- Quando um negócio é ganho, o contato vira cliente automaticamente
create or replace function public.contato_vira_cliente()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if new.status = 'ganho' then
    update public.contatos set status = 'cliente' where id = new.contato_id and empresa_id = new.empresa_id and status = 'lead';
  end if;
  return new;
end $$;
create trigger negocios_contato_cliente after insert or update on public.negocios
  for each row execute function public.contato_vira_cliente();

-- Financeiro: módulo opcional por empresa
alter table public.empresas add column financeiro_ativo boolean not null default false;
grant update (financeiro_ativo) on public.empresas to authenticated;

create or replace function public.financeiro_liberado(p_empresa uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.empresas where id = p_empresa and financeiro_ativo and ativa)
  and public.meu_papel(p_empresa) in ('dono','gestor') $$;

create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  tipo text not null check (tipo in ('receita','despesa')),
  descricao text not null,
  categoria text,
  valor numeric(12,2) not null check (valor > 0),
  data date not null default current_date,
  pago boolean not null default true,
  contato_id uuid references public.contatos(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index on public.lancamentos (empresa_id, data);
alter table public.lancamentos enable row level security;
create policy lanc_ver on public.lancamentos for select to authenticated using (public.financeiro_liberado(empresa_id));
create policy lanc_criar on public.lancamentos for insert to authenticated with check (public.financeiro_liberado(empresa_id));
create policy lanc_editar on public.lancamentos for update to authenticated
  using (public.financeiro_liberado(empresa_id)) with check (public.financeiro_liberado(empresa_id));
create policy lanc_apagar on public.lancamentos for delete to authenticated using (public.financeiro_liberado(empresa_id));
grant select, insert, update, delete on public.lancamentos to authenticated;

-- Contato do lançamento precisa ser da mesma empresa
create or replace function public.checar_lancamento()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if new.contato_id is not null and not exists (select 1 from public.contatos where id = new.contato_id and empresa_id = new.empresa_id) then
    raise exception 'Contato de outra empresa'; end if;
  return new;
end $$;
create trigger lancamentos_mesma_empresa before insert or update on public.lancamentos
  for each row execute function public.checar_lancamento();
