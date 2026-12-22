import ProductDetailPage, {
  generateProductDetailMetadata,
} from "@/app/product/[productId]/ProductDetailPage";
import { connection } from "next/server";

export async function generateMetadata(props) {
  return generateProductDetailMetadata({ ...props, locale: "en" });
}

export default async function EnglishSearchProduct(props) {
  await connection();
  return <ProductDetailPage {...props} locale="en" />;
}