import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { kullanicininUyeligi } from "@/lib/uyelik";
import { AtolyeFormu } from "./atolye-formu";

export const metadata: Metadata = { title: "Atölye Oluştur" };

export default function AtolyeOlusturSayfasi() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">Atölyenizi oluşturun</h1>
        <p className="mt-2 mb-6 text-sm text-zinc-600 dark:text-zinc-400">
          Başlamak için atölyenize bir ad verin. Atölyenin sahibi siz
          olacaksınız.
        </p>
        {/* Oturum her istekte okunur, bu yüzden Suspense içinde. */}
        <Suspense fallback={<p className="text-zinc-500">Yükleniyor…</p>}>
          <AtolyesiOlmayanaForm />
        </Suspense>
      </div>
    </main>
  );
}

// Zaten bir atölyesi olan kullanıcıyı panele gönderir; olmayana formu gösterir.
async function AtolyesiOlmayanaForm() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/giris");
  }

  const uyelik = await kullanicininUyeligi(supabase, user.id);
  if (uyelik) {
    redirect("/panel");
  }

  return <AtolyeFormu />;
}
