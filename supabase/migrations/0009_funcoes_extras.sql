-- Motivo de perda do negócio
alter table public.negocios add column motivo_perda text;

-- Campos personalizados dos contatos (cada empresa define os seus)
create table public.campos_personalizados (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  tipo text not null default 'texto' check (tipo in ('texto','numero','data')),
  ordem int not null default 0
);
alter table public.campos_personalizados enable row level security;
create policy campos_ver on public.campos_personalizados for select to authenticated using (public.meu_papel(empresa_id) is not null);
create policy campos_gerir on public.campos_personalizados for all to authenticated
  using (public.meu_papel(empresa_id) = 'dono') with check (public.meu_papel(empresa_id) = 'dono');
grant select, insert, update, delete on public.campos_personalizados to authenticated;
alter table public.contatos add column campos jsonb not null default '{}'::jsonb;

-- Metas mensais por vendedor
create table public.metas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  mes date not null,
  valor numeric(12,2) not null check (valor >= 0),
  unique (empresa_id, usuario_id, mes)
);
alter table public.metas enable row level security;
create policy metas_ver on public.metas for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor') or usuario_id = auth.uid());
create policy metas_gerir on public.metas for all to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')) with check (public.meu_papel(empresa_id) in ('dono','gestor'));
grant select, insert, update, delete on public.metas to authenticated;
create or replace function public.checar_meta()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if not exists (select 1 from public.membros where empresa_id = new.empresa_id and usuario_id = new.usuario_id) then
    raise exception 'Usuário não pertence à empresa'; end if;
  return new;
end $$;
create trigger metas_mesma_empresa before insert or update on public.metas
  for each row execute function public.checar_meta();

-- Formulário público de captura de leads
alter table public.empresas add column token_formulario text unique default replace(gen_random_uuid()::text, '-', '');

create or replace function public.capturar_lead(p_token text, p_nome text, p_telefone text, p_email text, p_mensagem text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare v_emp uuid; v_orig uuid;
begin
  if p_token is null or length(coalesce(trim(p_nome), '')) = 0 or length(p_nome) > 120
     or length(coalesce(p_mensagem, '')) > 1000 or length(coalesce(p_telefone, '')) > 30 or length(coalesce(p_email, '')) > 160 then
    return false; end if;
  select id into v_emp from public.empresas where token_formulario = p_token and ativa;
  if v_emp is null then return false; end if;
  select id into v_orig from public.origens where empresa_id = v_emp and nome = 'Formulário' limit 1;
  if v_orig is null then insert into public.origens (empresa_id, nome) values (v_emp, 'Formulário') returning id into v_orig; end if;
  insert into public.contatos (empresa_id, nome, telefone, email, origem_id, observacoes, status)
  values (v_emp, trim(p_nome), nullif(trim(p_telefone), ''), nullif(trim(p_email), ''), v_orig, nullif(trim(p_mensagem), ''), 'lead');
  return true;
end $$;
revoke all on function public.capturar_lead(text, text, text, text, text) from public;
grant execute on function public.capturar_lead(text, text, text, text, text) to anon, authenticated;

create or replace function public.nome_empresa_formulario(p_token text)
returns text language sql stable security definer set search_path = public
as $$ select nome from public.empresas where token_formulario = p_token and ativa $$;
revoke all on function public.nome_empresa_formulario(text) from public;
grant execute on function public.nome_empresa_formulario(text) to anon, authenticated;

create or replace function public.renovar_token_formulario(p_empresa uuid)
returns text language plpgsql security definer set search_path = public
as $$ declare v text; begin
  if public.meu_papel(p_empresa) is distinct from 'dono' then raise exception 'Apenas o dono da empresa'; end if;
  update public.empresas set token_formulario = replace(gen_random_uuid()::text, '-', '') where id = p_empresa returning token_formulario into v;
  return v;
end $$;
revoke all on function public.renovar_token_formulario(uuid) from public;
grant execute on function public.renovar_token_formulario(uuid) to authenticated;
