import ProductDetailPage, {
  generateProductDetailMetadata,
} from "@/app/product/[productId]/ProductDetailPage";
import { connection } from "next/server";

export async function generateMetadata(props) {
  return generateProductDetailMetadata({ ...props, locale: "id" });
}

export default async function SearchProduct(props) {
  await connection();
  return <ProductDetailPage {...props} locale="id" />;
}