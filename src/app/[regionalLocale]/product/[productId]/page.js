import ProductDetailPage, {
  generateProductDetailMetadata,
} from "@/app/product/[productId]/ProductDetailPage";
import { connection } from "next/server";

export async function generateMetadata(props) {
  const { regionalLocale } = await props.params;
  return generateProductDetailMetadata({ ...props, locale: regionalLocale });
}

export default async function RegionalEnglishProductDetail(props) {
  await connection();
  const { regionalLocale } = await props.params;
  return <ProductDetailPage {...props} locale={regionalLocale} />;
}
