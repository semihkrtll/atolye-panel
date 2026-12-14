import type { Metadata } from "next";
import { Suspense } from "react";
import { gerekliUyelik } from "@/lib/oturum";

export const metadata: Metadata = { title: "Özet" };

export default function OzetSayfasi() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Özet</h1>
      {/* Oturum bilgisi her istekte okunur, bu yüzden Suspense içinde. */}
      <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
        <KullaniciBilgisi />
      </Suspense>
    </div>
  );
}

async function KullaniciBilgisi() {
  const { user, uyelik } = await gerekliUyelik();

  return (
    <div className="flex max-w-md flex-col gap-6">
      <p className="text-zinc-700 dark:text-zinc-300">
        Hoş geldiniz,
        <br />
        <span className="break-all font-medium text-zinc-900 dark:text-zinc-100">
          {user.email}
        </span>
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-zinc-50 p-4 text-sm dark:bg-zinc-900">
        <dt className="text-zinc-500 dark:text-zinc-400">Atölye</dt>
        <dd className="break-words font-medium">{uyelik.atolyeAdi}</dd>
        <dt className="text-zinc-500 dark:text-zinc-400">Rolünüz</dt>
        <dd className="font-medium">
          {uyelik.rol === "owner" ? "Sahip" : "Üye"}
        </dd>
      </dl>
    </div>
  );
}
