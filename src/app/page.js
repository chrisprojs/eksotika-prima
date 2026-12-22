import HomePage from "@/app/HomePage";
import { connection } from "next/server";
import { getMetadataAlternates, getTranslations } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

const meta = getTranslations("id").meta.home;
const imageUrl = `${siteUrl}/asset/product/Minyak%20Cap%20Tawon%20Super/330%20ml.jpg`;

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: meta.title,
  description: meta.description,
  keywords: meta.keywords,
  openGraph: {
    title: meta.title,
    description: meta.openGraphDescription,
    url: siteUrl,
    siteName: "Eksotika Prima",
    type: "website",
    images: [
      {
        url: imageUrl,
        alt: "Supplier Minyak Gosok Terbesar - Eksotika Prima",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: meta.title,
    description: meta.openGraphDescription,
    images: [imageUrl],
  },
  alternates: getMetadataAlternates("/", "id"),
};

export default async function Home() {
  await connection();
  return <HomePage locale="id" />;
}