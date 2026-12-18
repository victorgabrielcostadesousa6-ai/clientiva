-- Hierarquia: admin da plataforma > dono > gestor > vendedor.
-- O gestor cadastra/convida e remove vendedores da própria empresa (sem poder criar outros gestores).
drop policy if exists convites_ver on public.convites;
create policy convites_ver on public.convites for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor') or public.sou_admin_clientiva());
drop policy if exists convites_criar on public.convites;
create policy convites_criar on public.convites for insert to authenticated
  with check ((public.meu_papel(empresa_id) = 'dono' and papel in ('gestor','vendedor'))
           or (public.meu_papel(empresa_id) = 'gestor' and papel = 'vendedor')
           or public.sou_admin_clientiva());
drop policy if exists convites_apagar on public.convites;
create policy convites_apagar on public.convites for delete to authenticated
  using (public.meu_papel(empresa_id) = 'dono' or (public.meu_papel(empresa_id) = 'gestor' and papel = 'vendedor') or public.sou_admin_clientiva());

-- Remoção só pela função abaixo (reatribui o trabalho do vendedor antes de tirar o acesso)
drop policy if exists membros_dono_remover on public.membros;

create or replace function public.remover_membro(p_empresa uuid, p_usuario uuid) returns void
language plpgsql security definer set search_path = public as $$
declare meu text := public.meu_papel(p_empresa); alvo text;
begin
  if meu is null or meu not in ('dono','gestor') then raise exception 'Sem permissão'; end if;
  if p_usuario = auth.uid() then raise exception 'Você não pode remover a si mesmo'; end if;
  select papel into alvo from public.membros where empresa_id = p_empresa and usuario_id = p_usuario;
  if alvo is null or alvo = 'dono' then raise exception 'Membro inválido'; end if;
  if meu = 'gestor' and alvo <> 'vendedor' then raise exception 'Sem permissão'; end if;
  update public.contatos set responsavel_id = auth.uid() where empresa_id = p_empresa and responsavel_id = p_usuario;
  update public.negocios set responsavel_id = auth.uid() where empresa_id = p_empresa and responsavel_id = p_usuario;
  update public.tarefas set responsavel_id = auth.uid() where empresa_id = p_empresa and responsavel_id = p_usuario;
  update public.conversas set responsavel_id = auth.uid() where empresa_id = p_empresa and responsavel_id = p_usuario;
  delete from public.metas where empresa_id = p_empresa and usuario_id = p_usuario;
  delete from public.membros where empresa_id = p_empresa and usuario_id = p_usuario;
end $$;
revoke all on function public.remover_membro(uuid, uuid) from public, anon;
grant execute on function public.remover_membro(uuid, uuid) to authenticated;
