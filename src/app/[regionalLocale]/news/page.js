import NewsListPage from "@/app/news/NewsListPage";
import { metadata as englishMetadata } from "@/app/en/news/page";
import { connection } from "next/server";
import { getRegionalMetadata } from "@/lib/i18n";

export async function generateMetadata({ params }) {
  const { regionalLocale } = await params;
  return getRegionalMetadata(englishMetadata, "/news", regionalLocale);
}

export default async function RegionalEnglishNews({ params }) {
  await connection();
  const { regionalLocale } = await params;
  return <NewsListPage locale={regionalLocale} />;
}
