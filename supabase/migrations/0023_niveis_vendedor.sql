-- Níveis de vendedor (Júnior, Pleno, Sênior...) com meta padrão por nível; só dono/gestor
create table public.niveis_vendedor (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null check (length(trim(nome)) between 1 and 40),
  meta_padrao numeric(12,2) not null default 0 check (meta_padrao >= 0),
  ordem int not null default 0,
  unique (empresa_id, nome)
);
alter table public.niveis_vendedor enable row level security;
create policy niveis_ver on public.niveis_vendedor for select to authenticated
  using (coalesce(public.meu_papel(empresa_id), '') in ('dono','gestor'));
create policy niveis_gerir on public.niveis_vendedor for all to authenticated
  using (coalesce(public.meu_papel(empresa_id), '') in ('dono','gestor'))
  with check (coalesce(public.meu_papel(empresa_id), '') in ('dono','gestor'));
grant select, insert, update, delete on public.niveis_vendedor to authenticated;

alter table public.membros add column if not exists nivel_id uuid references public.niveis_vendedor(id) on delete set null;

-- Define o nível de um vendedor (dono/gestor da mesma empresa; nível da mesma empresa)
create or replace function public.definir_nivel(p_empresa uuid, p_usuario uuid, p_nivel uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.meu_papel(p_empresa), '') not in ('dono','gestor') then raise exception 'Sem permissão'; end if;
  if p_nivel is not null and not exists (select 1 from public.niveis_vendedor where id = p_nivel and empresa_id = p_empresa) then
    raise exception 'Nível inválido';
  end if;
  update public.membros set nivel_id = p_nivel where empresa_id = p_empresa and usuario_id = p_usuario and papel = 'vendedor';
end $$;
revoke all on function public.definir_nivel(uuid, uuid, uuid) from public, anon;
grant execute on function public.definir_nivel(uuid, uuid, uuid) to authenticated;
