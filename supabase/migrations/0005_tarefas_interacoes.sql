-- Clientiva · Fase 4 · Tarefas e histórico de interações
create table public.tarefas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  contato_id uuid references public.contatos(id) on delete cascade,
  negocio_id uuid references public.negocios(id) on delete cascade,
  titulo text not null,
  data_hora timestamptz not null,
  concluida boolean not null default false,
  responsavel_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);
create index tarefas_resp_idx on public.tarefas (empresa_id, responsavel_id, concluida, data_hora);

create table public.interacoes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  contato_id uuid not null references public.contatos(id) on delete cascade,
  tipo text not null check (tipo in ('ligacao','mensagem','reuniao','nota')),
  descricao text not null,
  data timestamptz not null default now(),
  autor_id uuid references auth.users(id) on delete set null
);
create index interacoes_contato_idx on public.interacoes (contato_id, data desc);

alter table public.tarefas enable row level security;
alter table public.interacoes enable row level security;

create policy tarefas_ver on public.tarefas for select to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')
         or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()));
create policy tarefas_criar on public.tarefas for insert to authenticated
  with check (public.meu_papel(empresa_id) is not null
              and (public.meu_papel(empresa_id) in ('dono','gestor') or responsavel_id = auth.uid()));
create policy tarefas_editar on public.tarefas for update to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor')
         or (public.meu_papel(empresa_id) = 'vendedor' and responsavel_id = auth.uid()))
  with check (public.meu_papel(empresa_id) is not null);
create policy tarefas_apagar on public.tarefas for delete to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor') or responsavel_id = auth.uid());

-- Interações: visíveis para quem enxerga o contato (o RLS de contatos vale dentro do exists)
create policy interacoes_ver on public.interacoes for select to authenticated
  using (exists (select 1 from public.contatos c where c.id = contato_id));
create policy interacoes_criar on public.interacoes for insert to authenticated
  with check (autor_id = auth.uid() and exists (select 1 from public.contatos c where c.id = contato_id and c.empresa_id = empresa_id));
create policy interacoes_apagar on public.interacoes for delete to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor') or autor_id = auth.uid());

grant select, insert, update, delete on public.tarefas, public.interacoes to authenticated;

-- Tarefa/interação só pode ligar a contato/negócio da mesma empresa
create or replace function public.checar_mesma_empresa_2()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if new.contato_id is not null and not exists (select 1 from public.contatos where id = new.contato_id and empresa_id = new.empresa_id) then
    raise exception 'Contato de outra empresa'; end if;
  if tg_table_name = 'tarefas' then
    if new.negocio_id is not null and not exists (select 1 from public.negocios where id = new.negocio_id and empresa_id = new.empresa_id) then
      raise exception 'Negócio de outra empresa'; end if;
  end if;
  return new;
end $$;
create trigger tarefas_mesma_empresa before insert or update on public.tarefas for each row execute function public.checar_mesma_empresa_2();
create trigger interacoes_mesma_empresa before insert or update on public.interacoes for each row execute function public.checar_mesma_empresa_2();
