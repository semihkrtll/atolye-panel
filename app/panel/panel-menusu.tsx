"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BAGLANTILAR = [
  { href: "/panel", etiket: "Özet" },
  { href: "/panel/urunler", etiket: "Ürünler" },
  { href: "/panel/siparisler", etiket: "Siparişler" },
];

// Aktif sayfayı vurgulayan menü. usePathname() istekte belli olduğu için
// düzende <Suspense> içinde kullanılır; beklerken MenuGovdesi gösterilir.
export function PanelMenusu() {
  const yol = usePathname();
  return <MenuGovdesi yol={yol} />;
}

// Telefonda üstte yatay sekmeler, geniş ekranda solda dikey menü.
// yol verilmezse hiçbir bağlantı vurgulanmaz (yükleme sırasındaki görünüm).
export function MenuGovdesi({ yol }: { yol?: string }) {
  return (
    <nav
      aria-label="Panel menüsü"
      className="border-b border-zinc-200 md:w-48 md:shrink-0 md:border-r md:border-b-0 dark:border-zinc-800"
    >
      <ul className="flex gap-1 overflow-x-auto px-4 py-2 md:flex-col md:px-3 md:py-6">
        {BAGLANTILAR.map(({ href, etiket }) => {
          const aktif =
            yol !== undefined &&
            (href === "/panel" ? yol === "/panel" : yol.startsWith(href));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={aktif ? "page" : undefined}
                className={`block whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  aktif
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                }`}
              >
                {etiket}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
