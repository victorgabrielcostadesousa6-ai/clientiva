// Roda antes de cada página: renova a sessão do login e manda
// quem não está logado para /login.
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          resposta = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, { ...options, httpOnly: true }));
        },
      },
    }
  );

  // getClaims confere a assinatura do login localmente (sem ida ao servidor de login a cada clique) e renova o token quando vence
  const { data: cl } = await supabase.auth.getClaims();
  const claims = cl?.claims;
  const data = { user: claims ? { id: claims.sub as string, app_metadata: (claims.app_metadata ?? {}) as Record<string, unknown> } : null };
  // Se o login ainda carrega o aviso de senha provisória, confere se ele já foi resolvido (troca feita): renova o login em vez de prender a pessoa
  if (data.user && data.user.app_metadata?.trocar_senha === true) {
    const { data: r } = await supabase.auth.refreshSession();
    if (r.user) data.user.app_metadata = (r.user.app_metadata ?? {}) as Record<string, unknown>;
  }
  const caminho = request.nextUrl.pathname;
  const emLogin = caminho.startsWith("/login") || caminho.startsWith("/cadastro");
  const publica = emLogin || caminho.startsWith("/auth/") || caminho === "/termos" || caminho === "/privacidade" || caminho.startsWith("/f/") || caminho.startsWith("/chat/") || caminho === "/widget.js" || caminho === "/api/push" || caminho === "/api/whatsapp" || caminho === "/sw.js" || caminho === "/manifest.webmanifest" || caminho === "/offline.html";

  // Saída automática: 30 minutos sem usar o sistema encerra o login
  const agora = Date.now();
  const ultima = Number(request.cookies.get("clientiva-atividade")?.value ?? 0);
  if (data.user && ultima && agora - ultima > 30 * 60 * 1000) {
    await supabase.auth.signOut();
    const volta = NextResponse.redirect(new URL("/login?expirou=1", request.url));
    request.cookies.getAll().forEach(({ name }) => { if (name.startsWith("sb-")) volta.cookies.delete(name); });
    volta.cookies.delete("clientiva-atividade");
    return volta;
  }
  if (data.user) resposta.cookies.set("clientiva-atividade", String(agora), { path: "/", httpOnly: true, sameSite: "lax", secure: true, maxAge: 60 * 60 * 24 * 30 });

  if (!data.user && !publica) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // Senha provisória: só libera o sistema depois de trocar a senha
  if (data.user && data.user.app_metadata?.trocar_senha === true && !caminho.startsWith("/trocar-senha") && !caminho.startsWith("/auth/")) {
    return NextResponse.redirect(new URL("/trocar-senha", request.url));
  }
  // Quem já tem aplicativo autenticador precisa digitar o código a cada login
  if (data.user && !caminho.startsWith("/mfa") && !caminho.startsWith("/auth/") && !caminho.startsWith("/trocar-senha")) {
    const { data: a } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a && a.currentLevel === "aal1" && a.nextLevel === "aal2") return NextResponse.redirect(new URL("/mfa", request.url));
  }
  if (data.user && emLogin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
