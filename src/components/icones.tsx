// Ícones de traço usados no menu e nas telas
const caminhos: Record<string, string> = {
  hoje: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16M9 15l2 2 4-4",
  contatos: "M15 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M13 7a4 4 0 11-8 0 4 4 0 018 0M17 4a4 4 0 010 7m0 3q5 0 5 6",
  funil: "M3 4h18v2l-7 8v5l-4 2v-7L3 6z",
  painel: "M3 3v18h18M8 16v-5m5 5V5m5 11V8",
  financeiro: "M12 2v20m5-15c0-5-10-5-10 0s10 4 10 10-10 5-10 0",
  config: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 11-4 0 2 2 0 014 0M17 17a2 2 0 11-4 0 2 2 0 014 0",
  admin: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  busca: "M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6",
  setasDuplas: "M11 7l-5 5 5 5M18 7l-5 5 5 5",
  painelLado: "M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16",
  sino: "M4 17h16l-2-4V9a6 6 0 10-12 0v4zM10 20q2 3 4 0",
  baixo: "M7 10l5 5 5-5",
  direita: "M10 7l5 5-5 5",
  mais: "M5 12h14M12 5v14",
  quadro: "M3 4h18v16H3z M9 4v16M15 4v16",
  lista: "M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3",
  baixar: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  calendario: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M8 3v4m8-4v4M3 10h18",
  pasta: "M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 12v3",
  alvo: "M21 12a9 9 0 11-9-9m5 9a5 5 0 11-5-5m0 5 6-6m-1 1V4l3-3v3h3l-3 3z",
  trofeu: "M8 3h8v7a4 4 0 01-8 0zM8 5H4q0 7 5 7m7-7h4q0 7-5 7M12 14v6m-4 1h8",
  lua: "M21 13A9 9 0 1111 3a7 7 0 0010 10z",
  sol: "M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2m0 18v2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M1 12h2m18 0h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  ajuda: "M21 12a9 9 0 11-18 0 9 9 0 0118 0M9 9a3 3 0 115 2l-2 2v1m0 3h.1",
  empresa: "M5 21V3h12v18M2 21h20M9 7h.1m4 0h.1M9 11h.1m4 0h.1M9 15h.1m4 0h.1",
};
export function Icone({ nome, className = "h-[18px] w-[18px]" }: { nome: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={caminhos[nome]} />
    </svg>
  );
}
