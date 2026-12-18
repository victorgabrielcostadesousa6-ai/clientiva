export const formatarPrazo = (d: string | null) => {
  if (!d) return "Sem data";
  const [a, m, di] = d.split("-");
  const hoje = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
  return d === hoje ? "Hoje" : `${di}/${m}/${a.slice(2)}`;
};
