-- Lote B: vários funis por empresa + modelos por segmento
create table public.funis (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 60),
  ordem int not null default 1,
  criado_em timestamptz not null default now()
);
create index funis_empresa_idx on public.funis (empresa_id, ordem);
alter table public.funis enable row level security;
create policy funis_ver on public.funis for select to authenticated
  using (empresa_id in (select public.minhas_empresas()));
create policy funis_gerir on public.funis for all to authenticated
  using (public.meu_papel(empresa_id) in ('dono','gestor'))
  with check (public.meu_papel(empresa_id) in ('dono','gestor'));
grant select, insert, update, delete on public.funis to authenticated;

alter table public.etapas_funil add column funil_id uuid references public.funis(id) on delete cascade;

-- Empresas existentes ganham o "Funil principal" com as etapas atuais
insert into public.funis (empresa_id, nome, ordem)
select e.id, 'Funil principal', 1 from public.empresas e
where not exists (select 1 from public.funis f where f.empresa_id = e.id);
update public.etapas_funil x set funil_id = (select f.id from public.funis f where f.empresa_id = x.empresa_id order by f.ordem limit 1)
where x.funil_id is null;
alter table public.etapas_funil alter column funil_id set not null;
create index etapas_funil_idx on public.etapas_funil (funil_id, ordem);

-- A etapa só pode apontar para funil da mesma empresa
create or replace function public.checar_etapa_funil()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if not exists (select 1 from public.funis f where f.id = new.funil_id and f.empresa_id = new.empresa_id) then
    raise exception 'Funil não pertence à empresa';
  end if;
  return new;
end $$;
create trigger etapas_checar_funil before insert or update of funil_id, empresa_id on public.etapas_funil
  for each row execute function public.checar_etapa_funil();

-- Empresa nova: cria o funil principal junto com as etapas padrão
create or replace function public.criar_etapas_padrao()
returns trigger language plpgsql security definer set search_path = public
as $$ declare fid uuid; begin
  insert into public.funis (empresa_id, nome, ordem) values (new.id, 'Funil principal', 1) returning id into fid;
  insert into public.etapas_funil (empresa_id, funil_id, nome, ordem, tipo) values
    (new.id,fid,'Novo lead',1,'aberta'),(new.id,fid,'Em contato',2,'aberta'),
    (new.id,fid,'Proposta enviada',3,'aberta'),(new.id,fid,'Negociação',4,'aberta'),
    (new.id,fid,'Fechado (ganho)',5,'ganho'),(new.id,fid,'Perdido',6,'perdido');
  return new;
end $$;

-- Cria um funil novo a partir de um modelo por segmento (dono/gestor)
create or replace function public.criar_funil_modelo(p_empresa uuid, p_nome text, p_modelo text)
returns uuid language plpgsql security definer set search_path = public
as $$
declare fid uuid; ord int; etapas text[]; i int; ult int;
begin
  if public.meu_papel(p_empresa) not in ('dono','gestor') then raise exception 'Sem permissão'; end if;
  if char_length(trim(coalesce(p_nome,''))) = 0 then raise exception 'Informe o nome do funil'; end if;
  select coalesce(max(ordem),0)+1 into ord from public.funis where empresa_id = p_empresa;
  insert into public.funis (empresa_id, nome, ordem) values (p_empresa, left(trim(p_nome),60), ord) returning id into fid;
  etapas := case p_modelo
    when 'imobiliaria' then array['Novo lead','Visita agendada','Proposta','Documentação','Fechado (ganho)','Perdido']
    when 'clinica' then array['Novo contato','Avaliação agendada','Avaliação feita','Orçamento enviado','Fechado (ganho)','Perdido']
    when 'loja_online' then array['Carrinho abandonado','Em contato','Cupom enviado','Pedido feito (ganho)','Perdido']
    when 'servicos' then array['Novo lead','Reunião','Proposta','Negociação','Contrato (ganho)','Perdido']
    when 'infoproduto' then array['Novo lead','Aquecimento','Oferta enviada','Checkout iniciado','Venda (ganho)','Perdido']
    else array['Novo','Ganho','Perdido'] end;
  for i in 1..array_length(etapas,1) loop
    insert into public.etapas_funil (empresa_id, funil_id, nome, ordem, tipo)
    values (p_empresa, fid, etapas[i], i,
      case when i = array_length(etapas,1) then 'perdido' when etapas[i] ~* '\(ganho\)|^Ganho$' then 'ganho' else 'aberta' end);
  end loop;
  return fid;
end $$;
grant execute on function public.criar_funil_modelo(uuid, text, text) to authenticated;
