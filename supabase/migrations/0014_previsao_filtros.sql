-- Lote E: probabilidade por etapa (previsão do mês) e filtros salvos por usuário
alter table public.etapas_funil add column if not exists probabilidade int not null default 20 check (probabilidade between 0 and 100);
update public.etapas_funil set probabilidade = 100 where tipo = 'ganho';
update public.etapas_funil set probabilidade = 0 where tipo = 'perdido';

create table public.filtros_salvos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  tela text not null check (tela in ('contatos','funil')),
  nome text not null check (char_length(nome) between 1 and 40),
  consulta text not null check (char_length(consulta) <= 300),
  criado_em timestamptz not null default now()
);
alter table public.filtros_salvos enable row level security;
create policy filtros_proprios on public.filtros_salvos for all to authenticated
  using (usuario_id = auth.uid() and empresa_id in (select public.minhas_empresas()))
  with check (usuario_id = auth.uid() and empresa_id in (select public.minhas_empresas()));
grant select, insert, delete on public.filtros_salvos to authenticated;
