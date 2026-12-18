-- WhatsApp dentro da caixa de entrada: cada conversa vira contato/lead com histórico.
-- Modo "simulado" funciona sem conta Meta (para teste e demonstração); modo "meta" usa a API oficial (WhatsApp Cloud API).

create table public.whatsapp_canais (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  modo text not null default 'simulado' check (modo in ('simulado','meta')),
  phone_number_id text unique check (phone_number_id is null or phone_number_id ~ '^[0-9]{5,30}$'),
  waba_id text check (waba_id is null or waba_id ~ '^[0-9]{5,30}$'),
  numero text check (numero is null or char_length(numero) <= 30),
  access_token text check (access_token is null or char_length(access_token) <= 1000),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table public.whatsapp_canais enable row level security;
create policy wa_canal_ver on public.whatsapp_canais for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'));
-- o token nunca sai pelo navegador: sem permissão de leitura da coluna
grant select (empresa_id, modo, phone_number_id, waba_id, numero, ativo, criado_em) on public.whatsapp_canais to authenticated;

alter table public.mensagens add column if not exists externo_id text;
alter table public.mensagens add column if not exists status_envio text
  check (status_envio is null or status_envio in ('simulada','enviada','entregue','lida','falhou'));
create unique index if not exists mensagens_externo_idx on public.mensagens (externo_id) where externo_id is not null;

insert into public.config_interna (chave, valor) values ('whatsapp_rpc_segredo', encode(gen_random_bytes(24), 'hex')) on conflict do nothing;

-- Dono configura a conexão (o token só é trocado se vier preenchido)
create or replace function public.whatsapp_salvar_canal(p_empresa uuid, p_modo text, p_phone_number_id text, p_waba text, p_numero text, p_token text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.meu_papel(p_empresa), '') <> 'dono' then raise exception 'Sem permissão'; end if;
  if p_modo not in ('simulado','meta') then raise exception 'Modo inválido'; end if;
  insert into public.whatsapp_canais (empresa_id, modo, phone_number_id, waba_id, numero, access_token)
  values (p_empresa, p_modo, nullif(trim(p_phone_number_id), ''), nullif(trim(p_waba), ''), nullif(trim(p_numero), ''), nullif(trim(p_token), ''))
  on conflict (empresa_id) do update set modo = excluded.modo, phone_number_id = excluded.phone_number_id, waba_id = excluded.waba_id,
    numero = excluded.numero, access_token = coalesce(excluded.access_token, public.whatsapp_canais.access_token);
  insert into public.auditoria (empresa_id, usuario_id, acao, tabela, registro_id, detalhe)
  values (p_empresa, auth.uid(), 'alterar', 'whatsapp_canais', p_empresa::text, jsonb_build_object('modo', p_modo));
end $$;
revoke all on function public.whatsapp_salvar_canal(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.whatsapp_salvar_canal(uuid, text, text, text, text, text) to authenticated;

-- Dados para enviar (o servidor do app lê; nunca vai para o navegador)
create or replace function public.whatsapp_envio(p_empresa uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.meu_papel(p_empresa) is null then null
    else (select jsonb_build_object('modo', modo, 'phone_number_id', phone_number_id, 'token', access_token, 'ativo', ativo) from public.whatsapp_canais where empresa_id = p_empresa) end;
$$;
revoke all on function public.whatsapp_envio(uuid) from public, anon;
grant execute on function public.whatsapp_envio(uuid) to authenticated;

-- Núcleo: recebe uma mensagem de cliente, acha ou cria o contato (lead) e a conversa
create or replace function public._wa_entrada(p_empresa uuid, p_wa_id text, p_nome text, p_texto text, p_externo text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare v_d text; v_semddi text; v_cid uuid; v_resp uuid; v_orig uuid; v_conv uuid; v_nome text; v_chave text;
begin
  v_d := regexp_replace(coalesce(p_wa_id, ''), '\D', '', 'g');
  if length(v_d) < 8 or length(v_d) > 15 or length(coalesce(trim(p_texto), '')) = 0 then return null; end if;
  if p_externo is not null and exists (select 1 from public.mensagens where externo_id = p_externo) then return null; end if;
  v_semddi := regexp_replace(v_d, '^55', '');
  v_nome := left(nullif(trim(coalesce(p_nome, '')), ''), 120);
  select id, responsavel_id into v_cid, v_resp from public.contatos
    where empresa_id = p_empresa and regexp_replace(coalesce(telefone, ''), '\D', '', 'g') in (v_d, v_semddi) order by criado_em limit 1;
  if v_cid is null then
    select id into v_orig from public.origens where empresa_id = p_empresa and nome = 'WhatsApp' limit 1;
    if v_orig is null then insert into public.origens (empresa_id, nome) values (p_empresa, 'WhatsApp') returning id into v_orig; end if;
    insert into public.contatos (empresa_id, nome, telefone, origem_id, status, base_legal)
    values (p_empresa, coalesce(v_nome, '+' || v_d), left(v_d, 30), v_orig, 'lead', 'legitimo_interesse') returning id, responsavel_id into v_cid, v_resp;
  end if;
  v_chave := 'wa:' || p_empresa::text || ':' || v_d;
  select id into v_conv from public.conversas where chave = v_chave;
  if v_conv is null then
    insert into public.conversas (empresa_id, contato_id, canal, assunto, responsavel_id, chave)
    values (p_empresa, v_cid, 'whatsapp', 'WhatsApp: ' || coalesce(v_nome, '+' || v_d), v_resp, v_chave) returning id into v_conv;
  end if;
  insert into public.mensagens (empresa_id, conversa_id, direcao, texto, externo_id) values (p_empresa, v_conv, 'entrada', left(trim(p_texto), 2000), p_externo);
  return v_conv;
end $$;
revoke all on function public._wa_entrada(uuid, text, text, text, text) from public, anon, authenticated;

-- Chamada pelo servidor do app quando a Meta avisa de uma mensagem (protegida por segredo)
create or replace function public.whatsapp_receber(p_segredo text, p_phone_number_id text, p_wa_id text, p_nome text, p_texto text, p_externo text)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_emp uuid;
begin
  if p_segredo is distinct from (select valor from public.config_interna where chave = 'whatsapp_rpc_segredo') then return false; end if;
  select empresa_id into v_emp from public.whatsapp_canais where phone_number_id = p_phone_number_id and modo = 'meta' and ativo;
  if v_emp is null then return false; end if;
  perform public._wa_entrada(v_emp, p_wa_id, p_nome, p_texto, p_externo);
  return true;
end $$;
revoke all on function public.whatsapp_receber(text, text, text, text, text, text) from public;
grant execute on function public.whatsapp_receber(text, text, text, text, text, text) to anon, authenticated;

create or replace function public.whatsapp_status(p_segredo text, p_externo text, p_status text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_segredo is distinct from (select valor from public.config_interna where chave = 'whatsapp_rpc_segredo') then return false; end if;
  if p_status not in ('enviada','entregue','lida','falhou') then return false; end if;
  update public.mensagens set status_envio = p_status where externo_id = p_externo and direcao = 'saida';
  return true;
end $$;
revoke all on function public.whatsapp_status(text, text, text) from public;
grant execute on function public.whatsapp_status(text, text, text) to anon, authenticated;

-- Simula uma mensagem de cliente (teste e demonstração, só no modo simulado)
create or replace function public.whatsapp_simular(p_empresa uuid, p_nome text, p_telefone text, p_texto text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_modo text;
begin
  if coalesce(public.meu_papel(p_empresa), '') not in ('dono','gestor') then raise exception 'Sem permissão'; end if;
  select modo into v_modo from public.whatsapp_canais where empresa_id = p_empresa;
  if coalesce(v_modo, 'simulado') <> 'simulado' then raise exception 'A simulação só funciona no modo de teste'; end if;
  return public._wa_entrada(p_empresa, p_telefone, p_nome, p_texto, null);
end $$;
revoke all on function public.whatsapp_simular(uuid, text, text, text) from public, anon;
grant execute on function public.whatsapp_simular(uuid, text, text, text) to authenticated;
