// Datas no fuso de Cuiabá (UTC-4, sem horário de verão).
const FUSO = "America/Cuiaba";

export function inicioDeHoje(): Date {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(new Date()); // AAAA-MM-DD
  return new Date(`${d}T00:00:00-04:00`);
}
export function fimDeHoje(): Date {
  return new Date(inicioDeHoje().getTime() + 24 * 3600 * 1000);
}
export function formatarDataHora(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}
// Valor de <input type="datetime-local"> (horário de Cuiabá) -> ISO
export function localParaIso(valor: string): string {
  return new Date(`${valor}:00-04:00`).toISOString();
}
