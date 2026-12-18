-- Segurança (lote 1): funções do banco só executáveis por quem precisa.
-- O Supabase dá EXECUTE ao anônimo em toda função nova; aqui o padrão passa a ser "ninguém".
revoke execute on all functions in schema public from public, anon;
alter default privileges in schema public revoke execute on functions from public, anon;

-- Únicas funções que visitantes sem login precisam chamar (formulário, chat, convite)
do $$
declare f text;
begin
  for f in
    select p.oid::regprocedure::text from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.proname in ('capturar_lead','nome_empresa_formulario','chat_iniciar','chat_enviar','chat_ler','convite_info','criar_usuario_convite')
  loop
    execute 'grant execute on function ' || f || ' to anon';
  end loop;
end $$;

-- Limite do formulário público: no máximo 60 envios por hora por empresa, e o mesmo
-- telefone/e-mail não entra duas vezes em 10 minutos
create or replace function public.capturar_lead(p_token text, p_nome text, p_telefone text, p_email text, p_mensagem text, p_campanha text default null, p_fonte text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_orig uuid; v_tel text := nullif(trim(coalesce(p_telefone, '')), ''); v_mail text := nullif(trim(coalesce(p_email, '')), '');
begin
  if p_token is null or length(coalesce(trim(p_nome), '')) = 0 or length(p_nome) > 120
     or length(coalesce(p_mensagem, '')) > 1000 or length(coalesce(p_telefone, '')) > 30 or length(coalesce(p_email, '')) > 160 then
    return false; end if;
  select id into v_emp from public.empresas where token_formulario = p_token and ativa;
  if v_emp is null then return false; end if;
  select id into v_orig from public.origens where empresa_id = v_emp and nome = 'Formulário' limit 1;
  if v_orig is null then insert into public.origens (empresa_id, nome) values (v_emp, 'Formulário') returning id into v_orig; end if;
  if (select count(*) from public.contatos where empresa_id = v_emp and origem_id = v_orig and criado_em > now() - interval '1 hour') >= 60 then
    return false; end if;
  if (v_tel is not null or v_mail is not null) and exists (
    select 1 from public.contatos where empresa_id = v_emp and origem_id = v_orig and criado_em > now() - interval '10 minutes'
      and ((v_tel is not null and telefone = v_tel) or (v_mail is not null and email = v_mail))) then
    return true; end if;
  insert into public.contatos (empresa_id, nome, telefone, email, origem_id, observacoes, status, campanha, fonte_utm)
  values (v_emp, trim(p_nome), v_tel, v_mail, v_orig, nullif(trim(p_mensagem), ''), 'lead',
          left(nullif(trim(coalesce(p_campanha, '')), ''), 120), left(nullif(trim(coalesce(p_fonte, '')), ''), 60));
  return true;
end $$;
revoke all on function public.capturar_lead(text, text, text, text, text, text, text) from public;
grant execute on function public.capturar_lead(text, text, text, text, text, text, text) to anon, authenticated;
