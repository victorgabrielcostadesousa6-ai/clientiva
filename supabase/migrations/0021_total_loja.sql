-- Total vendido pela empresa no período, visível a qualquer membro (o vendedor não enxerga os negócios dos colegas, só o total).
create or replace function public.total_vendido_loja(p_empresa uuid, p_inicio timestamptz, p_fim timestamptz) returns numeric
language plpgsql stable security definer set search_path = public as $$
begin
  if public.meu_papel(p_empresa) is null then raise exception 'Sem permissão'; end if;
  return coalesce((select sum(valor) from public.negocios where empresa_id = p_empresa and status = 'ganho' and fechado_em >= p_inicio and fechado_em < p_fim), 0);
end $$;
revoke all on function public.total_vendido_loja(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.total_vendido_loja(uuid, timestamptz, timestamptz) to authenticated;
