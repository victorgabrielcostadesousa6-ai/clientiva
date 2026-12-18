"use client";
import { useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

const botao = "w-full rounded-lg bg-champanhe py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60";

// Segundo fator interno do app: biometria, PIN ou chave de segurança do próprio aparelho (WebAuthn)
export function ChaveAparelho({ modo, fatorId }: { modo: "cadastrar" | "entrar"; fatorId?: string }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  async function iniciar() {
    setOcupado(true);
    setErro("");
    try {
      const supabase = criarClienteNavegador();
      const r =
        modo === "cadastrar"
          ? await supabase.auth.mfa.webauthn.register(
              { friendlyName: "Aparelho " + new Date().toLocaleDateString("pt-BR"), webauthn: {} },
              { authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" } } as never,
            )
          : await supabase.auth.mfa.webauthn.authenticate({ factorId: fatorId!, webauthn: {} }, { userVerification: "required" } as never);
      if (r.error) throw r.error;
      window.location.replace("/");
    } catch (e) {
      const msg = String((e as { message?: string })?.message ?? "");
      setErro(/cancel|abort|NotAllowed|timed out/i.test(msg) ? "Confirmação cancelada. Tente de novo." : "Não foi possível usar a chave deste aparelho. Tente de novo ou use o aplicativo autenticador.");
      setOcupado(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={iniciar} disabled={ocupado} className={botao}>
        {ocupado ? "Aguardando o aparelho..." : modo === "cadastrar" ? "Ativar com biometria ou PIN deste aparelho" : "Confirmar com biometria ou PIN"}
      </button>
      {erro && <p className="mt-3 text-sm text-red-800/80">{erro}</p>}
    </div>
  );
}
