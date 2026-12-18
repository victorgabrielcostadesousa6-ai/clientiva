-- Clientiva · Fase 1 · Base multiempresa
-- Rodar no SQL Editor do Supabase. Tudo isolado por empresa via RLS.

create extension if not exists pgcrypto;

-- Empresas (clientes da Clientiva)
create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  logo text,
  plano text not null default 'gratuito',
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

-- Quem pertence a qual empresa, e com qual papel
create table public.membros (
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  papel text not null check (papel in ('dono', 'gestor', 'vendedor')),
  criado_em timestamptz not null default now(),
  primary key (empresa_id, usuario_id)
);
create index membros_usuario_idx on public.membros (usuario_id);

-- Equipe da Clientiva (administradores do sistema)
create table public.administradores (
  usuario_id uuid primary key references auth.users(id) on delete cascade
);

-- Funções auxiliares (security definer evita recursão nas políticas)
create or replace function public.minhas_empresas()
returns setof uuid
language sql stable security definer set search_path = public
as $$
  select m.empresa_id from public.membros m
  join public.empresas e on e.id = m.empresa_id
  where m.usuario_id = auth.uid() and e.ativa
$$;

create or replace function public.sou_admin_clientiva()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.administradores where usuario_id = auth.uid())
$$;

-- RLS: ligado em todas as tabelas
alter table public.empresas enable row level security;
alter table public.membros enable row level security;
alter table public.administradores enable row level security;

create policy empresas_ver on public.empresas for select to authenticated
  using (id in (select public.minhas_empresas()) or public.sou_admin_clientiva());

create policy membros_ver on public.membros for select to authenticated
  using (empresa_id in (select public.minhas_empresas()) or public.sou_admin_clientiva());

create policy admins_ver_proprio on public.administradores for select to authenticated
  using (usuario_id = auth.uid());

-- Permissões da API (somente leitura por enquanto; escrita virá com políticas próprias)
grant usage on schema public to authenticated;
grant select on public.empresas, public.membros, public.administradores to authenticated;
grant execute on function public.minhas_empresas(), public.sou_admin_clientiva() to authenticated;
