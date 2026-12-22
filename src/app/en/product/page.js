import ProductClient from "@/app/product/ProductClient";
import { connection } from "next/server";
import { getMetadataAlternates, getTranslations } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

const meta = getTranslations("en").meta.product;
const imageUrl = `${siteUrl}/asset/product/Minyak%20Cap%20Tawon%20Super/330%20ml.jpg`;

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: meta.title,
  description: meta.description,
  keywords: meta.keywords,
  openGraph: {
    title: meta.title,
    description: meta.description,
    url: `${siteUrl}/en/product`,
    type: "website",
    images: [
      {
        url: imageUrl,
        alt: meta.title,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: meta.title,
    description: meta.twitterDescription,
    images: [imageUrl],
  },
  alternates: getMetadataAlternates("/product", "en"),
};

export default async function EnglishProductPage() {
  await connection();
  return <ProductClient locale="en" />;
}