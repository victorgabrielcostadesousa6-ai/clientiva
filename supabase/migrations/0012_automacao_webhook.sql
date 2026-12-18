-- Lote C: tarefa automática por etapa e webhook de saída
alter table public.etapas_funil
  add column if not exists tarefa_titulo text check (tarefa_titulo is null or char_length(tarefa_titulo) between 1 and 120),
  add column if not exists tarefa_dias int check (tarefa_dias is null or tarefa_dias between 0 and 365);

-- Ao entrar numa etapa com tarefa automática, cria a tarefa para o responsável do negócio
create or replace function public.negocio_tarefa_automatica()
returns trigger language plpgsql security definer set search_path = public
as $$
declare et record;
begin
  select tarefa_titulo, tarefa_dias into et from public.etapas_funil where id = new.etapa_id;
  if et.tarefa_titulo is not null and (tg_op = 'INSERT' or old.etapa_id is distinct from new.etapa_id) then
    insert into public.tarefas (empresa_id, contato_id, negocio_id, titulo, data_hora, responsavel_id)
    values (new.empresa_id, new.contato_id, new.id, et.tarefa_titulo,
            now() + make_interval(days => coalesce(et.tarefa_dias, 1)),
            coalesce(new.responsavel_id, auth.uid()));
  end if;
  return new;
end $$;
drop trigger if exists negocios_tarefa_auto on public.negocios;
create trigger negocios_tarefa_auto after insert or update of etapa_id on public.negocios
  for each row execute function public.negocio_tarefa_automatica();

-- Webhook de saída (por empresa): o dono informa uma URL https e recebe os eventos com um segredo no cabeçalho
create extension if not exists pg_net;
-- O segredo fica em tabela à parte: só o dono da empresa enxerga
create table if not exists public.empresa_segredos (
  empresa_id uuid primary key references public.empresas(id) on delete cascade,
  webhook_segredo text not null default encode(gen_random_bytes(16), 'hex'),
  webhook_url text check (webhook_url is null or (webhook_url ~ '^https://[A-Za-z0-9.-]+(:[0-9]+)?(/.*)?$' and webhook_url !~* '^https://(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)' and char_length(webhook_url) <= 300))
);
alter table public.empresa_segredos enable row level security;
create policy segredos_dono on public.empresa_segredos for select to authenticated
  using (public.meu_papel(empresa_id) = 'dono');
create policy segredos_dono_editar on public.empresa_segredos for update to authenticated
  using (public.meu_papel(empresa_id) = 'dono') with check (public.meu_papel(empresa_id) = 'dono');
grant select on public.empresa_segredos to authenticated;
grant update (webhook_url) on public.empresa_segredos to authenticated;
insert into public.empresa_segredos (empresa_id) select id from public.empresas on conflict do nothing;
create or replace function public.criar_segredos_empresa() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.empresa_segredos (empresa_id) values (new.id) on conflict do nothing; return new; end $$;
drop trigger if exists empresas_segredos on public.empresas;
create trigger empresas_segredos after insert on public.empresas for each row execute function public.criar_segredos_empresa();

create or replace function public.enviar_webhook(p_empresa uuid, p_evento text, p_dados jsonb)
returns void language plpgsql security definer set search_path = public, extensions
as $$
declare emp record;
begin
  select webhook_url, webhook_segredo into emp from public.empresa_segredos where empresa_id = p_empresa;
  if emp.webhook_url is null then return; end if;
  begin
    perform net.http_post(
      url := emp.webhook_url,
      body := jsonb_build_object('evento', p_evento, 'empresa_id', p_empresa, 'enviado_em', now(), 'dados', p_dados),
      headers := jsonb_build_object('Content-Type', 'application/json', 'X-Clientiva-Segredo', emp.webhook_segredo)
    );
  exception when others then null; -- webhook nunca pode impedir o salvamento
  end;
end $$;
revoke all on function public.enviar_webhook(uuid, text, jsonb) from public, anon, authenticated;

create or replace function public.webhook_contato_novo()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  perform public.enviar_webhook(new.empresa_id, 'lead_novo',
    jsonb_build_object('id', new.id, 'nome', new.nome, 'telefone', new.telefone, 'email', new.email));
  return new;
end $$;
drop trigger if exists contatos_webhook on public.contatos;
create trigger contatos_webhook after insert on public.contatos for each row execute function public.webhook_contato_novo();

create or replace function public.webhook_negocio_fechado()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if old.status is distinct from new.status and new.status in ('ganho','perdido') then
    perform public.enviar_webhook(new.empresa_id, 'negocio_' || new.status,
      jsonb_build_object('id', new.id, 'titulo', new.titulo, 'valor', new.valor, 'contato_id', new.contato_id, 'motivo_perda', new.motivo_perda));
  end if;
  return new;
end $$;
drop trigger if exists negocios_webhook on public.negocios;
create trigger negocios_webhook after update of status on public.negocios for each row execute function public.webhook_negocio_fechado();
