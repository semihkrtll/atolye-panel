import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { kullanicininUyeligi } from "@/lib/uyelik";
import { cikisYap } from "../actions";

export const metadata: Metadata = { title: "Panel" };

export default function PanelSayfasi() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h1 className="mb-4 text-2xl font-semibold">Panel</h1>
        {/* Oturum bilgisi her istekte okunur, bu yüzden Suspense içinde. */}
        <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
          <KullaniciBilgisi />
        </Suspense>
      </div>
    </main>
  );
}

async function KullaniciBilgisi() {
  const supabase = await createClient();
  // getUser() oturumu Supabase sunucusuna sorarak doğrular.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/giris");
  }

  const uyelik = await kullanicininUyeligi(supabase, user.id);
  if (!uyelik) {
    redirect("/atolye-olustur");
  }

  return (
    <div className="flex flex-col gap-6">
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
      <form action={cikisYap}>
        <button
          type="submit"
          className="w-full rounded-lg border border-zinc-300 px-4 py-2.5 font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Çıkış Yap
        </button>
      </form>
    </div>
  );
}
