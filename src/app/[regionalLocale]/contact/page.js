import ContactPage from "@/app/contact/ContactPage";
import { metadata as englishMetadata } from "@/app/en/contact/page";
import { getRegionalMetadata } from "@/lib/i18n";

export async function generateMetadata({ params }) {
  const { regionalLocale } = await params;
  return getRegionalMetadata(englishMetadata, "/contact", regionalLocale);
}

export default async function RegionalEnglishContact({ params }) {
  const { regionalLocale } = await params;
  return <ContactPage locale={regionalLocale} />;
}
