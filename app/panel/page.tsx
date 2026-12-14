import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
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

  return (
    <div className="flex flex-col gap-6">
      <p className="text-zinc-700 dark:text-zinc-300">
        Hoş geldiniz,
        <br />
        <span className="break-all font-medium text-zinc-900 dark:text-zinc-100">
          {user.email}
        </span>
      </p>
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
