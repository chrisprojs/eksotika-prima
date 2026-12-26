import HomePage from "@/app/HomePage";
import { metadata as englishMetadata } from "@/app/en/page";
import { connection } from "next/server";
import { getRegionalMetadata } from "@/lib/i18n";

export async function generateMetadata({ params }) {
  const { regionalLocale } = await params;
  return getRegionalMetadata(englishMetadata, "/", regionalLocale);
}

export default async function RegionalEnglishHome({ params }) {
  await connection();
  const { regionalLocale } = await params;
  return <HomePage locale={regionalLocale} />;
}
