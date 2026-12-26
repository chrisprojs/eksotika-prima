import {
  applyImportCurrency,
  applyImportCurrencyToProducts,
} from "@/lib/currency";
import { requestBackend } from "@/lib/backendApi";
import {
  backendContentLocales,
  defaultLocale,
  getLocaleLanguageTag,
} from "@/lib/i18n";

function productQuery({
  description = false,
  productId,
  productIds,
  limit,
  offset,
} = {}) {
  const params = new URLSearchParams({
    description: String(description),
  });
  if (productId !== undefined) params.set("productId", String(productId));
  if (productIds?.length) params.set("productIds", productIds.join(","));
  if (limit !== undefined) params.set("limit", String(limit));
  if (offset !== undefined) params.set("offset", String(offset));
  return params;
}

async function fetchProducts(options) {
  const params = productQuery(options);
  const products = await requestBackend(`/products?${params}`, {
    headers: {
      "Accept-Language": getLocaleLanguageTag(options?.locale ?? defaultLocale),
    },
  });
  if (!Array.isArray(products)) {
    throw new Error("Backend product response was not a list");
  }
  return products;
}

async function fetchAllProducts(options) {
  const products = [];
  let offset = 0;
  while (true) {
    const page = await fetchProducts({ ...options, limit: 100, offset });
    products.push(...page);
    if (page.length < 100) {
      return products;
    }
    offset += page.length;
  }
}

export async function getAllProducts(locale = defaultLocale, description = false) {
  return applyImportCurrencyToProducts(
    await fetchProducts({ locale, description }),
    locale,
  );
}

export async function getProductsPage(locale = defaultLocale, offset = 0, limit = 40) {
  const products = await fetchProducts({ locale, offset, limit });
  return {
    products: await applyImportCurrencyToProducts(products, locale),
    nextOffset: offset + products.length,
    hasMore: products.length === limit,
  };
}

export async function getProductById(productId, locale = defaultLocale, description = true) {
  const parsedProductId = Number(productId);
  if (!Number.isSafeInteger(parsedProductId) || parsedProductId < 1) {
    return null;
  }
  const [product] = await fetchProducts({
    locale,
    description,
    productId: parsedProductId,
  });
  return product ? applyImportCurrency(product, locale) : null;
}

export async function getProductsByIds(productIds = [], locale = defaultLocale) {
  const ids = [...new Set(
    productIds
      .map(Number)
      .filter((productId) => Number.isSafeInteger(productId) && productId > 0),
  )];
  const products = [];
  for (let index = 0; index < ids.length; index += 200) {
    products.push(
      ...(await fetchProducts({
        locale,
        productIds: ids.slice(index, index + 200),
      })),
    );
  }
  return applyImportCurrencyToProducts(products, locale);
}

export async function getSitemapProducts(description = false) {
  const productsByLocale = await Promise.all(
    backendContentLocales.map(async (locale) => [
      locale,
      await fetchAllProducts({ locale, description }),
    ]),
  );
  const productsById = new Map();
  for (const [locale, products] of productsByLocale) {
    for (const product of products) {
      const localized = productsById.get(product.productId) || {
        productId: product.productId,
        title: {},
        merk: {},
        detail: {},
        supportedLocales: [],
      };
      localized.title[locale] = product.title;
      localized.merk[locale] = product.merk;
      localized.supportedLocales.push(locale);
      if (product.detail !== undefined) {
        localized.detail[locale] = product.detail;
      }
      productsById.set(product.productId, localized);
    }
  }
  return [...productsById.values()];
}
