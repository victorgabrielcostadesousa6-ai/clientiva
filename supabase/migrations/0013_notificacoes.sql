-- Lote D: central de notificações, preferências e envio por Web Push
create table public.notificacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null,
  titulo text not null,
  corpo text,
  link text,
  ref_id uuid,
  lida boolean not null default false,
  criado_em timestamptz not null default now()
);
create index notificacoes_usuario_idx on public.notificacoes (usuario_id, lida, criado_em desc);
create index notificacoes_ref_idx on public.notificacoes (tipo, ref_id);
alter table public.notificacoes enable row level security;
create policy notif_ver on public.notificacoes for select to authenticated using (usuario_id = auth.uid());
create policy notif_marcar on public.notificacoes for update to authenticated using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
create policy notif_apagar on public.notificacoes for delete to authenticated using (usuario_id = auth.uid());
grant select, delete on public.notificacoes to authenticated;
grant update (lida) on public.notificacoes to authenticated;

create table public.preferencias_notif (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  desativados text[] not null default '{}',
  push boolean not null default true
);
alter table public.preferencias_notif enable row level security;
create policy pref_propria on public.preferencias_notif for all to authenticated using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
grant select, insert, update on public.preferencias_notif to authenticated;

create table public.inscricoes_push (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);
alter table public.inscricoes_push enable row level security;
create policy insc_propria on public.inscricoes_push for all to authenticated using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
grant select, insert, delete on public.inscricoes_push to authenticated;

-- Configuração interna (endereço e segredo do envio push): ninguém lê pela API
create table public.config_interna (chave text primary key, valor text not null);
alter table public.config_interna enable row level security;

-- Cria a notificação (respeitando as preferências) e dispara o push
create or replace function public.notificar(p_empresa uuid, p_usuario uuid, p_tipo text, p_titulo text, p_corpo text, p_link text, p_ref uuid default null)
returns void language plpgsql security definer set search_path = public, extensions
as $$
declare pref record; tem_pref boolean; subs jsonb; v_url text; v_seg text;
begin
  if p_usuario is null then return; end if;
  if not exists (select 1 from public.membros where empresa_id = p_empresa and usuario_id = p_usuario) then return; end if;
  select * into pref from public.preferencias_notif where usuario_id = p_usuario;
  tem_pref := found;
  if tem_pref and p_tipo = any(pref.desativados) then return; end if;
  insert into public.notificacoes (empresa_id, usuario_id, tipo, titulo, corpo, link, ref_id)
    values (p_empresa, p_usuario, p_tipo, left(p_titulo, 140), left(p_corpo, 300), p_link, p_ref);
  if tem_pref and pref.push is false then return; end if;
  select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth)) into subs
    from public.inscricoes_push where usuario_id = p_usuario;
  if subs is null then return; end if;
  select valor into v_url from public.config_interna where chave = 'push_url';
  select valor into v_seg from public.config_interna where chave = 'push_segredo';
  if v_url is null or v_seg is null then return; end if;
  begin
    perform net.http_post(url := v_url,
      body := jsonb_build_object('subs', subs, 'titulo', left(p_titulo, 140), 'corpo', left(p_corpo, 300), 'link', coalesce(p_link, '/')),
      headers := jsonb_build_object('Content-Type', 'application/json', 'X-Push-Segredo', v_seg));
  exception when others then null;
  end;
end $$;
revoke all on function public.notificar(uuid, uuid, text, text, text, text, uuid) from public, anon, authenticated;

-- Quem recebe: o responsável; sem responsável, o dono e os gestores
create or replace function public.destinatarios(p_empresa uuid, p_responsavel uuid)
returns setof uuid language sql security definer set search_path = public as $$
  select p_responsavel where p_responsavel is not null
  union
  select usuario_id from public.membros where empresa_id = p_empresa and papel in ('dono','gestor') and p_responsavel is null;
$$;
revoke all on function public.destinatarios(uuid, uuid) from public, anon, authenticated;

-- Novo lead (formulário, importação ou cadastro): avisa a gestão e o responsável
create or replace function public.notif_contato_novo() returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  for u in select usuario_id from public.membros where empresa_id = new.empresa_id and papel in ('dono','gestor')
           union select new.responsavel_id where new.responsavel_id is not null loop
    if u is distinct from auth.uid() then
      perform public.notificar(new.empresa_id, u, 'novo_lead', 'Novo lead: ' || new.nome, 'Entrou um novo contato na sua lista.', '/contatos/' || new.id, new.id);
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists contatos_notif on public.contatos;
create trigger contatos_notif after insert on public.contatos for each row execute function public.notif_contato_novo();

-- Negócio atribuído a alguém
create or replace function public.notif_negocio_atribuido() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.responsavel_id is not null and new.responsavel_id is distinct from auth.uid()
     and (tg_op = 'INSERT' or old.responsavel_id is distinct from new.responsavel_id) then
    perform public.notificar(new.empresa_id, new.responsavel_id, 'negocio_atribuido', 'Negócio atribuído a você', new.titulo, '/funil/' || new.id, new.id);
  end if;
  return new;
end $$;
drop trigger if exists negocios_notif_atrib on public.negocios;
create trigger negocios_notif_atrib after insert or update of responsavel_id on public.negocios for each row execute function public.notif_negocio_atribuido();

-- Ganho, perdido e meta atingida (dispara em qualquer mudança de status; também refaz o webhook)
create or replace function public.notif_negocio_fechado() returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid; total numeric; meta numeric; mes_ini date;
begin
  if old.status is not distinct from new.status or new.status not in ('ganho','perdido') then return new; end if;
  for u in select public.destinatarios(new.empresa_id, null) union select new.responsavel_id where new.responsavel_id is not null loop
    if u is distinct from auth.uid() then
      perform public.notificar(new.empresa_id, u, 'negocio_' || new.status,
        case new.status when 'ganho' then 'Negócio ganho! ' else 'Negócio perdido: ' end || new.titulo,
        case when new.status = 'ganho' then 'Valor: R$ ' || to_char(new.valor, 'FM999G999G990D00') else coalesce('Motivo: ' || new.motivo_perda, 'Veja os detalhes.') end,
        '/funil/' || new.id, new.id);
    end if;
  end loop;
  perform public.enviar_webhook(new.empresa_id, 'negocio_' || new.status,
    jsonb_build_object('id', new.id, 'titulo', new.titulo, 'valor', new.valor, 'contato_id', new.contato_id, 'motivo_perda', new.motivo_perda));
  if new.status = 'ganho' and new.responsavel_id is not null then
    mes_ini := date_trunc('month', now() at time zone 'America/Cuiaba')::date;
    select valor into meta from public.metas where empresa_id = new.empresa_id and usuario_id = new.responsavel_id and mes = mes_ini;
    select coalesce(sum(valor), 0) into total from public.negocios
      where empresa_id = new.empresa_id and responsavel_id = new.responsavel_id and status = 'ganho'
        and date_trunc('month', fechado_em at time zone 'America/Cuiaba')::date = mes_ini;
    if meta is not null and meta > 0 and total >= meta and total - new.valor < meta then
      for u in select public.destinatarios(new.empresa_id, null) union select new.responsavel_id loop
        perform public.notificar(new.empresa_id, u, 'meta_atingida', 'Meta do mês atingida!', 'Vendas do mês chegaram a R$ ' || to_char(total, 'FM999G999G990D00'), '/painel', new.responsavel_id);
      end loop;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists negocios_webhook on public.negocios;
drop trigger if exists negocios_notif_fechado on public.negocios;
create trigger negocios_notif_fechado after update on public.negocios for each row execute function public.notif_negocio_fechado();

-- Convite aceito: avisa o dono
create or replace function public.notif_convite_aceito() returns trigger language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if new.aceito and not old.aceito then
    for u in select usuario_id from public.membros where empresa_id = new.empresa_id and papel = 'dono' loop
      perform public.notificar(new.empresa_id, u, 'convite_aceito', 'Convite aceito', new.email || ' entrou na equipe.', '/configuracoes', new.id);
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists convites_notif on public.convites;
create trigger convites_notif after update of aceito on public.convites for each row execute function public.notif_convite_aceito();

-- Varredura periódica: tarefas vencendo/atrasadas e leads que ficaram quentes ou estão esfriando
create or replace function public.varredura_notificacoes() returns void language plpgsql security definer set search_path = public as $$
declare r record; u uuid;
begin
  for r in select t.id, t.empresa_id, t.responsavel_id, t.titulo from public.tarefas t
           where not t.concluida and t.responsavel_id is not null
             and t.data_hora > now() and t.data_hora <= now() + interval '60 minutes'
             and not exists (select 1 from public.notificacoes n where n.tipo = 'tarefa_vencendo' and n.ref_id = t.id) loop
    perform public.notificar(r.empresa_id, r.responsavel_id, 'tarefa_vencendo', 'Tarefa vence em breve', r.titulo, '/', r.id);
  end loop;
  for r in select t.id, t.empresa_id, t.responsavel_id, t.titulo from public.tarefas t
           where not t.concluida and t.responsavel_id is not null
             and t.data_hora < now() - interval '2 hours' and t.data_hora > now() - interval '3 days'
             and not exists (select 1 from public.notificacoes n where n.tipo = 'tarefa_atrasada' and n.ref_id = t.id) loop
    perform public.notificar(r.empresa_id, r.responsavel_id, 'tarefa_atrasada', 'Tarefa atrasada', r.titulo, '/', r.id);
  end loop;
  for r in select cr.contato_id, cr.empresa_id, c.nome, c.responsavel_id from public.contatos_radar cr join public.contatos c on c.id = cr.contato_id
           where cr.temperatura = 'quente' and c.status = 'lead'
             and not exists (select 1 from public.notificacoes n where n.tipo = 'lead_quente' and n.ref_id = cr.contato_id and n.criado_em > now() - interval '7 days') loop
    for u in select public.destinatarios(r.empresa_id, r.responsavel_id) loop
      perform public.notificar(r.empresa_id, u, 'lead_quente', 'Lead quente: ' || r.nome, 'Muita atividade recente. Chame agora!', '/contatos/' || r.contato_id, r.contato_id);
    end loop;
  end loop;
  for r in select cr.contato_id, cr.empresa_id, c.nome, c.responsavel_id from public.contatos_radar cr join public.contatos c on c.id = cr.contato_id
           where cr.temperatura = 'morno' and c.status = 'lead'
             and exists (select 1 from public.notificacoes n where n.tipo = 'lead_quente' and n.ref_id = cr.contato_id and n.criado_em > now() - interval '14 days')
             and not exists (select 1 from public.notificacoes n where n.tipo = 'lead_esfriando' and n.ref_id = cr.contato_id and n.criado_em > now() - interval '7 days') loop
    for u in select public.destinatarios(r.empresa_id, r.responsavel_id) loop
      perform public.notificar(r.empresa_id, u, 'lead_esfriando', 'Lead esfriando: ' || r.nome, 'Faz alguns dias sem contato. Retome a conversa.', '/contatos/' || r.contato_id, r.contato_id);
    end loop;
  end loop;
  delete from public.notificacoes where criado_em < now() - interval '90 days';
end $$;
revoke all on function public.varredura_notificacoes() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('varredura-notificacoes', '*/10 * * * *', 'select public.varredura_notificacoes()');
