"use client";
import { useEffect, useState } from "react";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

// Botão para instalar a Clientiva como aplicativo. No iPhone mostra o passo a passo (o Safari não tem botão automático).
export function InstalarApp({ className = "" }: { className?: string }) {
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [ios, setIos] = useState(false);
  const [instalado, setInstalado] = useState(true);
  const [ajuda, setAjuda] = useState(false);

  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalado(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const pegar = (e: Event) => { e.preventDefault(); setEvento(e as EventoInstalar); };
    const feito = () => setInstalado(true);
    addEventListener("beforeinstallprompt", pegar);
    addEventListener("appinstalled", feito);
    return () => { removeEventListener("beforeinstallprompt", pegar); removeEventListener("appinstalled", feito); };
  }, []);

  if (instalado || (!evento && !ios)) return null;
  return (
    <div className={className}>
      <button type="button" onClick={async () => { if (evento) { await evento.prompt(); setEvento(null); } else setAjuda((a) => !a); }}
        className="h-9 rounded-[9px] border border-linha bg-white px-4 text-[13px] font-semibold hover:bg-areia">Instalar aplicativo</button>
      {ajuda && <p className="mt-2 max-w-sm text-xs text-suave">No iPhone: toque no botão de compartilhar do Safari e escolha &quot;Adicionar à Tela de Início&quot;.</p>}
    </div>
  );
}
