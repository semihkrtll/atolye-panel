import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Her istekte çalışır: süresi dolmak üzere olan oturumu tazeler ve
// yeni çerezleri hem isteğe hem de yanıta yazar.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Bu satır ile createServerClient arasına başka kod koymayın:
  // oturumun tazelenmesini sağlayan çağrı budur.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  // Giriş yapmamış kişiyi korunan sayfalardan /giris'e yönlendir.
  const korunanYollar = ["/panel", "/atolye-olustur"];
  const korunanSayfa = korunanYollar.some((yol) =>
    request.nextUrl.pathname.startsWith(yol),
  );
  if (!user && korunanSayfa) {
    const url = request.nextUrl.clone();
    url.pathname = "/giris";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}
