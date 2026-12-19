import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
const { default: prisma } = await import("../src/lib/prisma.js");

const productRows = await prisma.product.findMany({
  select: { productId: true, title: true, merk: true, detail: true },
  orderBy: { productId: "asc" },
});
const backendURL =
  process.env.BACKEND_API_URL ||
  "https://eksotika-prima-backend-general.vercel.app/api/v1";
const newsResponse = await fetch(
  `${backendURL.replace(/\/+$/, "")}/news/llms`,
);
if (!newsResponse.ok) {
  throw new Error(`News API request failed (${newsResponse.status})`);
}
const newsRows = (await newsResponse.json()).map((news) => ({
  newsId: news.newsId,
  ...news.localized?.en,
}));

function getEnglish(value) {
  try {
    const json = JSON.parse(value);
    return typeof json?.en === "string" ? json.en : "";
  } catch {
    return "";
  }
}

function findBad(rows, idKey, fields, alreadyLocalized = false) {
  return rows.flatMap((row) => fields
    .map((field) => ({
      id: row[idKey],
      field,
      value: alreadyLocalized ? row[field] : getEnglish(row[field]),
    }))
    .filter((item) => item.value.includes("\\n") || item.value.includes("\\r"))
    .map((item) => ({ id: item.id, field: item.field }))
  );
}

const badProducts = findBad(productRows, "productId", ["title", "merk", "detail"]);
const badNews = findBad(
  newsRows,
  "newsId",
  ["slug", "title", "summary", "contentHtml"],
  true,
);

console.log(JSON.stringify({
  productsChecked: productRows.length,
  newsChecked: newsRows.length,
  badProducts,
  badNews,
}, null, 2));

await prisma.$disconnect();