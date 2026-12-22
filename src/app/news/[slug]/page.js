import NewsDetailPage, {
  generateNewsDetailMetadata,
} from "@/app/news/[slug]/NewsDetailPage";
import { connection } from "next/server";

export async function generateMetadata(props) {
  return generateNewsDetailMetadata({ ...props, locale: "id" });
}

export default async function NewsDetail(props) {
  await connection();
  return <NewsDetailPage {...props} locale="id" />;
}