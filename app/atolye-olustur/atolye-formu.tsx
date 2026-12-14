"use client";

import { useActionState } from "react";
import { atolyeOlustur } from "../actions";

export function AtolyeFormu() {
  const [durum, formEylemi, bekliyor] = useActionState(atolyeOlustur, {});

  return (
    <form action={formEylemi} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Atölye adı
        <input
          name="ad"
          type="text"
          required
          maxLength={100}
          autoComplete="off"
          defaultValue={durum.ad}
          placeholder="Örn. Kil & Sır Seramik"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base font-normal text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300"
        />
      </label>

      {durum.hata && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {durum.hata}
        </p>
      )}

      <button
        type="submit"
        disabled={bekliyor}
        className="mt-2 rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {bekliyor ? "Oluşturuluyor…" : "Atölyeyi Oluştur"}
      </button>
    </form>
  );
}
