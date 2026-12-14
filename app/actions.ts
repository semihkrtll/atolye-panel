"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type FormDurumu = {
  hata?: string;
  mesaj?: string;
  email?: string;
};

// Supabase'in İngilizce hata kodlarını Türkçe mesajlara çevirir.
function hataMesaji(kod?: string): string {
  switch (kod) {
    case "invalid_credentials":
      return "E-posta veya şifre hatalı.";
    case "email_not_confirmed":
      return "E-posta adresiniz henüz doğrulanmamış. Gelen kutunuzu kontrol edin.";
    case "user_already_exists":
    case "email_exists":
      return "Bu e-posta adresiyle zaten bir hesap var.";
    case "weak_password":
      return "Şifre çok zayıf. En az 6 karakterli, daha güçlü bir şifre seçin.";
    case "email_address_invalid":
      return "Geçerli bir e-posta adresi girin.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Çok fazla deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin.";
    case "signup_disabled":
      return "Yeni kayıtlar şu anda kapalı.";
    default:
      return "Bir hata oluştu. Lütfen tekrar deneyin.";
  }
}

function formuOku(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const sifre = String(formData.get("sifre") ?? "");
  return { email, sifre };
}

export async function girisYap(
  _onceki: FormDurumu,
  formData: FormData,
): Promise<FormDurumu> {
  const { email, sifre } = formuOku(formData);

  if (!email || !sifre) {
    return { hata: "E-posta ve şifre alanları zorunludur.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: sifre,
  });

  if (error) {
    return { hata: hataMesaji(error.code), email };
  }

  redirect("/panel");
}

export async function kayitOl(
  _onceki: FormDurumu,
  formData: FormData,
): Promise<FormDurumu> {
  const { email, sifre } = formuOku(formData);

  if (!email || !sifre) {
    return { hata: "E-posta ve şifre alanları zorunludur.", email };
  }
  if (sifre.length < 6) {
    return { hata: "Şifre en az 6 karakter olmalıdır.", email };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: sifre,
  });

  if (error) {
    return { hata: hataMesaji(error.code), email };
  }

  // E-posta doğrulaması açıkken, kayıtlı bir adres için Supabase hata vermez
  // ama "identities" listesini boş döndürür.
  if (data.user && data.user.identities?.length === 0) {
    return { hata: hataMesaji("user_already_exists"), email };
  }

  // Oturum oluştuysa (e-posta doğrulaması kapalı) doğrudan panele git.
  if (data.session) {
    redirect("/panel");
  }

  return {
    mesaj:
      "Kayıt başarılı! Hesabınızı etkinleştirmek için e-postanıza gelen bağlantıya tıklayın, ardından giriş yapın.",
  };
}

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
