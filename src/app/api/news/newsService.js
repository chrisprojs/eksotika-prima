import { Prisma } from "@/generated/news-client";
import { getProductsByIds } from "@/app/api/products/productService";
import newsPrisma from "@/lib/newsPrisma";
import {
  getNewsLocalizedJsonCreateData,
  getNewsLocalizedJsonUpdateData,
  getNewsSupportedLocales,
  localizeNews,
  localizeNewsList,
} from "@/lib/dbLocalization";
import { defaultLocale, normalizeLocale } from "@/lib/i18n";

const newsInclude = {
  products: true,
};

function shouldIgnorePublicNewsFilter() {
  return process.env.IGNORE_PUBLIC_NEWS?.trim().toLowerCase() === "true";
}

function toUtcSqlDate(date = new Date()) {
  return date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, "");
}

function getPublicNewsCondition(now = new Date()) {
  if (shouldIgnorePublicNewsFilter()) {
    return null;
  }

  return Prisma.sql`n."isPublished" = 1 AND datetime(n."createdAt") <= datetime(${toUtcSqlDate(now)})`;
}

function getWhereSql(conditions = []) {
  return conditions.length
    ? Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`
    : Prisma.empty;
}

function getNewsWriteData(data, { partial = false, currentRecord = {} } = {}) {
  const newsData = {};

  if (!partial || data.category !== undefined) {
    newsData.category = data.category || "Education";
  }

  if (!partial || data.coverImage !== undefined) {
    newsData.coverImage = data.coverImage || null;
  }

  if (!partial || data.isPublished !== undefined) {
    newsData.isPublished = data.isPublished ?? true;
  }

  return {
    ...newsData,
    ...(partial
      ? getNewsLocalizedJsonUpdateData(data, currentRecord)
      : getNewsLocalizedJsonCreateData(data)),
  };
}

function getSlugJsonPath(locale = defaultLocale) {
  return `$.${normalizeLocale(locale)}`;
}

async function getNewsIds({
  now = new Date(),
  category,
  productId,
  limit,
  offset,
} = {}) {
  const publicCondition = getPublicNewsCondition(now);
  const conditions = publicCondition ? [publicCondition] : [];
  const productJoin = productId
    ? Prisma.sql`INNER JOIN "NewsProduct" np ON np."newsId" = n."newsId"`
    : Prisma.empty;
  const limitSql = limit !== undefined ? Prisma.sql`LIMIT ${limit}` : Prisma.empty;
  const offsetSql = offset ? Prisma.sql`OFFSET ${offset}` : Prisma.empty;

  if (category) {
    conditions.push(Prisma.sql`n."category" = ${category}`);
  }

  if (productId) {
    conditions.push(Prisma.sql`np."productId" = ${Number(productId)}`);
  }

  const rows = await newsPrisma.$queryRaw`
    SELECT n."newsId"
    FROM "News" n
    ${productJoin}
    ${getWhereSql(conditions)}
    ORDER BY datetime(n."createdAt") DESC, n."newsId" DESC
    ${limitSql}
    ${offsetSql}
  `;

  return rows.map((row) => row.newsId);
}

async function getNewsByIds(newsIds = []) {
  if (newsIds.length === 0) {
    return [];
  }

  const order = new Map(newsIds.map((newsId, index) => [newsId, index]));
  const newsList = await newsPrisma.news.findMany({
    where: {
      newsId: { in: newsIds },
    },
    include: newsInclude,
  });

  return newsList.sort((a, b) => order.get(a.newsId) - order.get(b.newsId));
}

async function findNewsIdByLocalizedSlug(slug, locale, now) {
  const normalizedLocale = normalizeLocale(locale);
  const slugJsonPath = getSlugJsonPath(normalizedLocale);
  const allowPlainSlug = normalizedLocale === defaultLocale ? 1 : 0;
  const publicCondition = getPublicNewsCondition(now);
  const conditions = publicCondition ? [publicCondition] : [];

  conditions.push(Prisma.sql`(
    (${allowPlainSlug} = 1 AND n."slug" = ${slug})
    OR (json_valid(n."slug") AND json_extract(n."slug", ${slugJsonPath}) = ${slug})
  )`);

  const rows = await newsPrisma.$queryRaw`
    SELECT n."newsId"
    FROM "News" n
    ${getWhereSql(conditions)}
    ORDER BY datetime(n."createdAt") DESC
    LIMIT 1
  `;

  return rows[0]?.newsId || null;
}

async function hydrateNewsProducts(newsList, locale) {
  const productIds = [
    ...new Set(
      newsList.flatMap((news) =>
        (Array.isArray(news.products) ? news.products : []).map((item) =>
          Number(item.productId)
        )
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

export function getProductLinks(productIds = []) {
  return productIds.map((productId) => ({
    productId: Number(productId),
  }));
}

export async function getPublishedNewsList(
  locale = defaultLocale,
  now = new Date(),
  { limit, offset } = {},
) {
  const newsIds = await getNewsIds({ now, limit, offset });
  const newsList = await getNewsByIds(newsIds);
  const localizedNews = localizeNewsList(newsList, locale);

  return hydrateNewsProducts(localizedNews, locale);
}

export async function getPublishedNewsBySlug(
  slug,
  locale = defaultLocale,
  now = new Date(),
) {
  const newsId = await findNewsIdByLocalizedSlug(slug, locale, now);
  if (!newsId) {
    return null;
  }

  const news = await newsPrisma.news.findUnique({
    where: { newsId },
    include: newsInclude,
  });
  const localizedNews = localizeNews(news, locale);
  if (!localizedNews) {
    return null;
  }

  const [hydratedNews] = await hydrateNewsProducts([localizedNews], locale);
  return hydratedNews;
}

export async function getNewsSectionByCategory(locale = defaultLocale, now = new Date()) {
  const [educationNewsIds, crazyNewsIds] = await Promise.all([
    getNewsIds({ now, category: "Education", limit: 3 }),
    getNewsIds({ now, category: "Crazy News", limit: 3 }),
  ]);
  const [educationNews, crazyNews] = await Promise.all([
    getNewsByIds(educationNewsIds),
    getNewsByIds(crazyNewsIds),
  ]);
  const localizedNews = localizeNewsList([...educationNews, ...crazyNews], locale);
  const hydratedNews = await hydrateNewsProducts(localizedNews, locale);
  const educationCount = localizeNewsList(educationNews, locale).length;

  return {
    educationNews: hydratedNews.slice(0, educationCount),
    crazyNews: hydratedNews.slice(educationCount),
  };
}

export async function getLatestNewsByProductId(
  productId,
  locale = defaultLocale,
  now = new Date(),
) {
  const newsIds = await getNewsIds({ now, productId, limit: 3 });
  const localizedNews = localizeNewsList(await getNewsByIds(newsIds), locale);

  return hydrateNewsProducts(localizedNews, locale);
}

function addLocalizedNewsFields(news) {
  const supportedLocales = getNewsSupportedLocales(news);

  return {
    createdAt: news.createdAt,
    updatedAt: news.updatedAt,
    supportedLocales,
    localized: Object.fromEntries(
      supportedLocales.map((locale) => {
        const localizedNews = localizeNews(news, locale);
        return [
          locale,
          {
            slug: localizedNews.slug,
            title: localizedNews.title,
            summary: localizedNews.summary,
            contentHtml: localizedNews.contentHtml,
          },
        ];
      }),
    ),
  };
}

export async function getSitemapNewsList(now = new Date()) {
  const publicCondition = getPublicNewsCondition(now);
  const rows = await newsPrisma.$queryRaw`
    SELECT n."slug", n."createdAt", n."updatedAt"
    FROM "News" n
    ${getWhereSql(publicCondition ? [publicCondition] : [])}
    ORDER BY datetime(n."updatedAt") DESC
  `;

  return rows.map(addLocalizedNewsFields);
}

export async function getLlmsNewsList(now = new Date()) {
  const publicCondition = getPublicNewsCondition(now);
  const rows = await newsPrisma.$queryRaw`
    SELECT n."slug", n."title", n."summary", n."createdAt", n."updatedAt"
    FROM "News" n
    ${getWhereSql(publicCondition ? [publicCondition] : [])}
    ORDER BY datetime(n."updatedAt") DESC
  `;

  return rows.map(addLocalizedNewsFields);
}

export async function createNews(data) {
  return newsPrisma.news.create({
    data: {
      ...getNewsWriteData(data),
      products: {
        create: getProductLinks(data.productIds),
      },
    },
    include: newsInclude,
  });
}

export async function updateNews(newsId, data) {
  const currentNews = await newsPrisma.news.findUnique({
    where: { newsId },
    select: {
      slug: true,
      title: true,
      summary: true,
      contentHtml: true,
    },
  });

  if (!currentNews) {
    return null;
  }

  return newsPrisma.news.update({
    where: { newsId },
    data: {
      ...getNewsWriteData(data, {
        partial: true,
        currentRecord: currentNews,
      }),
      products: Array.isArray(data.productIds)
        ? {
            deleteMany: {},
            create: getProductLinks(data.productIds),
          }
        : undefined,
    },
    include: newsInclude,
  });
}
