-- Impede ligar registros de empresas diferentes (contato, produto e origem precisam ser da mesma empresa).
create or replace function public.checar_mesma_empresa()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if tg_table_name = 'negocios' then
    if not exists (select 1 from public.contatos where id = new.contato_id and empresa_id = new.empresa_id) then
      raise exception 'Contato de outra empresa'; end if;
    if new.produto_id is not null and not exists (select 1 from public.produtos where id = new.produto_id and empresa_id = new.empresa_id) then
      raise exception 'Produto de outra empresa'; end if;
  elsif tg_table_name = 'contatos' then
    if new.origem_id is not null and not exists (select 1 from public.origens where id = new.origem_id and empresa_id = new.empresa_id) then
      raise exception 'Origem de outra empresa'; end if;
  end if;
  return new;
end $$;
create trigger negocios_mesma_empresa before insert or update on public.negocios
  for each row execute function public.checar_mesma_empresa();
create trigger contatos_mesma_empresa before insert or update on public.contatos
  for each row execute function public.checar_mesma_empresa();
