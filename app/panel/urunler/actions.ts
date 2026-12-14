"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { z } from "zod";
import { gerekliUyelik } from "@/lib/oturum";
import {
  formDegerleri,
  urunuDogrula,
  type AlanHatalari,
  type UrunAlani,
} from "@/lib/urun-sema";

export type UrunFormDurumu = {
  hata?: string;
  alanHatalari?: AlanHatalari;
  degerler?: Record<UrunAlani, string>;
};

export type SilDurumu = { hata?: string };

// Postgres hata kodlarını Türkçe mesajlara çevirir.
function veritabaniHatasi(kod?: string): string {
  switch (kod) {
    case "23503": // yabancı anahtar: ürün bir siparişte geçiyor
      return "Bu ürün en az bir siparişte geçtiği için silinemez. Geçmiş siparişler bozulmasın diye siparişte kullanılmış ürünler silinemiyor.";
    case "23514": // tablo kuralı (check constraint)
      return "Girilen değerlerden biri geçersiz. Lütfen kontrol edin.";
    case "42501": // yetki yok
      return "Bu işlem için yetkiniz yok.";
    default:
      return "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
  }
}

const idSemasi = z.uuid();

export async function urunEkle(
  _onceki: UrunFormDurumu,
  formData: FormData,
): Promise<UrunFormDurumu> {
  const degerler = formDegerleri(formData);
  const dogrulama = urunuDogrula(degerler);
  if (!dogrulama.basarili) {
    return { alanHatalari: dogrulama.alanHatalari, degerler };
  }

  // workshop_id formdan değil, kullanıcının üyeliğinden alınır.
  const { supabase, uyelik } = await gerekliUyelik();
  const { ad, fiyat, stok, dusukStokSiniri } = dogrulama.veri;

  const { error } = await supabase.from("products").insert({
    workshop_id: uyelik.atolyeId,
    name: ad,
    price: fiyat,
    stock: stok,
    low_stock_threshold: dusukStokSiniri,
  });
  if (error) {
    return { hata: veritabaniHatasi(error.code), degerler };
  }

  redirect("/panel/urunler");
}

export async function urunGuncelle(
  id: string,
  _onceki: UrunFormDurumu,
  formData: FormData,
): Promise<UrunFormDurumu> {
  const degerler = formDegerleri(formData);
  if (!idSemasi.safeParse(id).success) {
    return { hata: "Ürün bulunamadı.", degerler };
  }
  const dogrulama = urunuDogrula(degerler);
  if (!dogrulama.basarili) {
    return { alanHatalari: dogrulama.alanHatalari, degerler };
  }

  const { supabase, uyelik } = await gerekliUyelik();
  const { ad, fiyat, stok, dusukStokSiniri } = dogrulama.veri;

  const { data, error } = await supabase
    .from("products")
    .update({
      name: ad,
      price: fiyat,
      stock: stok,
      low_stock_threshold: dusukStokSiniri,
    })
    .eq("id", id)
    .eq("workshop_id", uyelik.atolyeId)
    .select("id");
  if (error) {
    return { hata: veritabaniHatasi(error.code), degerler };
  }
  if (data.length === 0) {
    return { hata: "Ürün bulunamadı ya da silinmiş olabilir.", degerler };
  }

  redirect("/panel/urunler");
}

export async function urunSil(
  _onceki: SilDurumu,
  formData: FormData,
): Promise<SilDurumu> {
  const id = String(formData.get("id") ?? "");
  if (!idSemasi.safeParse(id).success) {
    return { hata: "Ürün bulunamadı." };
  }

  const { supabase, uyelik } = await gerekliUyelik();
  const { data, error } = await supabase
    .from("products")
    .delete()
    .eq("id", id)
    .eq("workshop_id", uyelik.atolyeId)
    .select("id");
  if (error) {
    return { hata: veritabaniHatasi(error.code) };
  }
  if (data.length === 0) {
    return { hata: "Ürün bulunamadı ya da zaten silinmiş." };
  }

  // Listeyi yeniden çiz: silinen satır kaybolsun.
  refresh();
  return {};
}
