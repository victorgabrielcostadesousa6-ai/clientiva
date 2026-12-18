// Aparece na hora ao trocar de página, enquanto os dados chegam (o menu e o cabeçalho continuam no lugar)
export default function Carregando() {
  return (
    <div className="space-y-4 p-1" aria-busy="true" aria-label="Carregando">
      <div className="h-7 w-48 animate-pulse rounded-lg bg-champanhe/20" />
      <div className="h-4 w-72 animate-pulse rounded bg-champanhe/10" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 animate-pulse rounded-2xl bg-champanhe/10" />
        <div className="h-28 animate-pulse rounded-2xl bg-champanhe/10" />
        <div className="hidden h-28 animate-pulse rounded-2xl bg-champanhe/10 lg:block" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-champanhe/10" />
    </div>
  );
}
