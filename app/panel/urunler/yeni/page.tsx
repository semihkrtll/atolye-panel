import type { Metadata } from "next";
import { urunEkle } from "../actions";
import { UrunFormu } from "../urun-formu";

export const metadata: Metadata = { title: "Yeni ürün" };

export default function YeniUrunSayfasi() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Yeni ürün</h1>
      <UrunFormu eylem={urunEkle} dugmeMetni="Ürünü Ekle" />
    </div>
  );
}
