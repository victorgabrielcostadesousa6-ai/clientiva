-- Lote 3 (auditoria) e lote 4 (LGPD): registro de atividades, consentimento e anonimização completa

-- ===== Auditoria =====
create table public.auditoria (
  id bigint generated always as identity primary key,
  empresa_id uuid,
  usuario_id uuid,
  acao text not null,
  tabela text,
  registro_id text,
  detalhe jsonb not null default '{}'::jsonb,
  ip text,
  criado_em timestamptz not null default now()
);
create index auditoria_emp_idx on public.auditoria (empresa_id, criado_em desc);
alter table public.auditoria enable row level security;
create policy auditoria_ver on public.auditoria for select to authenticated
  using (coalesce(public.meu_papel(empresa_id), '') = 'dono' or public.sou_admin_clientiva());
revoke all on public.auditoria from anon, authenticated;
grant select on public.auditoria to authenticated;   -- sem insert/update/delete: só as funções abaixo gravam

create or replace function public.audit_linha() returns trigger language plpgsql security definer set search_path = public as $$
declare r jsonb := to_jsonb(coalesce(new, old)); v_emp uuid; v_det jsonb; v_campos jsonb;
begin
  v_emp := case tg_table_name when 'empresas' then (r->>'id')::uuid else (r->>'empresa_id')::uuid end;
  v_det := jsonb_build_object('nome', coalesce(r->>'nome', r->>'titulo', r->>'email'));
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_agg(n.key), '[]'::jsonb) into v_campos
      from jsonb_each(to_jsonb(new)) n where to_jsonb(old) -> n.key is distinct from n.value;
    if jsonb_array_length(v_campos) = 0 then return new; end if;
    v_det := v_det || jsonb_build_object('campos', v_campos);
  end if;
  insert into public.auditoria (empresa_id, usuario_id, acao, tabela, registro_id, detalhe)
    values (v_emp, auth.uid(), lower(tg_op), tg_table_name, coalesce(r->>'id', r->>'usuario_id'), v_det);
  return coalesce(new, old);
end $$;
revoke all on function public.audit_linha() from public, anon, authenticated;

create trigger audit_contatos after insert or update or delete on public.contatos for each row execute function public.audit_linha();
create trigger audit_negocios after insert or update or delete on public.negocios for each row execute function public.audit_linha();
create trigger audit_membros after insert or update or delete on public.membros for each row execute function public.audit_linha();
create trigger audit_convites after insert or update or delete on public.convites for each row execute function public.audit_linha();
create trigger audit_empresas after insert or update or delete on public.empresas for each row execute function public.audit_linha();

-- Eventos que não são mudança de linha (exportar, mostrar CPF, anonimizar, login)
create or replace function public.registrar_evento(p_empresa uuid, p_acao text, p_tabela text, p_registro text, p_detalhe jsonb, p_ip text)
returns void language plpgsql security definer set search_path = public as $$
declare d record;
begin
  if auth.uid() is null then return; end if;
  if coalesce(public.meu_papel(p_empresa), '') = '' and not public.sou_admin_clientiva() then return; end if;
  insert into public.auditoria (empresa_id, usuario_id, acao, tabela, registro_id, detalhe, ip)
    values (p_empresa, auth.uid(), left(p_acao, 40), left(p_tabela, 40), left(p_registro, 80), coalesce(p_detalhe, '{}'::jsonb), left(p_ip, 64));
  if p_acao = 'exportar' then
    for d in select usuario_id from public.membros where empresa_id = p_empresa and papel = 'dono' and usuario_id <> auth.uid() loop
      perform public.notificar(p_empresa, d.usuario_id, 'exportacao', 'Exportação de dados', 'Alguém da equipe exportou ' || coalesce(p_tabela, 'dados') || '. Veja em Auditoria.', '/auditoria', null);
    end loop;
  end if;
end $$;
revoke all on function public.registrar_evento(uuid, text, text, text, jsonb, text) from public, anon;
grant execute on function public.registrar_evento(uuid, text, text, text, jsonb, text) to authenticated;

select cron.schedule('auditoria-retencao', '23 3 * * *', $$delete from public.auditoria where criado_em < now() - interval '12 months'$$);

-- ===== LGPD =====
alter table public.contatos add column if not exists consentimento_em timestamptz;
alter table public.contatos add column if not exists consentimento_texto text;
alter table public.contatos add column if not exists consentimento_versao text;
alter table public.contatos add column if not exists base_legal text
  check (base_legal is null or base_legal in ('consentimento','legitimo_interesse','execucao_contrato','obrigacao_legal','outra'));

-- Formulário público: só grava se a pessoa aceitou; guarda data, texto e versão
drop function if exists public.capturar_lead(text, text, text, text, text, text, text);
create or replace function public.capturar_lead(p_token text, p_nome text, p_telefone text, p_email text, p_mensagem text, p_campanha text default null, p_fonte text default null, p_consentimento boolean default false, p_texto_consent text default null, p_versao text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_orig uuid; v_tel text := nullif(trim(coalesce(p_telefone, '')), ''); v_mail text := nullif(trim(coalesce(p_email, '')), '');
begin
  if not coalesce(p_consentimento, false) then return false; end if;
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
  insert into public.contatos (empresa_id, nome, telefone, email, origem_id, observacoes, status, campanha, fonte_utm, consentimento_em, consentimento_texto, consentimento_versao, base_legal)
  values (v_emp, trim(p_nome), v_tel, v_mail, v_orig, nullif(trim(p_mensagem), ''), 'lead',
          left(nullif(trim(coalesce(p_campanha, '')), ''), 120), left(nullif(trim(coalesce(p_fonte, '')), ''), 60),
          now(), left(p_texto_consent, 400), left(p_versao, 20), 'consentimento');
  return true;
end $$;
revoke all on function public.capturar_lead(text, text, text, text, text, text, text, boolean, text, text) from public;
grant execute on function public.capturar_lead(text, text, text, text, text, text, text, boolean, text, text) to anon, authenticated;

-- Chat: mesma regra de consentimento
drop function if exists public.chat_iniciar(text, text, text, text);
create or replace function public.chat_iniciar(p_token text, p_nome text, p_contato text, p_texto text, p_consentimento boolean default false, p_texto_consent text default null, p_versao text default null)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_emp uuid; v_orig uuid; v_cid uuid; v_chave text; v_conv uuid; v_resp uuid; v_tel text; v_mail text;
begin
  if not coalesce(p_consentimento, false) then return null; end if;
  if p_token is null or length(coalesce(trim(p_nome), '')) = 0 or length(p_nome) > 120 or length(coalesce(trim(p_texto), '')) = 0 or length(p_texto) > 1000 or length(coalesce(p_contato, '')) > 160 then return null; end if;
  select id into v_emp from public.empresas where token_formulario = p_token and ativa;
  if v_emp is null then return null; end if;
  if (select count(*) from public.conversas where empresa_id = v_emp and canal = 'chat' and criado_em > now() - interval '1 hour') >= 30 then return null; end if;
  select id into v_orig from public.origens where empresa_id = v_emp and nome = 'Chat do site' limit 1;
  if v_orig is null then insert into public.origens (empresa_id, nome) values (v_emp, 'Chat do site') returning id into v_orig; end if;
  if position('@' in coalesce(p_contato, '')) > 0 then v_mail := nullif(trim(p_contato), ''); else v_tel := nullif(trim(coalesce(p_contato, '')), ''); end if;
  insert into public.contatos (empresa_id, nome, telefone, email, origem_id, status, consentimento_em, consentimento_texto, consentimento_versao, base_legal)
    values (v_emp, trim(p_nome), left(v_tel, 30), v_mail, v_orig, 'lead', now(), left(p_texto_consent, 400), left(p_versao, 20), 'consentimento') returning id, responsavel_id into v_cid, v_resp;
  v_chave := encode(gen_random_bytes(24), 'hex');
  insert into public.conversas (empresa_id, contato_id, canal, assunto, responsavel_id, chave) values (v_emp, v_cid, 'chat', 'Chat: ' || trim(p_nome), v_resp, v_chave) returning id into v_conv;
  insert into public.mensagens (empresa_id, conversa_id, direcao, texto) values (v_emp, v_conv, 'entrada', trim(p_texto));
  return v_chave;
end $$;
revoke all on function public.chat_iniciar(text, text, text, text, boolean, text, text) from public;
grant execute on function public.chat_iniciar(text, text, text, text, boolean, text, text) to anon, authenticated;

-- Anonimização completa a pedido do titular (dono/gestor)
create or replace function public.anonimizar_contato(p_contato uuid, p_ip text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_emp uuid;
begin
  select empresa_id into v_emp from public.contatos where id = p_contato;
  if v_emp is null or coalesce(public.meu_papel(v_emp), '') not in ('dono', 'gestor') then raise exception 'Sem permissão'; end if;
  delete from public.mensagens where conversa_id in (select id from public.conversas where contato_id = p_contato);
  update public.conversas set assunto = null where contato_id = p_contato;
  delete from public.interacoes where contato_id = p_contato;
  update public.contatos set nome = 'Contato anonimizado', telefone = null, email = null, observacoes = null, tags = '{}', campos = '{}'::jsonb,
    documento = null, razao_social = null, aniversario = null, campanha = null, fonte_utm = null, organizacao_id = null,
    consentimento_em = null, consentimento_texto = null, consentimento_versao = null, base_legal = null, status = 'descartado'
    where id = p_contato;
  insert into public.auditoria (empresa_id, usuario_id, acao, tabela, registro_id, detalhe, ip)
    values (v_emp, auth.uid(), 'anonimizar', 'contatos', p_contato::text, '{"motivo":"pedido do titular"}'::jsonb, left(p_ip, 64));
end $$;
revoke all on function public.anonimizar_contato(uuid, text) from public, anon;
grant execute on function public.anonimizar_contato(uuid, text) to authenticated;
