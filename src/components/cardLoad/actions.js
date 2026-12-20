"use server";

import { getProductsPage } from "@/app/api/products/productService";
import { locales, normalizeLocale } from "@/lib/i18n";
import { PRODUCT_PAGE_SIZE } from "./constants";

const MAX_PRODUCT_OFFSET = 100_000;

export async function getMoreProducts(locale, offset) {
  if (!locales.includes(locale)) {
    throw new Error("Unsupported product locale");
  }

  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > MAX_PRODUCT_OFFSET
  ) {
    throw new Error("Invalid product offset");
  }

  return getProductsPage(normalizeLocale(locale), offset, PRODUCT_PAGE_SIZE);
}
