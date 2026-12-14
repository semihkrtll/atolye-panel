import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { gerekliUyelik } from "@/lib/oturum";
import { fiyatGirdisi } from "@/lib/bicim";
import { urunGuncelle } from "../../actions";
import { UrunFormu } from "../../urun-formu";

export const metadata: Metadata = { title: "Ürünü düzenle" };

export default function UrunDuzenleSayfasi({
  params,
}: PageProps<"/panel/urunler/[id]/duzenle">) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Ürünü düzenle</h1>
      {/* params ve ürün bilgisi istekte belli olur, bu yüzden Suspense içinde. */}
      <Suspense fallback={<p className="text-zinc-500">Ürün yükleniyor…</p>}>
        <DuzenlemeFormu params={params} />
      </Suspense>
    </div>
  );
}

async function DuzenlemeFormu({
  params,
}: {
  params: PageProps<"/panel/urunler/[id]/duzenle">["params"];
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    notFound();
  }

  const { supabase, uyelik } = await gerekliUyelik();
  const { data: urun, error } = await supabase
    .from("products")
    .select("id, name, price, stock, low_stock_threshold")
    .eq("id", id)
    .eq("workshop_id", uyelik.atolyeId)
    .maybeSingle();

  if (error) {
    throw new Error("Ürün yüklenemedi.", { cause: error });
  }
  if (!urun) {
    notFound();
  }

  return (
    <UrunFormu
      eylem={urunGuncelle.bind(null, urun.id)}
      dugmeMetni="Değişiklikleri Kaydet"
      baslangic={{
        ad: urun.name,
        fiyat: fiyatGirdisi(Number(urun.price)),
        stok: String(urun.stock),
        dusukStokSiniri: String(urun.low_stock_threshold),
      }}
    />
  );
}
