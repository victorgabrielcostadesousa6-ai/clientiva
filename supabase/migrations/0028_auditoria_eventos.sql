-- Clientiva · 0028 · Auditoria: ninguém grava evento falso à mão
-- Só os eventos que o sistema registra, e só por dono/gestor (vendedor não exporta nem mostra CPF).
create or replace function public.registrar_evento(p_empresa uuid, p_acao text, p_tabela text, p_registro text, p_detalhe jsonb, p_ip text)
returns void language plpgsql security definer set search_path = public as $$
declare d record; v_papel text := coalesce(public.meu_papel(p_empresa), '');
begin
  if auth.uid() is null then return; end if;
  if p_acao not in ('exportar', 'mostrar_documento') or p_tabela not in ('contato', 'contatos', 'negocios', 'relatorio') then return; end if;
  if v_papel not in ('dono', 'gestor') and not public.sou_admin_clientiva() then return; end if;
  if pg_column_size(coalesce(p_detalhe, '{}'::jsonb)) > 2000 then return; end if;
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
