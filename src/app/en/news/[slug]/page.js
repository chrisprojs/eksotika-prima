import NewsDetailPage, {
  generateNewsDetailMetadata,
} from "@/app/news/[slug]/NewsDetailPage";
import { connection } from "next/server";

export async function generateMetadata(props) {
  return generateNewsDetailMetadata({ ...props, locale: "en" });
}

export default async function EnglishNewsDetail(props) {
  await connection();
  return <NewsDetailPage {...props} locale="en" />;
}