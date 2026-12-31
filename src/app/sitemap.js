import { getSitemapNewsList } from "@/lib/newsService";
import { getSitemapProducts } from "@/lib/productService";
import {
  defaultLocale,
  getContentLocaleForSiteLocale,
  getLanguageCode,
  getLocalizedUrl,
  getPrimarySiteLocalesForContentLocale,
} from "@/lib/i18n";
import { connection } from "next/server";

const sitemapLocales = [
  "id",
  "en",
  "zh",
  "ar",
  "de",
  "fr",
  "es",
  "pt",
  "ja",
  "ko",
];

function alternatesForLocalizedPaths(localizedPaths) {
  return {
    languages: Object.fromEntries(
      Object.entries(localizedPaths).map(([locale, path]) => [
        getLanguageCode(locale),
        getLocalizedUrl(path, locale),
      ])
    ),
    "x-default": getLocalizedUrl(
      Object.values(localizedPaths)[0],
      defaultLocale
    ),
  };
}

function sitemapAlternates(path) {
  const localizedPaths = Object.fromEntries(
    sitemapLocales.map((locale) => [locale, path])
  );

  return alternatesForLocalizedPaths(localizedPaths);
}

function localizedSitemapEntries(path, options = {}) {
  return sitemapLocales.map((locale) => ({
    url: getLocalizedUrl(path, locale),
    ...options,
    alternates: sitemapAlternates(path),
  }));
}

function localizedProductSitemapEntries(product) {
  const supportedLocales = (product.supportedLocales || []).flatMap(
    getPrimarySiteLocalesForContentLocale
  );
  const localizedPaths = Object.fromEntries(
    supportedLocales.map((locale) => [locale, `/product/${product.productId}`])
  );

  return supportedLocales.map((locale) => ({
    url: getLocalizedUrl(localizedPaths[locale], locale),
    changeFrequency: "monthly",
    priority: 0.7,
    alternates: alternatesForLocalizedPaths(localizedPaths),
  }));
}

function localizedNewsSitemapEntries(news) {
  const supportedLocales = (news.supportedLocales || []).flatMap(
    getPrimarySiteLocalesForContentLocale
  );
  const localizedPaths = Object.fromEntries(
    supportedLocales
      .map((locale) => {
        const contentLocale = getContentLocaleForSiteLocale(locale);
        return [
          locale,
          `/news/${news.localized?.[contentLocale]?.slug || news.localized?.en?.slug || ""}`,
        ];
      })
      .filter(([, path]) => !path.endsWith("/")),
  );

  return supportedLocales.map((locale) => ({
    url: getLocalizedUrl(localizedPaths[locale], locale),
    lastModified: news.updatedAt || news.createdAt,
    changeFrequency: "monthly",
    priority: 0.7,
    alternates: alternatesForLocalizedPaths(localizedPaths),
  }));
}

export default async function sitemap() {
  await connection();
  const buildTime = new Date();
  const [products, newsList] = await Promise.all([
    getSitemapProducts(),
    getSitemapNewsList(),
  ]);

  const latestNewsDate = newsList[0]?.updatedAt || newsList[0]?.createdAt;
  const homepageLastModified = latestNewsDate || buildTime;
  const newsPageLastModified = latestNewsDate || buildTime;

  const staticRoutes = [
    ...localizedSitemapEntries("/", {
      lastModified: homepageLastModified,
      changeFrequency: "weekly",
      priority: 1,
    }),
    ...localizedSitemapEntries("/product", {
      changeFrequency: "monthly",
      priority: 0.8,
    }),
    ...localizedSitemapEntries("/news", {
      lastModified: newsPageLastModified,
      changeFrequency: "daily",
      priority: 0.8,
    }),
    ...localizedSitemapEntries("/contact", {
      changeFrequency: "yearly",
      priority: 0.7,
    }),
  ];

  return [
    ...staticRoutes,
    ...products.flatMap((product) => localizedProductSitemapEntries(product)),
    ...newsList.flatMap((news) => localizedNewsSitemapEntries(news)),
  ];
}
