import NewsDetailPage, {
  generateNewsDetailMetadata,
} from "@/app/news/[slug]/NewsDetailPage";
import { connection } from "next/server";

export async function generateMetadata(props) {
  const { regionalLocale } = await props.params;
  return generateNewsDetailMetadata({ ...props, locale: regionalLocale });
}

export default async function RegionalEnglishNewsDetail(props) {
  await connection();
  const { regionalLocale } = await props.params;
  return <NewsDetailPage {...props} locale={regionalLocale} />;
}
