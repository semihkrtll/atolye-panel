"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { kullanicininUyeligi } from "@/lib/uyelik";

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
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: sifre,
  });

  if (error) {
    return { hata: hataMesaji(error.code), email };
  }

  // Hiçbir atölyenin üyesi değilse önce atölye oluşturmaya gönder.
  const uyelik = await kullanicininUyeligi(supabase, data.user.id);
  redirect(uyelik ? "/panel" : "/atolye-olustur");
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

  // Oturum oluştuysa (e-posta doğrulaması kapalı) yeni kullanıcının henüz
  // atölyesi olamayacağı için doğrudan atölye oluşturmaya git.
  if (data.session) {
    redirect("/atolye-olustur");
  }

  return {
    mesaj:
      "Kayıt başarılı! Hesabınızı etkinleştirmek için e-postanıza gelen bağlantıya tıklayın, ardından giriş yapın.",
  };
}

export type AtolyeFormDurumu = {
  hata?: string;
  ad?: string;
};

// create_workshop fonksiyonunun Postgres hata kodlarını Türkçeye çevirir.
function atolyeHataMesaji(kod?: string): string {
  switch (kod) {
    case "42501": // giriş yok / yetki yok
      return "Atölye oluşturmak için giriş yapmalısınız.";
    case "22023": // boş ad
      return "Atölye adı boş olamaz.";
    case "23514": // tablo kuralı: ad 1-100 karakter
      return "Atölye adı en fazla 100 karakter olabilir.";
    default:
      return "Atölye oluşturulamadı. Lütfen tekrar deneyin.";
  }
}

export async function atolyeOlustur(
  _onceki: AtolyeFormDurumu,
  formData: FormData,
): Promise<AtolyeFormDurumu> {
  const ad = String(formData.get("ad") ?? "").trim();

  if (!ad) {
    return { hata: "Atölye adı boş olamaz.", ad };
  }
  if (ad.length > 100) {
    return { hata: "Atölye adı en fazla 100 karakter olabilir.", ad };
  }

  const supabase = await createClient();

  // Server Action'lar da birer giriş kapısıdır: oturumu burada da doğrula.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/giris");
  }

  // Zaten bir atölyesi varsa yenisini oluşturma, panele gönder.
  // (Sayfadaki yönlendirme atlatılıp form doğrudan gönderilirse diye.)
  if (await kullanicininUyeligi(supabase, user.id)) {
    redirect("/panel");
  }

  const { error } = await supabase.rpc("create_workshop", { name: ad });
  if (error) {
    return { hata: atolyeHataMesaji(error.code), ad };
  }

  redirect("/panel");
}

export async function cikisYap() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
