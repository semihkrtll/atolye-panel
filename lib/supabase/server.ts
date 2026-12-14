import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";

// Sunucuda (Server Component, Server Action, Route Handler) kullanılacak istemci.
// Her istek için yeni bir istemci oluşturulmalı; paylaşılmamalı.
export async function createClient() {
  // Supabase, oturumun süresini kontrol ederken Date.now() okur.
  // Cache Components + Partial Prefetching açıkken cookies() ön-render
  // (prefetch) sırasında da çözülebildiği için bu okuma ön-render'a sızar
  // ve "unstable value Date.now()" hatası verir. io(), ön-render'ı burada
  // durdurur: sonrası yalnızca gerçek istekte çalışır. Gerçek isteklerde,
  // Server Action'larda ve "use cache" içinde hemen çözülür, yani
  // davranışı başka hiçbir yerde değiştirmez.
  // Ayrıntı: node_modules/next/dist/docs/app/api-reference/functions/io.md
  await io();

  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Server Component içinden çerez yazılamaz. Sorun değil:
            // oturum tazeleme işini proxy.ts üstleniyor.
          }
        },
      },
    },
  );
}
