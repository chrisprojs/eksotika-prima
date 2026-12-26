import ProductClient from "@/app/product/ProductClient";
import { metadata as englishMetadata } from "@/app/en/product/page";
import { connection } from "next/server";
import { getRegionalMetadata } from "@/lib/i18n";

export async function generateMetadata({ params }) {
  const { regionalLocale } = await params;
  return getRegionalMetadata(englishMetadata, "/product", regionalLocale);
}

export default async function RegionalEnglishProducts({ params }) {
  await connection();
  const { regionalLocale } = await params;
  return <ProductClient locale={regionalLocale} />;
}
