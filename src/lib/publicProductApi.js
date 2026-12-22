import { requestPublicBackend } from "@/lib/publicBackendApi";

export async function getPublicProductsByIds(productIds, locale, signal) {
  const ids = [...new Set(
    productIds
      .map(Number)
      .filter((productId) => Number.isSafeInteger(productId) && productId > 0),
  )];
  const products = [];

  for (let index = 0; index < ids.length; index += 200) {
    const params = new URLSearchParams({
      lang: locale,
      productIds: ids.slice(index, index + 200).join(","),
    });
    const page = await requestPublicBackend(`/products?${params}`, { signal });
    if (!Array.isArray(page)) {
      throw new Error("Backend product response was not a list");
    }
    products.push(...page);
  }

  return products;
}
