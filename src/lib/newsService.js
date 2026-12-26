import { BackendApiError, requestBackend } from "@/lib/backendApi";
import {
  backendContentLocales,
  defaultLocale,
  getLocaleLanguageTag,
} from "@/lib/i18n";
import { getProductsByIds } from "@/lib/productService";

function newsQuery({
  slug,
  limit,
  offset,
  category,
  productId,
  contentHtml = false,
} = {}) {
  const params = new URLSearchParams({
    contentHtml: String(contentHtml),
  });
  if (slug) params.set("slug", slug);
  if (limit !== undefined) params.set("limit", String(limit));
  if (offset !== undefined) params.set("offset", String(offset));
  if (category) params.set("category", category);
  if (productId !== undefined) params.set("productId", String(productId));
  return params;
}

async function fetchNewsList(options) {
  const news = await requestBackend(`/news?${newsQuery(options)}`, {
    headers: {
      "Accept-Language": getLocaleLanguageTag(options?.locale ?? defaultLocale),
    },
  });
  if (!Array.isArray(news)) {
    throw new Error("Backend news response was not a list");
  }
  return news;
}

async function fetchAllNews(locale) {
  const newsList = [];
  let offset = 0;
  while (true) {
    const page = await fetchNewsList({ locale, limit: 100, offset });
    newsList.push(...page);
    if (page.length < 100) {
      return newsList;
    }
    offset += page.length;
  }
}

async function hydrateNewsProducts(newsList, locale) {
  const productIds = [
    ...new Set(
      newsList.flatMap((news) =>
        (Array.isArray(news.products) ? news.products : [])
          .map((item) => Number(item.productId))
          .filter((productId) => Number.isSafeInteger(productId) && productId > 0),
      ),
    ),
  ];
  const products = await getProductsByIds(productIds, locale);
  const productsById = new Map(
    products.map((product) => [product.productId, product]),
  );

  return newsList.map((news) => ({
    ...news,
    products: (Array.isArray(news.products) ? news.products : [])
      .map((item) => ({
        ...item,
        product: productsById.get(Number(item.productId)),
      }))
      .filter((item) => item.product),
  }));
}

export async function getPublishedNewsList(
  locale = defaultLocale,
  _now = new Date(),
  options = {},
) {
  const newsList = await fetchNewsList({
    locale,
    limit: options.limit,
    offset: options.offset,
    category: options.category,
    productId: options.productId,
    contentHtml: options.contentHtml === true,
  });
  return hydrateNewsProducts(newsList, locale);
}

export async function getPublishedNewsBySlug(
  slug,
  locale = defaultLocale,
  _now = new Date(),
  includeContent = false,
) {
  const params = newsQuery({ slug, contentHtml: includeContent });
  try {
    const news = await requestBackend(`/news?${params}`, {
      headers: { "Accept-Language": getLocaleLanguageTag(locale) },
    });
    if (!news || typeof news !== "object" || Array.isArray(news)) {
      return null;
    }
    const [hydratedNews] = await hydrateNewsProducts([news], locale);
    return hydratedNews;
  } catch (error) {
    if (error instanceof BackendApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getNewsSectionByCategory(locale = defaultLocale) {
  const [educationNews, crazyNews] = await Promise.all([
    fetchNewsList({ locale, category: "Education", limit: 3 }),
    fetchNewsList({ locale, category: "Crazy News", limit: 3 }),
  ]);
  const hydrated = await hydrateNewsProducts(
    [...educationNews, ...crazyNews],
    locale,
  );
  return {
    educationNews: hydrated.slice(0, educationNews.length),
    crazyNews: hydrated.slice(educationNews.length),
  };
}

export async function getLatestNewsByProductId(
  productId,
  locale = defaultLocale,
) {
  return hydrateNewsProducts(
    await fetchNewsList({ locale, productId, limit: 3 }),
    locale,
  );
}

export function getProductLinks(productIds = []) {
  return productIds.map((productId) => ({
    productId: Number(productId),
  }));
}

export async function getSitemapNewsList() {
  const newsByLocale = await Promise.all(
    backendContentLocales.map(async (locale) => [
      locale,
      await fetchAllNews(locale),
    ]),
  );
  const newsById = new Map();
  for (const [locale, newsList] of newsByLocale) {
    for (const news of newsList) {
      const localized = newsById.get(news.newsId) || {
        newsId: news.newsId,
        createdAt: news.createdAt,
        updatedAt: news.updatedAt,
        supportedLocales: [],
        localized: {},
      };
      localized.supportedLocales.push(locale);
      localized.localized[locale] = {
        slug: news.slug,
        title: news.title,
        summary: news.summary,
      };
      if (news.updatedAt > localized.updatedAt) {
        localized.updatedAt = news.updatedAt;
      }
      newsById.set(news.newsId, localized);
    }
  }
  return [...newsById.values()].sort(
    (left, right) => new Date(right.updatedAt) - new Date(left.updatedAt),
  );
}

export async function getLlmsNewsList() {
  return getSitemapNewsList();
}

