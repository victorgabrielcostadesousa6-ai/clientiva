-- Clientiva · Fase 2 · Contatos e origens (isolados por empresa via RLS)

-- Papel do usuário logado numa empresa (null se não for membro)
create or replace function public.meu_papel(p_empresa uuid)
returns text language sql stable security definer set search_path = public
as $$ select papel from public.membros where empresa_id = p_empresa and usuario_id = auth.uid() $$;

create table public.origens (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  unique (empresa_id, nome)
);

create table public.contatos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  telefone text,
  email text,
  origem_id uuid references public.origens(id) on delete set null,
  tags text[] not null default '{}',
  observacoes text,
  responsavel_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index contatos_empresa_idx on public.contatos (empresa_id, criado_em desc);

alter table public.origens enable row level security;
alter table public.contatos enable row level security;

-- Origens: todo membro da empresa vê; dono/gestor edita
create policy origens_ver on public.origens for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
create policy origens_gerir on public.origens for all to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'))
  with check (public.meu_papel(empresa_id) in ('dono','gestor'));

-- Contatos: dono/gestor veem todos da empresa; vendedor só os seus
create policy contatos_ver on public.contatos for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')
         or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()));
create policy contatos_criar on public.contatos for insert to authenticated
  with check (public.meu_papel(empresa_id) is not null
              and (public.meu_papel(empresa_id) in ('dono','gestor') or responsavel_id = auth.uid()));
create policy contatos_editar on public.contatos for update to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')
         or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()))
  with check (public.meu_papel(empresa_id) is not null);
create policy contatos_apagar on public.contatos for delete to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'));

grant select on public.origens to authenticated;
grant insert, update, delete on public.origens to authenticated;
grant select, insert, update, delete on public.contatos to authenticated;
grant execute on function public.meu_papel(uuid) to authenticated;

-- Origens padrão para toda empresa nova (editáveis depois)
create or replace function public.criar_origens_padrao()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.origens (empresa_id, nome)
  select new.id, n from unnest(array['WhatsApp','Instagram','Indicação','Site','Anúncio','Outro']) n;
  return new;
end $$;
create trigger empresas_origens_padrao after insert on public.empresas
  for each row execute function public.criar_origens_padrao();

-- Empresas que já existem (A e B de teste)
insert into public.origens (empresa_id, nome)
select e.id, n from public.empresas e, unnest(array['WhatsApp','Instagram','Indicação','Site','Anúncio','Outro']) n
on conflict do nothing;
