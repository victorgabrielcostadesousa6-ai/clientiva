// Logos da Clientiva: o dono escolhe uma em Configurações (fica salva na empresa).
export const LOGOS = [
  { id: "original", nome: "Original" },
  { id: "orbita", nome: "Órbita" },
  { id: "estrela", nome: "Estrela" },
  { id: "elo", nome: "Elo" },
] as const;

const svg = (corpo: string, fonte: string, peso: number, tam: number, esp: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 238 62" role="img" aria-label="Clientiva">${corpo}<text x="64" y="46" font-family="${fonte}" font-weight="${peso}" font-size="${tam}" letter-spacing="${esp}" fill="#fff4e2">Clientiva</text></svg>`;

const MARCAS: Record<string, string> = {
  orbita: svg('<g transform="translate(2 5)"><g fill="none" stroke="#dc849b" stroke-width="5.2" stroke-linecap="round"><path d="M42 11A21 21 0 1 0 42 41"/><path d="M36 17A12.5 12.5 0 1 0 36 35"/></g><circle cx="42" cy="26" r="4.6" fill="#fff4e2"/></g>', "system-ui,Segoe UI,sans-serif", 700, 43, -2),
  estrela: svg('<g transform="translate(2 5)"><path fill="#dc849b" d="M43 3v16h-2C39 10 34 5 27 5 17 5 14 16 14 26s4 21 14 21c7 0 13-5 16-13h2C44 44 37 50 26 50 12 50 2 41 2 26 2 12 12 2 26 2c9 0 13 6 15 1Z"/><path fill="#fff4e2" d="M33 14Q34 25 45 26Q34 27 33 38Q32 27 21 26Q32 25 33 14"/></g>', "Georgia,serif", 400, 44, -2),
  elo: svg('<g transform="translate(2 5)"><path fill="#dc849b" d="M26 24H14A12 12 0 0 1 14 0Q26 0 26 12ZM26 28H14A12 12 0 0 0 14 52Q26 52 26 40Z"/><path fill="#fff4e2" d="M30 24V12Q30 0 42 0H54V12Q54 24 42 24ZM30 28h12q12 0 12 12v12H42Q30 52 30 40Z"/></g>', "Arial,sans-serif", 700, 41, -1.8),
};

export function Logo({ tipo, className = "h-9" }: { tipo?: string | null; className?: string }) {
  const marca = tipo ? MARCAS[tipo] : undefined;
  if (marca) return <span className={`block ${className} [&>svg]:h-full [&>svg]:w-auto`} dangerouslySetInnerHTML={{ __html: marca }} />;
  return (
    <span className="flex items-center gap-2 text-[25px] font-bold tracking-tight">
      <svg viewBox="0 0 36 36" className="h-8 w-8"><path fill="#c97892" d="M34 10A17 17 0 1 0 34 26L26 22A8 8 0 1 1 26 14Z" /><path fill="#ddb4bf" d="M18 13 28 18 18 23 13 18Z" /></svg>
      Clientiva
    </span>
  );
}
