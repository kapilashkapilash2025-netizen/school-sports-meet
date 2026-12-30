export function houseClass(name) {
  const key = String(name || "").toLowerCase();
  if (key.includes("valuvar") || key.includes("valluvar")) return "house-red";
  if (key.includes("navalar")) return "house-blue";
  if (key.includes("barathi") || key.includes("bharathi")) return "house-yellow";
  if (key.includes("vipulanthar")) return "house-green";
  return "house-maroon";
}
