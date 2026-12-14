const tlSayi = new Intl.NumberFormat("tr-TR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

// 1249.9 -> "1.249,90 ₺"
export function tlBicimle(tutar: number): string {
  return `${tlSayi.format(tutar)} ₺`;
}

// Form alanında düzenlemek için: 1249.9 -> "1249,90"
export function fiyatGirdisi(tutar: number): string {
  return tutar.toFixed(2).replace(".", ",");
}
