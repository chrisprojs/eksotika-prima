import NewsListPage from "@/app/news/NewsListPage";
import { connection } from "next/server";
import { getMetadataAlternates, getTranslations } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

const meta = getTranslations("id").meta.news;

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: meta.title,
  description: meta.description,
  alternates: getMetadataAlternates("/news", "id"),
};

export default async function NewsPage() {
  await connection();
  return <NewsListPage locale="id" />;
}