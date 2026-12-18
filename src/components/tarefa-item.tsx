import { concluirTarefa, apagarTarefa, adiarTarefa, adicionarItem, alternarItem, removerItem, iniciarTimer, pararTimer } from "@/app/(app)/tarefas-actions";
import { formatarDataHora } from "@/lib/datas";

type T = { id: string; titulo: string; data_hora: string; concluida: boolean; contato?: string | null; checklist?: { t: string; ok: boolean }[]; tempo_segundos?: number; timer_inicio?: string | null };
const duracao = (s: number) => { const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

export function TarefaItem({ t, atrasada }: { t: T; atrasada?: boolean }) {
  return (
    <li className="px-4 py-3">
    <div className="flex items-center gap-3">
      <form action={concluirTarefa.bind(null, t.id, !t.concluida)}>
        <button aria-label="Concluir" className={`h-5 w-5 rounded-full border-2 ${t.concluida ? "border-salvia bg-salvia" : "border-champanhe"}`} />
      </form>
      <div className="flex-1">
        <p className={`text-sm ${t.concluida ? "text-grafite/50 line-through" : ""}`}>{t.titulo}</p>
        <p className={`text-xs ${atrasada ? "text-red-800/80" : "text-grafite/70"}`}>
          {formatarDataHora(t.data_hora)}{t.contato ? ` · ${t.contato}` : ""}
        </p>
      </div>
      {!t.concluida && <form action={adiarTarefa.bind(null, t.id, 1)}><button title="Adiar para amanhã" className="text-xs text-bronze underline">+1 dia</button></form>}
      {!t.concluida && <form action={adiarTarefa.bind(null, t.id, 7)}><button title="Adiar uma semana" className="text-xs text-bronze underline">+1 semana</button></form>}
      {!t.concluida && t.timer_inicio === undefined ? null : !t.concluida && (t.timer_inicio
        ? <form action={pararTimer.bind(null, t.id)}><button title="Parar o cronômetro" className="rounded-md bg-[#f3e0e5] px-2 py-0.5 text-xs font-semibold text-bronze">● parar</button></form>
        : <form action={iniciarTimer.bind(null, t.id)}><button title="Cronometrar o tempo gasto" className="text-xs text-bronze underline">cronometrar</button></form>)}
      <form action={apagarTarefa.bind(null, t.id)}><button className="text-xs text-grafite/50 underline">apagar</button></form>
    </div>
    {(t.checklist || t.tempo_segundos) && (
      <div className="ml-8 mt-2 text-xs">
        {(t.tempo_segundos ?? 0) > 0 && <p className="mb-1 text-suave">Tempo gasto: {duracao(t.tempo_segundos ?? 0)}{t.timer_inicio ? " (cronômetro ligado)" : ""}</p>}
        {t.checklist?.map((it, i) => (
          <div key={i} className="flex items-center gap-2 py-0.5">
            <form action={alternarItem.bind(null, t.id, i)}><button className={`h-4 w-4 rounded border ${it.ok ? "border-salvia bg-salvia" : "border-champanhe"}`} aria-label="Marcar item" /></form>
            <span className={it.ok ? "text-suave line-through" : ""}>{it.t}</span>
            <form action={removerItem.bind(null, t.id, i)}><button className="text-suave" aria-label="Remover item">×</button></form>
          </div>
        ))}
        {!t.concluida && (
          <form action={adicionarItem.bind(null, t.id)} className="mt-1 flex gap-2">
            <input name="item" placeholder="Novo item do checklist" maxLength={120} className="h-7 w-56 rounded-md border border-linha bg-white px-2 text-xs" />
            <button className="text-bronze underline">adicionar</button>
          </form>
        )}
      </div>
    )}
    </li>
  );
}
