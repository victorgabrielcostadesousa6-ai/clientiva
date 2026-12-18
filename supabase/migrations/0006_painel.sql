-- Clientiva · Fase 5 · Painel: data de fechamento do negócio e nome do membro
alter table public.negocios add column fechado_em timestamptz;
alter table public.membros add column nome text;

create or replace function public.negocio_status_da_etapa()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  select case tipo when 'ganho' then 'ganho' when 'perdido' then 'perdido' else 'aberto' end
    into new.status from public.etapas_funil where id = new.etapa_id and empresa_id = new.empresa_id;
  if new.status is null then raise exception 'Etapa inválida para esta empresa'; end if;
  if tg_op = 'INSERT' or old.status is distinct from new.status then
    new.fechado_em := case when new.status = 'aberto' then null else now() end;
  end if;
  return new;
end $$;

update public.negocios set fechado_em = criado_em where status <> 'aberto' and fechado_em is null;
update public.membros set nome = 'Dono da Empresa A' where usuario_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.membros set nome = 'Dono da Empresa B' where usuario_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
