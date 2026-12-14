import type { SupabaseClient } from "@supabase/supabase-js";

export type Uyelik = {
  atolyeId: string;
  atolyeAdi: string;
  rol: "owner" | "member";
};

// Kullanıcının üyesi olduğu ilk (en eski) atölyeyi döndürür; yoksa null.
//
// Dikkat: RLS, kullanıcının atölyelerindeki BÜTÜN üyelikleri gösterir
// (diğer üyelerinkiler dahil). Bu yüzden user_id ile ayrıca filtreliyoruz.
export async function kullanicininUyeligi(
  supabase: SupabaseClient,
  userId: string,
): Promise<Uyelik | null> {
  const { data, error } = await supabase
    .from("memberships")
    .select("workshop_id, role, workshops(name)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error("Atölye bilgisi alınamadı.", { cause: error });
  }
  if (!data) {
    return null;
  }

  // workshops(name) ilişkisi tek bir nesne olarak gelir.
  const atolye = data.workshops as unknown as { name: string } | null;

  return {
    atolyeId: data.workshop_id,
    atolyeAdi: atolye?.name ?? "",
    rol: data.role,
  };
}
