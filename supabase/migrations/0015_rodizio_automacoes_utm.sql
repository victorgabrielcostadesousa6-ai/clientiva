-- Lote F: rodízio de leads, automações prontas, aniversário e campanha (UTM)
alter table public.contatos add column if not exists aniversario date;
alter table public.contatos add column if not exists campanha text check (campanha is null or char_length(campanha) <= 120);
alter table public.contatos add column if not exists fonte_utm text check (fonte_utm is null or char_length(fonte_utm) <= 60);

alter table public.empresas add column if not exists rodizio boolean not null default false;
alter table public.empresas add column if not exists rodizio_ultimo uuid;
alter table public.empresas add column if not exists automacoes jsonb not null default '{"followup":false,"aniversario":false,"reativacao":false}'::jsonb;
grant update (rodizio, automacoes) on public.empresas to authenticated;

-- Rodízio: lead sem responsável vai para o próximo vendedor da fila
create or replace function public.atribuir_rodizio() returns trigger language plpgsql security definer set search_path = public as $$
declare ligado boolean; ultimo uuid; prox uuid;
begin
  if new.responsavel_id is not null then return new; end if;
  select rodizio, rodizio_ultimo into ligado, ultimo from public.empresas where id = new.empresa_id for update;
  if not coalesce(ligado, false) then return new; end if;
  select usuario_id into prox from public.membros where empresa_id = new.empresa_id and papel = 'vendedor' and (ultimo is null or usuario_id > ultimo) order by usuario_id limit 1;
  if prox is null then select usuario_id into prox from public.membros where empresa_id = new.empresa_id and papel = 'vendedor' order by usuario_id limit 1; end if;
  if prox is null then return new; end if;
  new.responsavel_id := prox;
  update public.empresas set rodizio_ultimo = prox where id = new.empresa_id;
  return new;
end $$;
drop trigger if exists contatos_rodizio on public.contatos;
create trigger contatos_rodizio before insert on public.contatos for each row execute function public.atribuir_rodizio();

-- Formulário público com campanha e fonte
drop function if exists public.capturar_lead(text, text, text, text, text);
create or replace function public.capturar_lead(p_token text, p_nome text, p_telefone text, p_email text, p_mensagem text, p_campanha text default null, p_fonte text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_emp uuid; v_orig uuid;
begin
  if p_token is null or length(coalesce(trim(p_nome), '')) = 0 or length(p_nome) > 120
     or length(coalesce(p_mensagem, '')) > 1000 or length(coalesce(p_telefone, '')) > 30 or length(coalesce(p_email, '')) > 160 then
    return false; end if;
  select id into v_emp from public.empresas where token_formulario = p_token and ativa;
  if v_emp is null then return false; end if;
  select id into v_orig from public.origens where empresa_id = v_emp and nome = 'Formulário' limit 1;
  if v_orig is null then insert into public.origens (empresa_id, nome) values (v_emp, 'Formulário') returning id into v_orig; end if;
  insert into public.contatos (empresa_id, nome, telefone, email, origem_id, observacoes, status, campanha, fonte_utm)
  values (v_emp, trim(p_nome), nullif(trim(p_telefone), ''), nullif(trim(p_email), ''), v_orig, nullif(trim(p_mensagem), ''), 'lead',
          left(nullif(trim(coalesce(p_campanha, '')), ''), 120), left(nullif(trim(coalesce(p_fonte, '')), ''), 60));
  return true;
end $$;
revoke all on function public.capturar_lead(text, text, text, text, text, text, text) from public;
grant execute on function public.capturar_lead(text, text, text, text, text, text, text) to anon, authenticated;

-- Varredura: acrescenta as automações prontas (follow-up, reativação, aniversário)
create or replace function public.varredura_automacoes() returns void language plpgsql security definer set search_path = public as $$
declare r record; u uuid; resp uuid; dias int; hoje date := (now() at time zone 'America/Cuiaba')::date;
begin
  for r in
    select c.id, c.empresa_id, c.nome, coalesce(c.responsavel_id, (select m.usuario_id from public.membros m where m.empresa_id = c.empresa_id and m.papel = 'dono' limit 1)) as resp
    from public.contatos c join public.empresas e on e.id = c.empresa_id
    left join public.contatos_radar cr on cr.contato_id = c.id
    where (e.automacoes->>'followup')::boolean and c.status = 'lead'
      and coalesce(cr.ultimo_contato_em, c.criado_em) < now() - interval '3 days'
      and not exists (select 1 from public.tarefas t where t.contato_id = c.id and not t.concluida)
      and not exists (select 1 from public.tarefas t where t.contato_id = c.id and t.titulo like 'Follow-up:%' and t.data_hora > now() - interval '7 days')
  loop
    if r.resp is not null then
      insert into public.tarefas (empresa_id, contato_id, titulo, data_hora, responsavel_id) values (r.empresa_id, r.id, 'Follow-up: retomar conversa com ' || r.nome, now(), r.resp);
    end if;
  end loop;

  for r in
    select c.id, c.empresa_id, c.nome, coalesce(c.responsavel_id, (select m.usuario_id from public.membros m where m.empresa_id = c.empresa_id and m.papel = 'dono' limit 1)) as resp,
           floor(extract(epoch from (now() - coalesce(cr.ultimo_contato_em, c.criado_em))) / 86400)::int as parado
    from public.contatos c join public.empresas e on e.id = c.empresa_id
    left join public.contatos_radar cr on cr.contato_id = c.id
    where (e.automacoes->>'reativacao')::boolean and c.status = 'cliente'
      and coalesce(cr.ultimo_contato_em, c.criado_em) < now() - interval '30 days'
      and not exists (select 1 from public.tarefas t where t.contato_id = c.id and t.titulo like 'Reativar cliente:%' and t.data_hora > now() - interval '30 days')
  loop
    dias := case when r.parado >= 90 then 90 when r.parado >= 60 then 60 else 30 end;
    if r.resp is not null then
      insert into public.tarefas (empresa_id, contato_id, titulo, data_hora, responsavel_id) values (r.empresa_id, r.id, 'Reativar cliente: ' || r.nome || ' (' || dias || '+ dias sem contato)', now(), r.resp);
    end if;
  end loop;

  for r in
    select c.id, c.empresa_id, c.nome, c.responsavel_id
    from public.contatos c join public.empresas e on e.id = c.empresa_id
    where (e.automacoes->>'aniversario')::boolean and c.aniversario is not null and c.status <> 'descartado'
      and to_char(c.aniversario, 'MM-DD') = to_char(hoje, 'MM-DD')
      and not exists (select 1 from public.notificacoes n where n.tipo = 'aniversario' and n.ref_id = c.id and n.criado_em > now() - interval '300 days')
  loop
    for u in select public.destinatarios(r.empresa_id, r.responsavel_id) loop
      perform public.notificar(r.empresa_id, u, 'aniversario', 'Aniversário hoje: ' || r.nome, 'Mande uma mensagem de parabéns.', '/contatos/' || r.id, r.id);
    end loop;
  end loop;
end $$;
revoke all on function public.varredura_automacoes() from public, anon, authenticated;
select cron.schedule('varredura-automacoes', '17 * * * *', 'select public.varredura_automacoes()');
