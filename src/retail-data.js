import { supabase } from "./supabase.js";

export async function fetchRetailCatalog() {
  const { data, error } = await supabase
    .from("products")
    .select("id,name,description,unit,image_url,is_available,category_id,categories(name),product_prices(retail_price)")
    .order("name");
  if (error) throw new Error(`Could not load retail products: ${error.message}`);

  return (data || []).map((row) => {
    const priceRows = Array.isArray(row.product_prices)
      ? row.product_prices
      : row.product_prices ? [row.product_prices] : [];
    const price = priceRows[0]?.retail_price;
    return {
      id: row.id,
      name: row.name,
      description: row.description || "",
      unit: row.unit || "KG",
      imageUrl: row.image_url || "",
      isAvailable: row.is_available === true,
      categoryName: row.categories?.name || "Produce",
      price: price === null || price === undefined ? null : Number(price)
    };
  });
}
