-- Código curto e único por empresa, digitado no login (Empresa + e-mail + senha)
create or replace function public.gerar_codigo_empresa() returns text language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 6)
$$;
alter table public.empresas add column if not exists codigo text unique default public.gerar_codigo_empresa();
update public.empresas set codigo = public.gerar_codigo_empresa() where codigo is null;
alter table public.empresas alter column codigo set not null;

-- O usuário logado pertence à empresa do código? (administrador da plataforma entra sem código)
create or replace function public.login_valido(p_codigo text) returns boolean language sql stable security definer set search_path = public as $$
  select public.sou_admin_clientiva() or exists (
    select 1 from public.membros m join public.empresas e on e.id = m.empresa_id
    where m.usuario_id = auth.uid() and e.ativa and upper(e.codigo) = upper(trim(coalesce(p_codigo, ''))))
$$;
revoke all on function public.login_valido(text) from public, anon;
grant execute on function public.login_valido(text) to authenticated;

-- O convite também mostra o código da empresa
create or replace function public.convite_info(p_token text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('email', c.email, 'papel', c.papel, 'empresa', e.nome, 'codigo', e.codigo)
  from public.convites c join public.empresas e on e.id = c.empresa_id
  where c.token = p_token and p_token is not null and not c.aceito and c.expira_em > now() and e.ativa
$$;
