-- Clientiva · 0027 · Correções do teste intensivo (18/12/2026)

-- 1) Quem não é membro (papel nulo) não cria funil na empresa alheia
do $mig$
declare d text;
begin
  d := pg_get_functiondef('public.criar_funil_modelo(uuid,text,text)'::regprocedure);
  d := replace(d, 'if public.meu_papel(p_empresa) not in', 'if coalesce(public.meu_papel(p_empresa), '''') not in');
  execute d;
end $mig$;

-- 2) Token do WhatsApp só sai com o segredo do servidor (nunca vai ao navegador)
drop function if exists public.whatsapp_envio(uuid);
create or replace function public.whatsapp_envio(p_empresa uuid, p_segredo text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select case when public.meu_papel(p_empresa) is null then null
    else (select jsonb_build_object('modo', modo, 'phone_number_id', phone_number_id, 'ativo', ativo,
            'token', case when p_segredo is not null and p_segredo = (select valor from public.config_interna where chave = 'whatsapp_rpc_segredo') then access_token else null end)
          from public.whatsapp_canais where empresa_id = p_empresa) end;
$$;
revoke all on function public.whatsapp_envio(uuid, text) from public, anon;
grant execute on function public.whatsapp_envio(uuid, text) to authenticated;

-- 3) Duas etapas valem também na API: quem tem 2º fator e entrou só com senha (aal1) não enxerga dados
create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
revoke all on function public.mfa_ok() from public, anon;
grant execute on function public.mfa_ok() to authenticated;

create or replace function public.minhas_empresas() returns setof uuid
language sql stable security definer set search_path = public as $$
  select m.empresa_id from public.membros m join public.empresas e on e.id = m.empresa_id
  where m.usuario_id = auth.uid() and e.ativa and public.mfa_ok()
$$;
create or replace function public.sou_admin_clientiva() returns boolean
language sql stable security definer set search_path = public as $$
  select public.mfa_ok() and exists (select 1 from public.administradores where usuario_id = auth.uid())
$$;
create or replace function public.meu_papel(p_empresa uuid) returns text
language sql stable security definer set search_path = public as $$
  select m.papel from public.membros m join public.empresas e on e.id = m.empresa_id
  where m.empresa_id = p_empresa and m.usuario_id = auth.uid() and e.ativa and public.mfa_ok()
$$;

-- 17/10) Validações básicas no banco (valem para linhas novas)
alter table public.negocios add constraint negocios_valor_ok check (valor >= 0) not valid;
alter table public.tarefas add constraint tarefas_titulo_ok check (char_length(trim(titulo)) > 0) not valid;
alter table public.tarefas add constraint tarefas_data_ok check (data_hora > timestamptz '2000-01-01') not valid;
alter table public.contatos add constraint contatos_tamanhos_ok check (
  char_length(nome) <= 160 and char_length(coalesce(telefone,'')) <= 30 and char_length(coalesce(email,'')) <= 200
  and char_length(coalesce(observacoes,'')) <= 5000) not valid;
alter table public.contatos add constraint contatos_aniversario_ok check (aniversario is null or aniversario between date '1900-01-01' and current_date) not valid;

-- 25) Simular mensagem: só o dono (igual à tela)
do $mig$
declare d text;
begin
  d := pg_get_functiondef('public.whatsapp_simular(uuid,text,text,text)'::regprocedure);
  d := replace(d, '''dono'',''gestor''', '''dono''');
  d := replace(d, '''dono'', ''gestor''', '''dono''');
  execute d;
end $mig$;

-- 11) WhatsApp: acha o contato mesmo quando a Meta manda o celular sem o 9º dígito (ou o cadastro sem DDI)
do $mig$
declare d text;
begin
  d := pg_get_functiondef('public._wa_entrada(uuid,text,text,text,text)'::regprocedure);
  d := replace(d, 'regexp_replace(coalesce(telefone, ''''), ''\D'', '''', ''g'') in (v_d, v_semddi)',
    'regexp_replace(coalesce(telefone, ''''), ''\D'', '''', ''g'') in (v_d, v_semddi, regexp_replace(v_semddi, ''^(\d\d)9(\d{8})$'', ''\1\2''), regexp_replace(v_semddi, ''^(\d\d)(\d{8})$'', ''\19\2''))');
  execute d;
end $mig$;
