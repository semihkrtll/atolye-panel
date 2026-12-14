import type { Metadata } from "next";
import Link from "next/link";
import { girisYap } from "../actions";
import { AuthFormu } from "../auth-formu";

export const metadata: Metadata = { title: "Giriş Yap" };

export default function GirisSayfasi() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-2xl font-semibold">Giriş Yap</h1>
        <AuthFormu
          eylem={girisYap}
          dugmeMetni="Giriş Yap"
          bekleniyorMetni="Giriş yapılıyor…"
          sifreOtomatik="current-password"
        />
        <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
          Hesabınız yok mu?{" "}
          <Link href="/kayit" className="font-medium text-zinc-900 underline dark:text-zinc-100">
            Kayıt olun
          </Link>
        </p>
      </div>
    </main>
  );
}
