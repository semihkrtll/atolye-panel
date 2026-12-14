import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { kullanicininUyeligi } from "@/lib/uyelik";

// Giriş yapmış kullanıcıyı döndürür; giriş yoksa /giris'e yönlendirir.
// React'in cache() fonksiyonu sayesinde aynı istek içinde (ör. düzen ve
// sayfa birlikte çizilirken) Supabase'e yalnızca bir kez sorulur.
export const gerekliOturum = cache(async () => {
  const supabase = await createClient();
  // getUser() oturumu Supabase sunucusuna sorarak doğrular.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/giris");
  }
  return { supabase, user };
});

// Kullanıcıyı ve atölye üyeliğini döndürür; atölyesi yoksa
// /atolye-olustur'a yönlendirir.
export const gerekliUyelik = cache(async () => {
  const { supabase, user } = await gerekliOturum();
  const uyelik = await kullanicininUyeligi(supabase, user.id);

  if (!uyelik) {
    redirect("/atolye-olustur");
  }
  return { supabase, user, uyelik };
});
