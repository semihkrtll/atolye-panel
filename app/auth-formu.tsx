"use client";

import { useActionState } from "react";
import type { FormDurumu } from "./actions";

type Props = {
  eylem: (onceki: FormDurumu, formData: FormData) => Promise<FormDurumu>;
  dugmeMetni: string;
  bekleniyorMetni: string;
  sifreOtomatik: "current-password" | "new-password";
};

// Giriş ve kayıt sayfalarının ortak formu.
export function AuthFormu({
  eylem,
  dugmeMetni,
  bekleniyorMetni,
  sifreOtomatik,
}: Props) {
  const [durum, formEylemi, bekliyor] = useActionState(eylem, {});

  return (
    <form action={formEylemi} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        E-posta
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={durum.email}
          placeholder="ornek@eposta.com"
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base font-normal text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-300"
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Şifre
        <input
          name="sifre"
          type="password"
          required
          minLength={6}
          autoComplete={sifreOtomatik}
          placeholder="En az 6 karakter"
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
      {durum.mesaj && (
        <p
          role="status"
          className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800 dark:bg-green-950 dark:text-green-300"
        >
          {durum.mesaj}
        </p>
      )}

      <button
        type="submit"
        disabled={bekliyor}
        className="mt-2 rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
      >
        {bekliyor ? bekleniyorMetni : dugmeMetni}
      </button>
    </form>
  );
}
