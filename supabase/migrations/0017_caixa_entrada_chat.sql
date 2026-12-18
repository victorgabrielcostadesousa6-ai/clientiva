-- Caixa de entrada única (chat do site, e-mail; pronta para WhatsApp) e widget de chat
create table public.conversas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  contato_id uuid references public.contatos(id) on delete set null,
  canal text not null check (canal in ('chat','email','whatsapp')),
  assunto text check (assunto is null or char_length(assunto) <= 160),
  responsavel_id uuid references auth.users(id) on delete set null,
  status text not null default 'aberta' check (status in ('aberta','encerrada')),
  chave text unique,
  ultima_msg_em timestamptz not null default now(),
  nao_lida boolean not null default true,
  criado_em timestamptz not null default now()
);
create index conversas_emp_idx on public.conversas (empresa_id, status, ultima_msg_em desc);
create table public.mensagens (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  conversa_id uuid not null references public.conversas(id) on delete cascade,
  direcao text not null check (direcao in ('entrada','saida')),
  texto text not null check (char_length(texto) between 1 and 2000),
  autor_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index mensagens_conv_idx on public.mensagens (conversa_id, criado_em);
alter table public.conversas enable row level security;
alter table public.mensagens enable row level security;

create policy conv_ver on public.conversas for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor') or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()));
create policy conv_criar on public.conversas for insert to authenticated
  with check (public.meu_papel(empresa_id) is not null and (public.meu_papel(empresa_id) in ('dono','gestor') or responsavel_id = auth.uid()));
create policy conv_editar on public.conversas for update to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor') or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()))
  with check (public.meu_papel(empresa_id) is not null);
grant select, insert on public.conversas to authenticated;
grant update (responsavel_id, status, nao_lida, assunto) on public.conversas to authenticated;

create policy msg_ver on public.mensagens for select to authenticated
  using (exists (select 1 from public.conversas c where c.id = conversa_id and c.empresa_id = mensagens.empresa_id));
create policy msg_criar on public.mensagens for insert to authenticated
  with check (autor_id = auth.uid() and exists (select 1 from public.conversas c where c.id = conversa_id and c.empresa_id = mensagens.empresa_id));
grant select, insert on public.mensagens to authenticated;

-- integridade: responsável precisa ser da empresa; empresa da mensagem = empresa da conversa; contato da mesma empresa
create or replace function public.checar_conversa() returns trigger language plpgsql as $$
begin
  if new.responsavel_id is not null and not exists (select 1 from public.membros where empresa_id = new.empresa_id and usuario_id = new.responsavel_id) then
    raise exception 'Responsável não pertence à empresa'; end if;
  if new.contato_id is not null and not exists (select 1 from public.contatos where id = new.contato_id and empresa_id = new.empresa_id) then
    raise exception 'Contato não pertence à empresa'; end if;
  return new;
end $$;
drop trigger if exists conversas_checar on public.conversas;
create trigger conversas_checar before insert or update of responsavel_id, contato_id on public.conversas for each row execute function public.checar_conversa();

create or replace function public.mensagem_nova() returns trigger language plpgsql security definer set search_path = public as $$
declare c record; u uuid;
begin
  select * into c from public.conversas where id = new.conversa_id;
  if c.empresa_id is distinct from new.empresa_id then raise exception 'Empresa da mensagem difere da conversa'; end if;
  update public.conversas set ultima_msg_em = now(), nao_lida = (new.direcao = 'entrada'), status = case when new.direcao = 'entrada' then 'aberta' else status end where id = new.conversa_id;
  if new.direcao = 'entrada' then
    for u in select public.destinatarios(c.empresa_id, c.responsavel_id) loop
      perform public.notificar(c.empresa_id, u, 'mensagem_nova', 'Nova mensagem: ' || coalesce(c.assunto, 'conversa'), left(new.texto, 120), '/caixa/' || c.id, c.id);
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists mensagens_nova on public.mensagens;
create trigger mensagens_nova before insert on public.mensagens for each row execute function public.mensagem_nova();

-- Chat do site (público, sem login). A chave aleatória identifica o visitante.
create or replace function public.chat_iniciar(p_token text, p_nome text, p_contato text, p_texto text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare v_emp uuid; v_orig uuid; v_cid uuid; v_chave text; v_conv uuid; v_resp uuid; v_tel text; v_mail text;
begin
  if p_token is null or length(coalesce(trim(p_nome), '')) = 0 or length(p_nome) > 120 or length(coalesce(trim(p_texto), '')) = 0 or length(p_texto) > 1000 or length(coalesce(p_contato, '')) > 160 then return null; end if;
  select id into v_emp from public.empresas where token_formulario = p_token and ativa;
  if v_emp is null then return null; end if;
  -- limite simples contra abuso: 30 conversas de chat por hora e empresa
  if (select count(*) from public.conversas where empresa_id = v_emp and canal = 'chat' and criado_em > now() - interval '1 hour') >= 30 then return null; end if;
  select id into v_orig from public.origens where empresa_id = v_emp and nome = 'Chat do site' limit 1;
  if v_orig is null then insert into public.origens (empresa_id, nome) values (v_emp, 'Chat do site') returning id into v_orig; end if;
  if position('@' in coalesce(p_contato, '')) > 0 then v_mail := nullif(trim(p_contato), ''); else v_tel := nullif(trim(coalesce(p_contato, '')), ''); end if;
  insert into public.contatos (empresa_id, nome, telefone, email, origem_id, status) values (v_emp, trim(p_nome), left(v_tel, 30), v_mail, v_orig, 'lead') returning id, responsavel_id into v_cid, v_resp;
  v_chave := encode(gen_random_bytes(24), 'hex');
  insert into public.conversas (empresa_id, contato_id, canal, assunto, responsavel_id, chave) values (v_emp, v_cid, 'chat', 'Chat: ' || trim(p_nome), v_resp, v_chave) returning id into v_conv;
  insert into public.mensagens (empresa_id, conversa_id, direcao, texto) values (v_emp, v_conv, 'entrada', trim(p_texto));
  return v_chave;
end $$;
revoke all on function public.chat_iniciar(text, text, text, text) from public;
grant execute on function public.chat_iniciar(text, text, text, text) to anon, authenticated;

create or replace function public.chat_enviar(p_chave text, p_texto text) returns boolean language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if p_chave is null or length(coalesce(trim(p_texto), '')) = 0 or length(p_texto) > 1000 then return false; end if;
  select * into c from public.conversas where chave = p_chave and canal = 'chat';
  if c.id is null then return false; end if;
  if (select count(*) from public.mensagens where conversa_id = c.id and direcao = 'entrada') >= 200 then return false; end if;
  insert into public.mensagens (empresa_id, conversa_id, direcao, texto) values (c.empresa_id, c.id, 'entrada', trim(p_texto));
  return true;
end $$;
revoke all on function public.chat_enviar(text, text) from public;
grant execute on function public.chat_enviar(text, text) to anon, authenticated;

create or replace function public.chat_ler(p_chave text) returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('d', m.direcao, 't', m.texto, 'em', m.criado_em) order by m.criado_em), '[]'::jsonb)
  from public.mensagens m join public.conversas c on c.id = m.conversa_id where c.chave = p_chave and p_chave is not null;
$$;
revoke all on function public.chat_ler(text) from public;
grant execute on function public.chat_ler(text) to anon, authenticated;
