-- Cadastro só com convite válido: token único, expira, ligado ao e-mail, uso único, validado no banco.
alter table public.convites add column if not exists token text unique default encode(extensions.gen_random_bytes(24), 'hex');
alter table public.convites add column if not exists expira_em timestamptz not null default now() + interval '7 days';
update public.convites set token = encode(extensions.gen_random_bytes(24), 'hex') where token is null;

-- Entrar na empresa só por token (antes bastava o e-mail coincidir)
create or replace function public.aceitar_convite() returns void language plpgsql security definer set search_path = public as $$ begin return; end $$;

create or replace function public.convite_info(p_token text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('email', c.email, 'papel', c.papel, 'empresa', e.nome)
  from public.convites c join public.empresas e on e.id = c.empresa_id
  where c.token = p_token and p_token is not null and not c.aceito and c.expira_em > now() and e.ativa
$$;
revoke all on function public.convite_info(text) from public;
grant execute on function public.convite_info(text) to anon, authenticated;

create or replace function public.criar_conta(p_email text, p_nome text, p_senha text, p_trocar boolean) returns uuid
language plpgsql security definer set search_path = public, extensions, auth as $$
declare v_id uuid := gen_random_uuid(); v_email text := lower(trim(p_email));
begin
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'Este e-mail já tem conta. Entre com ele.'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email, crypt(p_senha, gen_salt('bf')), now(),
    case when p_trocar then '{"provider":"email","providers":["email"],"trocar_senha":true}'::jsonb else '{"provider":"email","providers":["email"]}'::jsonb end,
    jsonb_build_object('nome', left(coalesce(nullif(trim(p_nome), ''), split_part(v_email, '@', 1)), 80)), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, jsonb_build_object('sub', v_id::text, 'email', v_email), 'email', now(), now(), now());
  return v_id;
end $$;
revoke all on function public.criar_conta(text, text, text, boolean) from public, anon, authenticated;

create or replace function public.criar_usuario_convite(p_token text, p_nome text, p_senha text) returns text
language plpgsql security definer set search_path = public as $$
declare c record; v_id uuid;
begin
  if length(coalesce(p_senha, '')) < 8 then raise exception 'A senha precisa ter pelo menos 8 caracteres.'; end if;
  select cv.* into c from public.convites cv join public.empresas e on e.id = cv.empresa_id
   where cv.token = p_token and p_token is not null and not cv.aceito and cv.expira_em > now() and e.ativa for update of cv;
  if c.id is null then raise exception 'Convite inválido, usado ou expirado. Peça um novo link.'; end if;
  v_id := public.criar_conta(c.email, p_nome, p_senha, false);
  insert into public.membros (empresa_id, usuario_id, papel, nome) values (c.empresa_id, v_id, c.papel, left(coalesce(nullif(trim(p_nome), ''), split_part(c.email, '@', 1)), 80));
  update public.convites set aceito = true where id = c.id;
  return c.email;
end $$;
revoke all on function public.criar_usuario_convite(text, text, text) from public;
grant execute on function public.criar_usuario_convite(text, text, text) to anon, authenticated;

-- Criar o acesso já com senha provisória (a pessoa é obrigada a trocar no primeiro login)
create or replace function public.criar_usuario_provisorio(p_empresa uuid, p_email text, p_nome text, p_papel text) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare meu text := public.meu_papel(p_empresa); v_adm boolean := public.sou_admin_clientiva(); v_senha text; v_id uuid;
begin
  if p_papel not in ('dono','gestor','vendedor') then raise exception 'Papel inválido'; end if;
  if not coalesce(v_adm or (meu = 'dono' and p_papel in ('gestor','vendedor')) or (meu = 'gestor' and p_papel = 'vendedor'), false) then raise exception 'Sem permissão'; end if;
  if not exists (select 1 from public.empresas where id = p_empresa and ativa) then raise exception 'Empresa inválida'; end if;
  if position('@' in coalesce(p_email, '')) = 0 or length(p_email) > 160 then raise exception 'E-mail inválido'; end if;
  v_senha := replace(replace(encode(gen_random_bytes(9), 'base64'), '+', 'x'), '/', 'y') || 'a7';
  v_id := public.criar_conta(p_email, p_nome, v_senha, true);
  insert into public.membros (empresa_id, usuario_id, papel, nome) values (p_empresa, v_id, p_papel, left(coalesce(nullif(trim(p_nome), ''), split_part(lower(trim(p_email)), '@', 1)), 80));
  return v_senha;
end $$;
revoke all on function public.criar_usuario_provisorio(uuid, text, text, text) from public, anon;
grant execute on function public.criar_usuario_provisorio(uuid, text, text, text) to authenticated;

create or replace function public.marcar_senha_trocada() returns void language sql security definer set search_path = public, auth as $$
  update auth.users set raw_app_meta_data = raw_app_meta_data - 'trocar_senha' where id = auth.uid()
$$;
revoke all on function public.marcar_senha_trocada() from public, anon;
grant execute on function public.marcar_senha_trocada() to authenticated;
