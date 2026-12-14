// =====================================================================
// Veritabanı şeması ve güvenlik kuralları (RLS) testleri
//
// Çalıştırma: npm run test:db
//
// Ne yapar?
// * PGlite ile bellekte geçici bir Postgres açar (sunucu kurulmaz,
//   internete bağlanılmaz, Supabase projesine dokunulmaz).
// * Supabase'in hazır getirdiği parçaları (anon / authenticated rolleri,
//   auth.users tablosu, auth.uid() fonksiyonu) basit hallerle taklit eder.
// * supabase/migrations klasöründeki tüm .sql dosyalarını sırayla çalıştırır.
// * İki sahte kullanıcı (A ve B) ile senaryoları dener.
//
// Testler iki turda çalışır:
// 1) Supabase'in varsayılan yetkileri açıkken (gerçek Supabase'e benzer)
// 2) Varsayılan yetkiler kapalıyken (migration'daki grant'ler tek başına
//    yetiyor mu?)
//
// Sınırı: Bu gerçek Supabase değil, bir taklittir. SQL mantığını doğrular;
// gerçek ortamdaki son kontrol Supabase'de yapılmalıdır.
// =====================================================================

import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const burasi = path.dirname(fileURLToPath(import.meta.url));
const migrationKlasoru = path.join(burasi, "..", "migrations");

const KULLANICI_A = "00000000-0000-0000-0000-00000000000a";
const KULLANICI_B = "00000000-0000-0000-0000-00000000000b";

const YETKI_HATASI = /permission denied/;
const RLS_HATASI = /row-level security/;
const KONTROL_HATASI = /check constraint/;

// Supabase taklidi: migration'lardan önce çalışır.
function supabaseTaklidi(varsayilanYetkiler) {
  return `
    create role anon nologin;
    create role authenticated nologin;

    create schema auth;
    create table auth.users (id uuid primary key);
    insert into auth.users values ('${KULLANICI_A}'), ('${KULLANICI_B}');

    -- Supabase'de auth.uid() oturumdaki kullanıcının id'sini verir.
    -- Burada id'yi bir ayardan okuyoruz.
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;

    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;

    ${
      varsayilanYetkiler
        ? `alter default privileges in schema public grant all on tables to anon, authenticated;
           alter default privileges in schema public grant all on functions to anon, authenticated;`
        : ""
    }
  `;
}

async function turuCalistir(turAdi, varsayilanYetkiler) {
  console.log(`\n=== ${turAdi} ===`);

  const db = new PGlite();
  await db.exec(supabaseTaklidi(varsayilanYetkiler));

  const dosyalar = fs
    .readdirSync(migrationKlasoru)
    .filter((d) => d.endsWith(".sql"))
    .sort();
  for (const dosya of dosyalar) {
    await db.exec(fs.readFileSync(path.join(migrationKlasoru, dosya), "utf8"));
  }
  console.log(`Migration'lar çalıştı: ${dosyalar.join(", ")}`);

  let basarili = 0;
  let basarisiz = 0;

  // Bir senaryoyu dener.
  // kim: "A", "B", "girişsiz" (authenticated ama oturum yok) veya "anon"
  // beklenen: "başarılı", bir hata kalıbı (RegExp) ya da sonucu kontrol
  //           eden bir fonksiyon
  // Sorgu sonucunu döndürür (sonraki adımlarda id almak için).
  async function dene(aciklama, kim, sql, beklenen) {
    const rol = kim === "anon" ? "anon" : "authenticated";
    const uid = kim === "A" ? KULLANICI_A : kim === "B" ? KULLANICI_B : "";

    await db.exec(`
      reset role;
      select set_config('request.jwt.claim.sub', '${uid}', false);
      set role ${rol};
    `);

    let sonuc = null;
    let hata = null;
    try {
      sonuc = await db.query(sql);
    } catch (e) {
      hata = e;
    } finally {
      await db.exec("reset role");
    }

    let gecti;
    if (beklenen instanceof RegExp) {
      gecti = hata !== null && beklenen.test(hata.message);
    } else if (hata) {
      gecti = false;
    } else if (typeof beklenen === "function") {
      gecti = Boolean(beklenen(sonuc));
    } else {
      gecti = true;
    }

    if (gecti) {
      basarili++;
      console.log(`  ✓ ${aciklama}`);
    } else {
      basarisiz++;
      const ayrinti = hata
        ? `hata: ${hata.message}`
        : `sonuç: ${JSON.stringify(sonuc.rows)} (etkilenen satır: ${sonuc.affectedRows ?? 0})`;
      console.log(`  ✗ ${aciklama}\n      ${ayrinti}`);
    }
    return sonuc;
  }

  const satirSayisi = (n) => (r) => r.rows.length === n;
  const etkilenen = (n) => (r) => (r.affectedRows ?? 0) === n;

  // --- Atölye oluşturma ------------------------------------------------
  const wa = (await dene(
    "A, create_workshop ile atölye oluşturabilir",
    "A",
    "select public.create_workshop('  A Atölye ') as id",
    satirSayisi(1),
  ))?.rows[0]?.id;
  const wb = (await dene(
    "B, create_workshop ile atölye oluşturabilir",
    "B",
    "select public.create_workshop('B Atölye') as id",
    satirSayisi(1),
  ))?.rows[0]?.id;

  await dene("Boş atölye adı reddedilir", "A",
    "select public.create_workshop('   ')", /boş olamaz/);
  await dene("Giriş yapmamış ziyaretçi (anon) atölye oluşturamaz", "anon",
    "select public.create_workshop('x')", YETKI_HATASI);
  await dene("Oturumu olmayan kullanıcı atölye oluşturamaz", "girişsiz",
    "select public.create_workshop('x')", /giriş yapmalısınız/);
  await dene("Atölye adının başındaki/sonundaki boşluklar silinir", "A",
    "select name from workshops",
    (r) => r.rows.length === 1 && r.rows[0].name === "A Atölye");
  await dene("Atölyeyi oluşturan kişi 'owner' olarak eklenir", "A",
    "select role from memberships",
    (r) => r.rows.length === 1 && r.rows[0].role === "owner");

  // --- Doğrudan ekleme yasakları ---------------------------------------
  await dene("Kullanıcı kendini başka atölyeye üye olarak ekleyemez", "A",
    `insert into memberships values ('${wb}', '${KULLANICI_A}', 'owner')`, YETKI_HATASI);
  await dene("workshops tablosuna doğrudan ekleme yapılamaz", "A",
    "insert into workshops (name) values ('x')", YETKI_HATASI);
  await dene("Üyelik doğrudan silinemez", "A",
    "delete from memberships", YETKI_HATASI);

  // --- Ürünler ---------------------------------------------------------
  await dene("A, kendi atölyesine ürün ekleyebilir", "A",
    `insert into products (workshop_id, name, price, stock) values ('${wa}', 'Kupa', 149.90, 5)`,
    etkilenen(1));
  await dene("Stok 0'dan küçük olamaz", "A",
    `insert into products (workshop_id, name, price, stock) values ('${wa}', 'Eksi', 1, -1)`,
    KONTROL_HATASI);
  await dene("Fiyat kuruş hassasiyetinde saklanır, düşük stok eşiği varsayılan 3", "A",
    "select price, low_stock_threshold from products",
    (r) => r.rows[0]?.price === "149.90" && r.rows[0]?.low_stock_threshold === 3);
  await dene("B, A'nın ürünlerini göremez", "B",
    "select * from products", satirSayisi(0));
  await dene("B, A'nın atölyesine ürün ekleyemez", "B",
    `insert into products (workshop_id, name, price) values ('${wa}', 'Sızma', 1)`, RLS_HATASI);
  await dene("B, A'nın ürünlerini güncelleyemez", "B",
    "update products set stock = 0", etkilenen(0));
  await dene("B, A'nın ürünlerini silemez", "B",
    "delete from products", etkilenen(0));
  await dene("Ürün başka atölyeye taşınamaz (workshop_id değiştirilemez)", "A",
    `update products set workshop_id = '${wb}'`, YETKI_HATASI);
  await dene("A, kendi ürününün stoğunu güncelleyebilir", "A",
    "update products set stock = 2", etkilenen(1));

  const pa = (await dene("A, kendi ürününü görebilir", "A",
    "select id from products", satirSayisi(1)))?.rows[0]?.id;
  await dene("B, kendi atölyesine ürün ekleyebilir", "B",
    `insert into products (workshop_id, name, price) values ('${wb}', 'B Ürün', 10)`,
    etkilenen(1));
  const pb = (await dene("B, yalnızca kendi ürününü görür", "B",
    "select id from products", satirSayisi(1)))?.rows[0]?.id;

  // --- Siparişler ve kalemleri -----------------------------------------
  await dene("B, kendi atölyesine sipariş ekleyebilir", "B",
    `insert into orders (workshop_id, customer_name) values ('${wb}', 'Ayşe')`, etkilenen(1));
  const ob = (await dene("Yeni siparişin durumu varsayılan olarak 'yeni'", "B",
    "select id, status from orders",
    (r) => r.rows.length === 1 && r.rows[0].status === "yeni"))?.rows[0]?.id;

  await dene("Siparişe başka atölyenin ürünü eklenemez", "B",
    `insert into order_items (order_id, product_id, quantity, unit_price) values ('${ob}', '${pa}', 1, 1)`,
    RLS_HATASI);
  await dene("Sipariş kalemi adedi 0 olamaz", "B",
    `insert into order_items (order_id, product_id, quantity, unit_price) values ('${ob}', '${pb}', 0, 10)`,
    KONTROL_HATASI);
  await dene("B, kendi siparişine kendi ürününü ekleyebilir", "B",
    `insert into order_items (order_id, product_id, quantity, unit_price) values ('${ob}', '${pb}', 2, 10)`,
    etkilenen(1));
  await dene("A, B'nin sipariş kalemlerini göremez", "A",
    "select * from order_items", satirSayisi(0));
  await dene("A, B'nin sipariş kalemlerini silemez", "A",
    "delete from order_items", etkilenen(0));
  await dene("Sipariş kalemi başka atölyenin ürününe çevrilemez", "B",
    `update order_items set product_id = '${pa}'`, RLS_HATASI);
  await dene("Sipariş kalemi başka siparişe taşınamaz (order_id değiştirilemez)", "B",
    "update order_items set order_id = gen_random_uuid()", YETKI_HATASI);
  await dene("Geçersiz sipariş durumu reddedilir", "B",
    "update orders set status = 'iptal'", KONTROL_HATASI);
  await dene("Sipariş durumu geçerli bir değere güncellenebilir", "B",
    "update orders set status = 'kargoda'", etkilenen(1));
  await dene("Siparişte geçen ürün silinemez", "B",
    `delete from products where id = '${pb}'`, /foreign key/);
  await dene("B, kendi siparişini silebilir", "B",
    "delete from orders", etkilenen(1));
  await dene("Sipariş silinince kalemleri de silinir", "B",
    "select count(*)::int as n from order_items", (r) => r.rows[0].n === 0);

  // --- Ziyaretçi ve yardımcı fonksiyonlar ------------------------------
  await dene("Giriş yapmamış ziyaretçi (anon) ürünleri okuyamaz", "anon",
    "select * from products", YETKI_HATASI);
  await dene("Üyelik kontrolü, üye olunmayan atölye için 'hayır' der", "A",
    `select private.is_workshop_member('${wb}') as m`, (r) => r.rows[0].m === false);
  await dene("Ziyaretçi (anon) yardımcı fonksiyonları çağıramaz", "anon",
    `select private.is_workshop_member('${wb}')`, YETKI_HATASI);

  // --- Atölye silme ----------------------------------------------------
  await dene("B, A'nın atölyesini silemez", "B",
    `delete from workshops where id = '${wa}'`, etkilenen(0));
  await dene("Sahip, kendi atölyesini silebilir", "A",
    `delete from workshops where id = '${wa}'`, etkilenen(1));

  await db.close();
  console.log(`\n${turAdi}: ${basarili} başarılı, ${basarisiz} başarısız`);
  return basarisiz;
}

const toplamBasarisiz =
  (await turuCalistir("Tur 1: Supabase varsayılan yetkileri açık", true)) +
  (await turuCalistir("Tur 2: Varsayılan yetkiler kapalı", false));

if (toplamBasarisiz > 0) {
  console.log(`\nToplam ${toplamBasarisiz} test başarısız.`);
  process.exit(1);
}
console.log("\nTüm testler başarılı.");
