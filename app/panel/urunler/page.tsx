import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { gerekliUyelik } from "@/lib/oturum";
import { tlBicimle } from "@/lib/bicim";
import { SilDugmesi } from "./sil-dugmesi";

export const metadata: Metadata = { title: "Ürünler" };

export default function UrunlerSayfasi() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Ürünler</h1>
        <Link
          href="/panel/urunler/yeni"
          className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Yeni ürün
        </Link>
      </div>
      {/* Ürünler her istekte okunur, bu yüzden Suspense içinde. */}
      <Suspense fallback={<p className="text-zinc-500">Ürünler yükleniyor…</p>}>
        <UrunListesi />
      </Suspense>
    </div>
  );
}

type Urun = {
  id: string;
  name: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
};

async function UrunListesi() {
  const { supabase, uyelik } = await gerekliUyelik();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, price, stock, low_stock_threshold")
    .eq("workshop_id", uyelik.atolyeId)
    .order("name", { ascending: true });

  if (error) {
    throw new Error("Ürünler yüklenemedi.", { cause: error });
  }

  const urunler = data as Urun[];

  if (urunler.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
        <p className="font-medium">Henüz ürününüz yok.</p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          İlk ürününüzü ekleyerek başlayın.
        </p>
        <Link
          href="/panel/urunler/yeni"
          className="mt-4 inline-block font-medium underline"
        >
          Ürün ekle
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="bg-zinc-50 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Ad</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Fiyat</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">Stok</th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              <span className="sr-only">İşlemler</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {urunler.map((urun) => {
            const tukendi = urun.stock === 0;
            const azKaldi = urun.stock <= urun.low_stock_threshold;
            return (
              <tr
                key={urun.id}
                className={
                  tukendi
                    ? "bg-red-50 dark:bg-red-950/40"
                    : azKaldi
                      ? "bg-amber-50 dark:bg-amber-950/40"
                      : undefined
                }
              >
                <td className="px-4 py-3 font-medium">{urun.name}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  {tlBicimle(Number(urun.price))}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                  {tukendi ? (
                    <span className="mr-2 inline-block rounded-full bg-red-200 px-2 py-0.5 text-xs font-semibold text-red-900 dark:bg-red-800 dark:text-red-100">
                      Tükendi
                    </span>
                  ) : (
                    azKaldi && (
                      <span className="mr-2 inline-block rounded-full bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-800 dark:text-amber-100">
                        Az kaldı
                      </span>
                    )
                  )}
                  {urun.stock}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                  <Link
                    href={`/panel/urunler/${urun.id}/duzenle`}
                    className="rounded-md px-2 py-1 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    Düzenle
                  </Link>
                  <SilDugmesi id={urun.id} ad={urun.name} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
