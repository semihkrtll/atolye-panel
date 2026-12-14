"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import {
  formDegerleri,
  urunuDogrula,
  type AlanHatalari,
  type UrunAlani,
} from "@/lib/urun-sema";
import type { UrunFormDurumu } from "./actions";

type Props = {
  eylem: (onceki: UrunFormDurumu, formData: FormData) => Promise<UrunFormDurumu>;
  baslangic?: Record<UrunAlani, string>;
  dugmeMetni: string;
};

const BOS: Record<UrunAlani, string> = {
  ad: "",
  fiyat: "",
  stok: "0",
  dusukStokSiniri: "3",
};

const girdiSinifi =
  "w-full rounded-lg border bg-white px-3 py-2.5 text-base font-normal text-zinc-900 outline-none focus:border-zinc-900 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300";

export function UrunFormu({ eylem, baslangic = BOS, dugmeMetni }: Props) {
  const [durum, formEylemi, bekliyor] = useActionState(eylem, {});
  // Tarayıcıdaki doğrulamanın hataları (gönderimden önce).
  const [istemciHatalari, setIstemciHatalari] = useState<AlanHatalari | null>(
    null,
  );

  const hatalar = istemciHatalari ?? durum.alanHatalari ?? {};
  const degerler = durum.degerler ?? baslangic;

  // Form sunucuya gitmeden önce aynı Zod kurallarıyla kontrol edilir.
  // Hata varsa gönderim durdurulur; sunucu yine de ayrıca kontrol eder.
  function gondermedenOnce(e: FormEvent<HTMLFormElement>) {
    const sonuc = urunuDogrula(formDegerleri(new FormData(e.currentTarget)));
    if (!sonuc.basarili) {
      e.preventDefault();
      setIstemciHatalari(sonuc.alanHatalari);
    } else {
      setIstemciHatalari(null);
    }
  }

  function alan(
    ad: UrunAlani,
    etiket: string,
    ekstra: React.InputHTMLAttributes<HTMLInputElement>,
    ipucu?: string,
  ) {
    const hata = hatalar[ad];
    return (
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {etiket}
        <input
          name={ad}
          defaultValue={degerler[ad]}
          aria-invalid={hata ? true : undefined}
          aria-describedby={hata ? `${ad}-hata` : undefined}
          className={`${girdiSinifi} ${
            hata
              ? "border-red-500 dark:border-red-500"
              : "border-zinc-300 dark:border-zinc-700"
          }`}
          {...ekstra}
        />
        {hata ? (
          <span id={`${ad}-hata`} className="text-sm font-normal text-red-600 dark:text-red-400">
            {hata}
          </span>
        ) : (
          ipucu && (
            <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
              {ipucu}
            </span>
          )
        )}
      </label>
    );
  }

  return (
    <form
      action={formEylemi}
      onSubmit={gondermedenOnce}
      noValidate
      className="flex max-w-md flex-col gap-4"
    >
      {alan("ad", "Ürün adı", { type: "text", maxLength: 200, autoComplete: "off" })}
      {alan(
        "fiyat",
        "Fiyat (₺)",
        { type: "text", inputMode: "decimal", placeholder: "149,90" },
        "Kuruşları virgülle yazın, örn. 1249,90",
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {alan("stok", "Stok", { type: "number", inputMode: "numeric", min: 0, step: 1 })}
        {alan(
          "dusukStokSiniri",
          "Düşük stok sınırı",
          { type: "number", inputMode: "numeric", min: 0, step: 1 },
          "Stok bu sayıya inince uyarı gösterilir.",
        )}
      </div>

      {durum.hata && !istemciHatalari && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {durum.hata}
        </p>
      )}

      <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row">
        <Link
          href="/panel/urunler"
          className="rounded-lg border border-zinc-300 px-4 py-2.5 text-center font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Vazgeç
        </Link>
        <button
          type="submit"
          disabled={bekliyor}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          {bekliyor ? "Kaydediliyor…" : dugmeMetni}
        </button>
      </div>
    </form>
  );
}
