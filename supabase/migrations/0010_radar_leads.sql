-- Lote A: radar de leads quentes e frios (regras configuráveis por empresa)
alter table public.empresas
  add column if not exists regras_lead jsonb not null default
  '{"quente":50,"morno":20,"meia_vida_dias":14,"pontos":{"ligacao":15,"reuniao":25,"mensagem":10,"nota":3}}'::jsonb;

grant update (regras_lead) on public.empresas to authenticated;

-- Pontuação = soma dos pontos de cada interação, que perdem metade a cada "meia_vida_dias".
-- security_invoker: cada pessoa só enxerga o que já enxerga nas tabelas (isolamento mantido).
create or replace view public.contatos_radar with (security_invoker = true) as
select
  c.id as contato_id,
  c.empresa_id,
  max(i.data) as ultimo_contato_em,
  coalesce(round(sum(
    coalesce((e.regras_lead->'pontos'->>i.tipo)::numeric, 0)
    * power(0.5, (extract(epoch from (now() - i.data)) / 86400.0)
                 / greatest(coalesce((e.regras_lead->>'meia_vida_dias')::numeric, 14), 1))
  )), 0)::int as pontos,
  case
    when coalesce(sum(
      coalesce((e.regras_lead->'pontos'->>i.tipo)::numeric, 0)
      * power(0.5, (extract(epoch from (now() - i.data)) / 86400.0)
                   / greatest(coalesce((e.regras_lead->>'meia_vida_dias')::numeric, 14), 1))
    ), 0) >= coalesce((e.regras_lead->>'quente')::numeric, 50) then 'quente'
    when coalesce(sum(
      coalesce((e.regras_lead->'pontos'->>i.tipo)::numeric, 0)
      * power(0.5, (extract(epoch from (now() - i.data)) / 86400.0)
                   / greatest(coalesce((e.regras_lead->>'meia_vida_dias')::numeric, 14), 1))
    ), 0) >= coalesce((e.regras_lead->>'morno')::numeric, 20) then 'morno'
    else 'frio'
  end as temperatura
from public.contatos c
join public.empresas e on e.id = c.empresa_id
left join public.interacoes i on i.contato_id = c.id and i.data > now() - interval '120 days'
group by c.id, c.empresa_id, e.regras_lead;

grant select on public.contatos_radar to authenticated;
