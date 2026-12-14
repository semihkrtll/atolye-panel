import type { Metadata } from "next";

export const metadata: Metadata = { title: "Siparişler" };

export default function SiparislerSayfasi() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Siparişler</h1>
      <div className="rounded-xl border border-dashed border-zinc-300 px-6 py-12 text-center dark:border-zinc-700">
        <p className="font-medium">Yakında</p>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Sipariş yönetimi yakında burada olacak.
        </p>
      </div>
    </div>
  );
}
