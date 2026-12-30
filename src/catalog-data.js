import { supabase } from "./supabase.js";

const CATALOG_TABLES = [
  "wholesale_fruit_categories",
  "wholesale_fruits",
  "wholesale_vegetable_categories",
  "wholesale_vegetables",
  "seasonal_produce_categories",
  "seasonal_produce",
  "seasonal_produce_months"
];

const PRODUCT_TABLES = {
  fruits: {
    table: "wholesale_fruits",
    categoryTable: "wholesale_fruit_categories",
    nameColumn: "fruit_name",
    kind: "fruit"
  },
  vegetables: {
    table: "wholesale_vegetables",
    categoryTable: "wholesale_vegetable_categories",
    nameColumn: "vegetable_name",
    kind: "vegetable"
  },
  seasonal: {
    table: "seasonal_produce",
    categoryTable: "seasonal_produce_categories",
    nameColumn: "product_name",
    kind: "seasonal"
  }
};

const PRODUCT_FIELDS = "id,variety,origin,wholesale_price,minimum_quantity,unit,image_url,is_available,category_id";

async function selectRows(table, columns, configure = (query) => query) {
  const { data, error } = await configure(supabase.from(table).select(columns));
  if (error) {
    throw new Error(`Could not load ${table}: ${error.message}`);
  }
  return data || [];
}

function mapProducts(rows, tableConfig, categories) {
  const categoriesById = new Map(categories.map((category) => [String(category.id), category.category_name]));
  return rows.map((row) => ({
    id: `${tableConfig.table}:${row.id}`,
    sourceId: row.id,
    kind: tableConfig.kind,
    name: row[tableConfig.nameColumn] || "Unnamed produce",
    variety: row.variety || "",
    origin: row.origin || "",
    price: row.wholesale_price === null ? null : Number(row.wholesale_price),
    minimumQuantity: Number(row.minimum_quantity) > 0 ? Number(row.minimum_quantity) : 1,
    unit: row.unit || "KG",
    imageUrl: row.image_url || "",
    isAvailable: row.is_available === true,
    categoryName: categoriesById.get(String(row.category_id)) || ""
  }));
}

export async function fetchWholesaleCatalog(month = new Date().getMonth() + 1) {
  const [fruitCategories, fruitRows, vegetableCategories, vegetableRows,
    seasonalCategories, seasonalRows, seasonalMonthRows] = await Promise.all([
    selectRows("wholesale_fruit_categories", "id,category_name"),
    selectRows("wholesale_fruits", `id,fruit_name,${PRODUCT_FIELDS}`),
    selectRows("wholesale_vegetable_categories", "id,category_name"),
    selectRows("wholesale_vegetables", `id,vegetable_name,${PRODUCT_FIELDS}`),
    selectRows("seasonal_produce_categories", "id,category_name"),
    selectRows("seasonal_produce", `id,product_name,product_type,${PRODUCT_FIELDS}`),
    selectRows("seasonal_produce_months", "product_id,month_number", (query) =>
      query.eq("month_number", month))
  ]);

  const seasonalIdsThisMonth = new Set(seasonalMonthRows.map((row) => String(row.product_id)));
  const seasonalInSeason = seasonalRows.filter((row) => seasonalIdsThisMonth.has(String(row.id)));

  return [
    ...mapProducts(fruitRows, PRODUCT_TABLES.fruits, fruitCategories),
    ...mapProducts(vegetableRows, PRODUCT_TABLES.vegetables, vegetableCategories),
    ...mapProducts(seasonalInSeason, PRODUCT_TABLES.seasonal, seasonalCategories)
  ].map((product) => product.kind === "seasonal"
    ? { ...product, productType: seasonalRows.find((row) => String(row.id) === String(product.sourceId))?.product_type || "" }
    : product);
}

export function watchWholesaleCatalog(onUpdate, onError) {
  let channel = supabase.channel("wholesale-catalog-changes");
  CATALOG_TABLES.forEach((table) => {
    channel = channel.on("postgres_changes", {
      event: "*",
      schema: "public",
      table
    }, onUpdate);
  });

  channel.subscribe((status, error) => {
    if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
      onError(error || new Error(`Supabase realtime subscription status: ${status}`));
    }
  });

  return () => {
    void supabase.removeChannel(channel);
  };
}
