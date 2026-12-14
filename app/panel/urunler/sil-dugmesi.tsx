"use client";

import { useActionState, type FormEvent } from "react";
import { urunSil } from "./actions";

export function SilDugmesi({ id, ad }: { id: string; ad: string }) {
  const [durum, formEylemi, bekliyor] = useActionState(urunSil, {});

  // Silmeden önce onay iste; vazgeçilirse form gönderilmez.
  function onayla(e: FormEvent<HTMLFormElement>) {
    if (!window.confirm(`"${ad}" ürününü silmek istediğinize emin misiniz?`)) {
      e.preventDefault();
    }
  }

  return (
    <form action={formEylemi} onSubmit={onayla} className="inline">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={bekliyor}
        className="rounded-md px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60 dark:text-red-400 dark:hover:bg-red-950"
      >
        {bekliyor ? "Siliniyor…" : "Sil"}
      </button>
      {durum.hata && (
        <p
          role="alert"
          className="mt-1 max-w-56 whitespace-normal text-left text-xs text-red-700 dark:text-red-400"
        >
          {durum.hata}
        </p>
      )}
    </form>
  );
}
