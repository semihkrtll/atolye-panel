import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Sunucuda (Server Component, Server Action, Route Handler) kullanılacak istemci.
// Her istek için yeni bir istemci oluşturulmalı; paylaşılmamalı.
export async function createClient() {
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
