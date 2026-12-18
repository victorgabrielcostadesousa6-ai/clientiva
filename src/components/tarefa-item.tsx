import { concluirTarefa, apagarTarefa, adiarTarefa } from "@/app/(app)/tarefas-actions";
import { formatarDataHora } from "@/lib/datas";

type T = { id: string; titulo: string; data_hora: string; concluida: boolean; contato?: string | null };

export function TarefaItem({ t, atrasada }: { t: T; atrasada?: boolean }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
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
      <form action={apagarTarefa.bind(null, t.id)}><button className="text-xs text-grafite/50 underline">apagar</button></form>
    </li>
  );
}
