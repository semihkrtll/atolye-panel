-- =====================================================================
-- 0001_baslangic.sql
-- Atölye Panel: başlangıç şeması ve güvenlik kuralları (RLS)
--
-- Bu dosya Supabase SQL Editor'de bir kez, baştan sona çalıştırılmak
-- üzere yazıldı. Hepsi tek bir işlem (transaction) içinde: bir hata
-- olursa hiçbir değişiklik kalıcı olmaz.
-- =====================================================================

begin;


-- ---------------------------------------------------------------------
-- 1) TABLOLAR
-- ---------------------------------------------------------------------

-- Atölyeler. Her şey bir atölyeye bağlı ("kiracı" = atölye).
create table public.workshops (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

-- Üyelikler: hangi kullanıcı hangi atölyede, hangi rolde.
-- Birincil anahtar (workshop_id, user_id) olduğu için bir kullanıcı
-- aynı atölyeye ikinci kez eklenemez.
-- Atölye ya da kullanıcı silinirse üyelik de silinir.
create table public.memberships (
  workshop_id uuid not null references public.workshops (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  role        text not null check (role in ('owner', 'member')),
  created_at  timestamptz not null default now(),
  primary key (workshop_id, user_id)
);

-- Ürünler. Fiyat TL cinsinden, kuruş hassasiyetinde: numeric(12,2)
-- (ör. 149.90). numeric, float gibi yuvarlama hatası yapmaz.
create table public.products (
  id                  uuid primary key default gen_random_uuid(),
  workshop_id         uuid not null references public.workshops (id) on delete cascade,
  name                text not null check (char_length(btrim(name)) between 1 and 200),
  price               numeric(12, 2) not null check (price >= 0),
  stock               integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  image_path          text,  -- boş (null) olabilir: ürünün resmi olmayabilir
  created_at          timestamptz not null default now()
);

-- Siparişler. Durum yalnızca dört değerden biri olabilir.
create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  workshop_id   uuid not null references public.workshops (id) on delete cascade,
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 200),
  status        text not null default 'yeni'
                check (status in ('yeni', 'hazirlaniyor', 'kargoda', 'teslim_edildi')),
  total         numeric(12, 2) not null default 0 check (total >= 0),
  created_at    timestamptz not null default now()
);

-- Sipariş kalemleri.
-- * Sipariş silinirse kalemleri de silinir (on delete cascade).
-- * Siparişte geçen bir ürün silinemez (on delete restrict): geçmiş
--   siparişler bozulmasın diye. unit_price, satış anındaki fiyatı saklar;
--   ürünün fiyatı sonradan değişse de sipariş tutarı değişmez.
create table public.order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  quantity   integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0)
);


-- ---------------------------------------------------------------------
-- 2) INDEX'LER
-- Sık filtrelenen kolonlarda aramayı hızlandırır. RLS kuralları her
-- sorguda workshop_id / order_id üzerinden kontrol yaptığı için önemli.
-- ---------------------------------------------------------------------

-- memberships.workshop_id: birincil anahtarın (workshop_id, user_id) ilk
-- kolonu olduğu için zaten index'li. Ayrıca "kullanıcının atölyeleri"
-- sorgusu için user_id'ye de index ekliyoruz.
create index memberships_user_id_idx      on public.memberships (user_id);
create index products_workshop_id_idx     on public.products (workshop_id);
create index orders_workshop_id_idx       on public.orders (workshop_id);
create index order_items_order_id_idx     on public.order_items (order_id);
-- Bir ürün silinmek istendiğinde "siparişte geçiyor mu?" kontrolünü hızlandırır.
create index order_items_product_id_idx   on public.order_items (product_id);


-- ---------------------------------------------------------------------
-- 3) YARDIMCI FONKSİYONLAR (üyelik kontrolü)
--
-- Neden fonksiyon? memberships tablosunun kendi RLS kuralı memberships'e
-- bakarsa Postgres sonsuz döngüye girer ("infinite recursion" hatası).
-- "security definer" fonksiyonlar tablo sahibinin yetkisiyle çalışır ve
-- RLS'ye takılmaz; böylece döngü oluşmaz.
--
-- Bu fonksiyonları "private" şemasına koyuyoruz: Supabase'in API'si bu
-- şemayı dışarı açmaz, yani tarayıcıdan doğrudan çağrılamazlar; yalnızca
-- RLS kuralları içinden kullanılırlar.
--
-- "set search_path = ''" bir güvenlik önlemidir: fonksiyon içindeki
-- tablo adları başka bir şemadaki sahte tabloyla karıştırılamaz.
-- ---------------------------------------------------------------------

create schema if not exists private;
grant usage on schema private to authenticated;

-- Oturumdaki kullanıcı bu atölyenin üyesi mi? (owner ya da member)
create function private.is_workshop_member(p_workshop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workshop_id = p_workshop_id
      and m.user_id = (select auth.uid())
  );
$$;

-- Oturumdaki kullanıcı bu atölyenin sahibi mi?
create function private.is_workshop_owner(p_workshop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workshop_id = p_workshop_id
      and m.user_id = (select auth.uid())
      and m.role = 'owner'
  );
$$;

revoke all on function private.is_workshop_member(uuid) from public, anon;
revoke all on function private.is_workshop_owner(uuid)  from public, anon;
grant execute on function private.is_workshop_member(uuid) to authenticated;
grant execute on function private.is_workshop_owner(uuid)  to authenticated;


-- ---------------------------------------------------------------------
-- 4) ATÖLYE OLUŞTURMA FONKSİYONU: create_workshop(name)
--
-- workshops ve memberships tablolarına doğrudan ekleme yasak (aşağıdaki
-- kurallara bakın). Atölye yalnızca bu fonksiyonla oluşturulur; fonksiyon
-- çağıranı otomatik olarak 'owner' yapar. İkisi aynı işlemde olduğu için
-- "sahibi olmayan atölye" asla oluşmaz.
--
-- Uygulamadan çağırma: supabase.rpc('create_workshop', { name: 'Atölyem' })
-- ---------------------------------------------------------------------

create function public.create_workshop(name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id     uuid := auth.uid();
  v_workshop_id uuid;
begin
  if v_user_id is null then
    raise exception 'Atölye oluşturmak için giriş yapmalısınız.'
      using errcode = '42501';
  end if;

  if name is null or char_length(btrim(name)) = 0 then
    raise exception 'Atölye adı boş olamaz.'
      using errcode = '22023';
  end if;

  insert into public.workshops (name)
  values (btrim(create_workshop.name))
  returning id into v_workshop_id;

  insert into public.memberships (workshop_id, user_id, role)
  values (v_workshop_id, v_user_id, 'owner');

  return v_workshop_id;
end;
$$;

-- Sadece giriş yapmış kullanıcılar çağırabilsin.
revoke all on function public.create_workshop(text) from public, anon;
grant execute on function public.create_workshop(text) to authenticated;


-- ---------------------------------------------------------------------
-- 5) TABLO YETKİLERİ
--
-- RLS "hangi satırlar?" sorusunu cevaplar; bu bölüm ise "hangi işlemler
-- ve hangi kolonlar?" sorusunu. İki katmanlı koruma:
-- * Giriş yapmamış ziyaretçi (anon) hiçbir tabloya erişemez.
-- * workshops ve memberships'e doğrudan ekleme yapılamaz.
-- * Güncellemede workshop_id / order_id değiştirilemez: bir satır başka
--   atölyeye ya da başka siparişe "taşınamaz".
-- ---------------------------------------------------------------------

-- Gereken temel yetkiler açıkça veriliyor; Supabase'in varsayılan
-- yetkilerine güvenmek yerine burada ne izinli olduğu net görünsün.
grant select, delete on table public.workshops to authenticated;
grant select on table public.memberships to authenticated;
grant select, insert, delete on table
  public.products, public.orders, public.order_items
to authenticated;

revoke all on table
  public.workshops, public.memberships, public.products,
  public.orders, public.order_items
from anon;

-- workshops: okunur, adı güncellenir, silinir. Ekleme yalnızca fonksiyonla.
revoke insert, update on table public.workshops from authenticated;
grant update (name) on table public.workshops to authenticated;

-- memberships: yalnızca okunur. Ekleme/değiştirme/silme yalnızca
-- fonksiyonlar üzerinden (şimdilik sadece create_workshop).
revoke insert, update, delete on table public.memberships from authenticated;

-- products: workshop_id dışındaki kolonlar güncellenebilir.
revoke update on table public.products from authenticated;
grant update (name, price, stock, low_stock_threshold, image_path)
  on table public.products to authenticated;

-- orders: workshop_id dışındaki kolonlar güncellenebilir.
revoke update on table public.orders from authenticated;
grant update (customer_name, status, total)
  on table public.orders to authenticated;

-- order_items: order_id dışındaki kolonlar güncellenebilir.
revoke update on table public.order_items from authenticated;
grant update (product_id, quantity, unit_price)
  on table public.order_items to authenticated;


-- ---------------------------------------------------------------------
-- 6) ROW LEVEL SECURITY (satır düzeyinde güvenlik)
--
-- RLS açıldığında, bir kural açıkça izin vermedikçe hiçbir satır
-- görünmez ve değiştirilemez ("varsayılan olarak yasak").
-- Kurallar yalnızca giriş yapmış kullanıcılar (authenticated) için yazıldı.
--
-- using      -> hangi mevcut satırları görebilir / değiştirebilir / silebilir
-- with check -> eklenen ya da güncellenen satırın yeni hali kurala uyuyor mu
-- ---------------------------------------------------------------------

alter table public.workshops   enable row level security;
alter table public.memberships enable row level security;
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;


-- workshops ------------------------------------------------------------
-- Üyeler görür ve adını değiştirebilir. Atölyeyi silmek (içindeki tüm
-- ürün ve siparişlerle birlikte!) yalnızca sahibe açık.
-- Ekleme kuralı yok: atölye yalnızca create_workshop ile oluşturulur.

create policy "Üyeler atölyeyi görebilir"
  on public.workshops for select to authenticated
  using ( private.is_workshop_member(id) );

create policy "Üyeler atölyeyi güncelleyebilir"
  on public.workshops for update to authenticated
  using      ( private.is_workshop_member(id) )
  with check ( private.is_workshop_member(id) );

create policy "Sahip atölyeyi silebilir"
  on public.workshops for delete to authenticated
  using ( private.is_workshop_owner(id) );


-- memberships ----------------------------------------------------------
-- Kullanıcı, üyesi olduğu atölyelerin üye listesini görebilir.
-- Kural yardımcı fonksiyonu kullandığı için sonsuz döngü oluşmaz.
-- Ekleme/güncelleme/silme kuralı yok: hepsi yasak.

create policy "Üyeler aynı atölyenin üyeliklerini görebilir"
  on public.memberships for select to authenticated
  using ( private.is_workshop_member(workshop_id) );


-- products -------------------------------------------------------------

create policy "Üyeler ürünleri görebilir"
  on public.products for select to authenticated
  using ( private.is_workshop_member(workshop_id) );

create policy "Üyeler ürün ekleyebilir"
  on public.products for insert to authenticated
  with check ( private.is_workshop_member(workshop_id) );

create policy "Üyeler ürünleri güncelleyebilir"
  on public.products for update to authenticated
  using      ( private.is_workshop_member(workshop_id) )
  with check ( private.is_workshop_member(workshop_id) );

create policy "Üyeler ürünleri silebilir"
  on public.products for delete to authenticated
  using ( private.is_workshop_member(workshop_id) );


-- orders ---------------------------------------------------------------

create policy "Üyeler siparişleri görebilir"
  on public.orders for select to authenticated
  using ( private.is_workshop_member(workshop_id) );

create policy "Üyeler sipariş ekleyebilir"
  on public.orders for insert to authenticated
  with check ( private.is_workshop_member(workshop_id) );

create policy "Üyeler siparişleri güncelleyebilir"
  on public.orders for update to authenticated
  using      ( private.is_workshop_member(workshop_id) )
  with check ( private.is_workshop_member(workshop_id) );

create policy "Üyeler siparişleri silebilir"
  on public.orders for delete to authenticated
  using ( private.is_workshop_member(workshop_id) );


-- order_items ----------------------------------------------------------
-- order_items'ta workshop_id yok; atölye, bağlı olduğu siparişten bulunur.
--
-- Ekleme ve güncellemede ek bir kontrol var: kalemdeki ürün, siparişle
-- AYNI atölyeye ait olmalı. Yoksa biri kendi siparişine başka bir
-- atölyenin ürününü (id'sini bilirse) ekleyebilirdi.

create policy "Üyeler sipariş kalemlerini görebilir"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and private.is_workshop_member(o.workshop_id)
    )
  );

create policy "Üyeler sipariş kalemi ekleyebilir"
  on public.order_items for insert to authenticated
  with check (
    exists (
      select 1
      from public.orders o
      join public.products p on p.workshop_id = o.workshop_id
      where o.id = order_items.order_id
        and p.id = order_items.product_id
        and private.is_workshop_member(o.workshop_id)
    )
  );

create policy "Üyeler sipariş kalemlerini güncelleyebilir"
  on public.order_items for update to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and private.is_workshop_member(o.workshop_id)
    )
  )
  with check (
    exists (
      select 1
      from public.orders o
      join public.products p on p.workshop_id = o.workshop_id
      where o.id = order_items.order_id
        and p.id = order_items.product_id
        and private.is_workshop_member(o.workshop_id)
    )
  );

create policy "Üyeler sipariş kalemlerini silebilir"
  on public.order_items for delete to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and private.is_workshop_member(o.workshop_id)
    )
  );


commit;
