"use server";

import { getPublishedNewsList } from "@/lib/newsService";
import { normalizeLocale, siteLocales } from "@/lib/i18n";

const PAGE_SIZE = 20;
const MAX_NEWS_OFFSET = 100_000;

export async function getMorePublishedNews(locale, offset) {
  if (!siteLocales.includes(locale)) {
    throw new Error("Unsupported news locale");
  }

  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > MAX_NEWS_OFFSET
  ) {
    throw new Error("Invalid news offset");
  }

  return getPublishedNewsList(normalizeLocale(locale), new Date(), {
    limit: PAGE_SIZE,
    offset,
  });
}
