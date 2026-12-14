import type { Metadata } from "next";
import Link from "next/link";
import { kayitOl } from "../actions";
import { AuthFormu } from "../auth-formu";

export const metadata: Metadata = { title: "Kayıt Ol" };

export default function KayitSayfasi() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-semibold">Kayıt Ol</h1>
        <AuthFormu
          eylem={kayitOl}
          dugmeMetni="Kayıt Ol"
          bekleniyorMetni="Kaydediliyor…"
          sifreOtomatik="new-password"
        />
        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Zaten hesabınız var mı?{" "}
          <Link href="/giris" className="font-medium text-zinc-900 underline dark:text-zinc-100">
            Giriş yapın
          </Link>
        </p>
      </div>
    </main>
  );
}
