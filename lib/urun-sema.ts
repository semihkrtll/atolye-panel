import { z } from "zod";

// Bu dosya hem tarayıcıda (form gönderilmeden önce) hem sunucuda
// (Server Action içinde) kullanılır: kurallar tek yerde tanımlı.

export const URUN_ALANLARI = ["ad", "fiyat", "stok", "dusukStokSiniri"] as const;
export type UrunAlani = (typeof URUN_ALANLARI)[number];

// "1.249,90", "1249,90", "1249.90", "1249 ₺" gibi yazımları "1249.90"ye çevirir.
function fiyatiNormalize(deger: string): string {
  let s = deger.trim().replace(/[\s₺]/g, "");
  if (s.includes(",")) {
    s = s.replace(/\./g, "").replace(",", ".");
  }
  return s;
}

const fiyat = z
  .string()
  .transform(fiyatiNormalize)
  .refine((s) => s.length > 0, "Fiyat boş olamaz.")
  .refine((s) => !s.startsWith("-"), "Fiyat negatif olamaz.")
  .refine(
    (s) => /^\d+(\.\d{1,2})?$/.test(s),
    "Geçerli bir fiyat girin (örn. 149,90). En fazla 2 kuruş hanesi olabilir.",
  )
  .transform(Number)
  .refine((n) => n <= 9_999_999_999.99, "Fiyat çok büyük.");

function tamSayi(alanAdi: string) {
  return z
    .string()
    .trim()
    .refine((s) => s.length > 0, `${alanAdi} boş olamaz.`)
    .refine((s) => !s.startsWith("-"), `${alanAdi} negatif olamaz.`)
    .refine((s) => /^\d+$/.test(s), `${alanAdi} tam sayı olmalıdır.`)
    .transform(Number)
    .refine((n) => n <= 1_000_000, `${alanAdi} en fazla 1.000.000 olabilir.`);
}

export const urunSemasi = z.object({
  ad: z
    .string()
    .trim()
    .min(1, "Ürün adı boş olamaz.")
    .max(200, "Ürün adı en fazla 200 karakter olabilir."),
  fiyat,
  stok: tamSayi("Stok"),
  dusukStokSiniri: tamSayi("Düşük stok sınırı"),
});

export type UrunGirdisi = z.output<typeof urunSemasi>;
export type AlanHatalari = Partial<Record<UrunAlani, string>>;

// FormData'daki alanları düz metin olarak okur.
export function formDegerleri(formData: FormData): Record<UrunAlani, string> {
  const oku = (alan: UrunAlani) => String(formData.get(alan) ?? "");
  return {
    ad: oku("ad"),
    fiyat: oku("fiyat"),
    stok: oku("stok"),
    dusukStokSiniri: oku("dusukStokSiniri"),
  };
}

// Doğrular: başarılıysa veriyi, değilse alan başına ilk hata mesajını döndürür.
export function urunuDogrula(
  degerler: Record<UrunAlani, string>,
):
  | { basarili: true; veri: UrunGirdisi }
  | { basarili: false; alanHatalari: AlanHatalari } {
  const sonuc = urunSemasi.safeParse(degerler);
  if (sonuc.success) {
    return { basarili: true, veri: sonuc.data };
  }
  const { fieldErrors } = z.flattenError(sonuc.error);
  const alanHatalari: AlanHatalari = {};
  for (const alan of URUN_ALANLARI) {
    const ilk = fieldErrors[alan]?.[0];
    if (ilk) alanHatalari[alan] = ilk;
  }
  return { basarili: false, alanHatalari };
}
