-- Clientiva · Fase 6 · Convites, equipe, configurações e administração

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  email text not null,
  papel text not null check (papel in ('dono','gestor','vendedor')),
  aceito boolean not null default false,
  criado_em timestamptz not null default now(),
  unique (empresa_id, email)
);
alter table public.convites enable row level security;

create policy convites_ver on public.convites for select to authenticated
  using (public.meu_papel(empresa_id) = 'dono' or public.sou_admin_clientiva());
create policy convites_criar on public.convites for insert to authenticated
  with check ((public.meu_papel(empresa_id) = 'dono' and papel in ('gestor','vendedor')) or public.sou_admin_clientiva());
create policy convites_apagar on public.convites for delete to authenticated
  using (public.meu_papel(empresa_id) = 'dono' or public.sou_admin_clientiva());
grant select, insert, delete on public.convites to authenticated;

-- Dono gerencia a equipe da própria empresa (menos a si mesmo)
create policy membros_dono_editar on public.membros for update to authenticated
  using (public.meu_papel(empresa_id) = 'dono' and usuario_id <> auth.uid())
  with check (papel in ('gestor','vendedor'));
create policy membros_dono_remover on public.membros for delete to authenticated
  using (public.meu_papel(empresa_id) = 'dono' and usuario_id <> auth.uid());
grant update (papel, nome), delete on public.membros to authenticated;

-- Dono edita nome e logo da empresa (plano e ativa só a administração muda)
create policy empresas_dono_editar on public.empresas for update to authenticated
  using (public.meu_papel(id) = 'dono') with check (public.meu_papel(id) = 'dono');
grant update (nome, logo) on public.empresas to authenticated;

-- Quem se cadastra com e-mail convidado entra na empresa automaticamente
create or replace function public.aceitar_convite()
returns void language plpgsql security definer set search_path = public
as $$
declare v_email text; v_nome text;
begin
  select lower(email), coalesce(raw_user_meta_data->>'nome', split_part(email,'@',1)) into v_email, v_nome
    from auth.users where id = auth.uid();
  if v_email is null then return; end if;
  insert into public.membros (empresa_id, usuario_id, papel, nome)
    select c.empresa_id, auth.uid(), c.papel, v_nome from public.convites c
    where lower(c.email) = v_email and not c.aceito
    on conflict do nothing;
  update public.convites set aceito = true where lower(email) = v_email and not aceito;
end $$;
grant execute on function public.aceitar_convite() to authenticated;

-- Administração da Clientiva
create or replace function public.admin_criar_empresa(p_nome text, p_email_dono text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if not public.sou_admin_clientiva() then raise exception 'Apenas a administração da Clientiva'; end if;
  insert into public.empresas (nome) values (p_nome) returning id into v_id;
  if coalesce(p_email_dono,'') <> '' then
    insert into public.convites (empresa_id, email, papel) values (v_id, lower(trim(p_email_dono)), 'dono');
  end if;
  return v_id;
end $$;

create or replace function public.admin_definir_ativa(p_empresa uuid, p_ativa boolean)
returns void language plpgsql security definer set search_path = public
as $$ begin
  if not public.sou_admin_clientiva() then raise exception 'Apenas a administração da Clientiva'; end if;
  update public.empresas set ativa = p_ativa where id = p_empresa;
end $$;
grant execute on function public.admin_criar_empresa(text, text), public.admin_definir_ativa(uuid, boolean) to authenticated;

-- Empresa desativada perde o acesso também pelas políticas que usam meu_papel()
create or replace function public.meu_papel(p_empresa uuid)
returns text language sql stable security definer set search_path = public
as $$ select m.papel from public.membros m join public.empresas e on e.id = m.empresa_id
       where m.empresa_id = p_empresa and m.usuario_id = auth.uid() and e.ativa $$;
