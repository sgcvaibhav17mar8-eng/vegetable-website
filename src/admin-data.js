import { supabase } from "./supabase.js";

export const catalogTypes = {
  fruits: {
    table: "wholesale_fruits",
    categoryTable: "wholesale_fruit_categories",
    nameColumn: "fruit_name",
    kind: "fruit",
    folder: "fruits"
  },
  vegetables: {
    table: "wholesale_vegetables",
    categoryTable: "wholesale_vegetable_categories",
    nameColumn: "vegetable_name",
    kind: "vegetable",
    folder: "vegetables"
  },
  seasonal: {
    table: "seasonal_produce",
    categoryTable: "seasonal_produce_categories",
    nameColumn: "product_name",
    kind: "seasonal",
    folder: "seasonal"
  }
};

const productColumns = {
  fruits: "id,fruit_name,variety,origin,wholesale_price,minimum_quantity,unit,image_url,is_available,category_id",
  vegetables: "id,vegetable_name,variety,origin,wholesale_price,minimum_quantity,unit,image_url,is_available,category_id",
  seasonal: "id,product_name,product_type,variety,origin,wholesale_price,minimum_quantity,unit,image_url,is_available,category_id,sku"
};

async function unwrap(query, label) {
  const { data, error } = await query;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

export async function fetchAdminCatalog() {
  const result = {};
  for (const [type, config] of Object.entries(catalogTypes)) {
    const [categories, products] = await Promise.all([
      unwrap(supabase.from(config.categoryTable).select("id,category_name").order("category_name"), config.categoryTable),
      unwrap(supabase.from(config.table).select(productColumns[type]).order(config.nameColumn), config.table)
    ]);
    result[type] = { categories, products };
  }
  const months = await unwrap(
    supabase.from("seasonal_produce_months").select("product_id,month_number"),
    "seasonal_produce_months"
  );
  return { ...result, months };
}

export async function fetchAdminRetailCatalog() {
  const [categories, products] = await Promise.all([
    unwrap(supabase.from("categories").select("id,name").order("name"), "categories"),
    unwrap(
      supabase.from("products")
        .select("id,name,description,unit,image_url,is_available,category_id,product_prices(id,retail_price,wholesale_price)")
        .order("name"),
      "products"
    )
  ]);
  return { categories, products };
}

export async function saveRetailProduct(values, productId) {
  const record = {
    name: values.name.trim(),
    category_id: values.categoryId,
    description: values.description.trim() || null,
    unit: values.unit.trim() || "KG",
    image_url: values.imageUrl.trim() || null,
    is_available: values.isAvailable
  };
  const productQuery = supabase.from("products").upsert(
    productId ? { ...record, id: productId } : record
  ).select("id").single();
  const product = await unwrap(productQuery, "Could not save retail product");
  await unwrap(
    supabase.from("product_prices").upsert({
      product_id: product.id,
      retail_price: Number(values.retailPrice),
      wholesale_price: Number(values.wholesalePrice)
    }, { onConflict: "product_id" }),
    "Product saved, but its prices could not be saved"
  );
  return product;
}

export async function deleteRetailProduct(productId) {
  await unwrap(
    supabase.from("products").delete().eq("id", productId),
    "Could not delete retail product"
  );
}

export async function saveCatalogProduct(type, values, productId) {
  const config = catalogTypes[type];
  if (!config) throw new Error("Choose a supported product type.");
  const record = {
    [config.nameColumn]: values.name.trim(),
    category_id: values.categoryId,
    variety: values.variety.trim() || null,
    origin: values.origin.trim() || null,
    wholesale_price: values.price === "" ? null : Number(values.price),
    minimum_quantity: Number(values.minimumQuantity),
    unit: values.unit.trim() || "KG",
    image_url: values.imageUrl.trim() || null,
    is_available: values.isAvailable
  };
  if (type === "seasonal") record.product_type = values.productType;
  if (type === "seasonal" && !productId) record.sku = values.sku.trim();
  if (productId) record.id = productId;
  return unwrap(
    supabase.from(config.table).upsert(record).select(productColumns[type]).single(),
    `Could not save ${config.table}`
  );
}

export async function deleteCatalogProduct(type, product) {
  const config = catalogTypes[type];
  if (type === "seasonal") {
    await unwrap(
      supabase.from("seasonal_produce_months").delete().eq("product_id", product.id),
      "Could not remove seasonal month links"
    );
  }
  await unwrap(
    supabase.from(config.table).delete().eq("id", product.id),
    `Could not delete ${config.table} row`
  );
}

export async function saveSeasonalMonths(productId, monthNumbers) {
  await unwrap(
    supabase.from("seasonal_produce_months").delete().eq("product_id", productId),
    "Could not replace seasonal availability"
  );
  if (monthNumbers.length) {
    await unwrap(
      supabase.from("seasonal_produce_months").insert(
        monthNumbers.map((month_number) => ({ product_id: productId, month_number }))
      ),
      "Could not save seasonal availability"
    );
  }
}

function storageObjectPath(imageUrl) {
  if (!imageUrl) return null;
  try {
    const url = new URL(imageUrl);
    const marker = "/storage/v1/object/public/product-images/";
    const index = url.pathname.indexOf(marker);
    return index === -1 ? null : decodeURIComponent(url.pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

export async function uploadProductImage(type, quality, file) {
  const config = catalogTypes[type];
  const folder = config?.folder || (type === "retail" ? "retail" : null);
  if (!folder) throw new Error("Choose a supported product type before uploading an image.");
  if (!file || !file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Product images must be 8 MB or smaller.");

  const suffix = file.name.match(/\.[a-z0-9]{1,8}$/i)?.[0]?.toLowerCase() || ".jpg";
  const group = quality;
  const path = `${folder}/${group}/${crypto.randomUUID()}${suffix}`;
  const { error } = await supabase.storage.from("product-images").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false
  });
  if (error) throw new Error(`Could not upload image: ${error.message}`);
  const { data } = supabase.storage.from("product-images").getPublicUrl(path);
  return data.publicUrl;
}

export async function removeProductImage(imageUrl) {
  const path = storageObjectPath(imageUrl);
  if (!path) return;
  const { error } = await supabase.storage.from("product-images").remove([path]);
  if (error) throw new Error(`Product was saved, but its old image could not be removed: ${error.message}`);
}

export async function fetchAdminOrders() {
  return unwrap(
    supabase.from("wholesale_orders")
      .select("id,user_id,customer_email,delivery_name,delivery_phone,delivery_address,total,status,created_at,wholesale_order_items(id,product_name,quantity,unit,unit_price,line_total)")
      .order("created_at", { ascending: false }),
    "Could not load orders"
  );
}

export async function updateOrderStatus(orderId, status) {
  return unwrap(
    supabase.from("wholesale_orders").update({ status }).eq("id", orderId).select("id").single(),
    "Could not update order status"
  );
}
