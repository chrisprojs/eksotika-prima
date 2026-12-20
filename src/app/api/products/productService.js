import prisma from "@/lib/prisma";
import {
  getProductLocalizedJsonUpdateData,
  localizeProduct,
  localizeProducts,
} from "@/lib/dbLocalization";
import { defaultLocale } from "@/lib/i18n";
import {
  applyImportCurrency,
  applyImportCurrencyToProducts,
} from "@/lib/currency";

const productInclude = {
  variants: true,
};

function getVariantCreateData(variants = []) {
  return variants.map((variant) => ({
    picture: variant.picture,
    size: variant.size,
    weight: typeof variant.weight === "number" ? variant.weight : 0,
    fromPrice: variant.fromPrice,
    price: variant.price,
    dozenPrice: variant.dozenPrice || null,
  }));
}

export async function getAllProducts(locale = defaultLocale) {
  const products = await prisma.product.findMany({
    include: productInclude,
  });

  const localizedProducts = localizeProducts(products, locale);

  return applyImportCurrencyToProducts(localizedProducts, locale);
}

export async function getProductsPage(
  locale = defaultLocale,
  offset = 0,
  limit = 40,
) {
  const products = await prisma.product.findMany({
    skip: offset,
    take: limit,
    orderBy: { productId: "asc" },
    include: productInclude,
  });
  const pageProducts = products.slice(0, limit);
  const localizedProducts = localizeProducts(pageProducts, locale);

  return {
    products: await applyImportCurrencyToProducts(localizedProducts, locale),
    nextOffset: offset + pageProducts.length,
    hasMore: products.length === limit,
  };
}

export async function getProductById(productId, locale = defaultLocale) {
  const parsedProductId = Number(productId);

  if (!Number.isInteger(parsedProductId)) {
    return null;
  }

  const product = await prisma.product.findUnique({
    where: { productId: parsedProductId },
    include: productInclude,
  });

  const localizedProduct = localizeProduct(product, locale);

  return applyImportCurrency(localizedProduct, locale);
}

export async function getProductsByIds(productIds = [], locale = defaultLocale) {
  const parsedProductIds = [...new Set(
    productIds.map(Number).filter((productId) => Number.isInteger(productId) && productId > 0)
  )];

  if (parsedProductIds.length === 0) {
    return [];
  }

  const products = await prisma.product.findMany({
    where: { productId: { in: parsedProductIds } },
    include: productInclude,
  });
  const localizedProducts = localizeProducts(products, locale);

  return applyImportCurrencyToProducts(localizedProducts, locale);
}

export async function updateProduct(productId, data) {
  const parsedProductId = Number(productId);

  if (!Number.isInteger(parsedProductId)) {
    return null;
  }

  const currentProduct = await prisma.product.findUnique({
    where: { productId: parsedProductId },
    select: {
      title: true,
      merk: true,
      detail: true,
    },
  });

  if (!currentProduct) {
    return null;
  }

  return prisma.product.update({
    where: { productId: parsedProductId },
    data: {
      ...getProductLocalizedJsonUpdateData(data, currentProduct),
      produsen: typeof data.produsen === "string" ? data.produsen : undefined,
      variants: Array.isArray(data.variants)
        ? {
            deleteMany: {},
            create: getVariantCreateData(data.variants),
          }
        : undefined,
    },
    include: productInclude,
  });
}

export async function getSitemapProducts() {
  return prisma.product.findMany({
    select: {
      productId: true,
      title: true,
      merk: true,
      detail: true,
    },
    orderBy: { productId: "asc" },
  });
}