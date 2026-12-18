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
          lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        },
      },
    }
  );

  const { data } = await supabase.auth.getUser();
  const caminho = request.nextUrl.pathname;
  const emLogin = caminho.startsWith("/login") || caminho.startsWith("/cadastro");
  const publica = emLogin || caminho.startsWith("/auth/") || caminho === "/termos" || caminho === "/privacidade" || caminho.startsWith("/f/") || caminho.startsWith("/chat/") || caminho === "/widget.js" || caminho === "/api/push" || caminho === "/sw.js" || caminho === "/manifest.webmanifest" || caminho === "/offline.html";

  if (!data.user && !publica) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // Senha provisória: só libera o sistema depois de trocar a senha
  if (data.user && data.user.app_metadata?.trocar_senha === true && !caminho.startsWith("/trocar-senha") && !caminho.startsWith("/auth/")) {
    return NextResponse.redirect(new URL("/trocar-senha", request.url));
  }
  if (data.user && emLogin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|ico)$).*)"],
};
