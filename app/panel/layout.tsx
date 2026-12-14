import { Suspense } from "react";
import { gerekliUyelik } from "@/lib/oturum";
import { cikisYap } from "../actions";
import { MenuGovdesi, PanelMenusu } from "./panel-menusu";

// /panel altındaki bütün sayfaların ortak düzeni:
// üstte atölye adı + Çıkış Yap, yanda (telefonda üstte) menü.
export default function PanelDuzeni({ children }: LayoutProps<"/panel">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3">
          {/* Atölye adı oturuma bağlı: her istekte okunur. */}
          <Suspense
            fallback={
              <span className="h-5 w-32 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
            }
          >
            <AtolyeAdi />
          </Suspense>
          <form action={cikisYap}>
            <button
              type="submit"
              className="whitespace-nowrap rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Çıkış Yap
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col md:flex-row">
        <Suspense fallback={<MenuGovdesi />}>
          <PanelMenusu />
        </Suspense>
        <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
      </div>
    </div>
  );
}

async function AtolyeAdi() {
  const { uyelik } = await gerekliUyelik();
  return (
    <span className="truncate text-lg font-semibold">{uyelik.atolyeAdi}</span>
  );
}
