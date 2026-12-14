import Link from "next/link";

export default function AnaSayfa() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm text-center">
        <h1 className="text-3xl font-semibold">Atölye Panel</h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          Devam etmek için giriş yapın veya yeni bir hesap oluşturun.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/giris"
            className="flex-1 rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Giriş Yap
          </Link>
          <Link
            href="/kayit"
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-2.5 font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Kayıt Ol
          </Link>
        </div>
      </div>
    </main>
  );
}
