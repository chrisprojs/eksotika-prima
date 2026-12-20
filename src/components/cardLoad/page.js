import React from "react";
import { getProductsPage } from "@/app/api/products/productService";
import CardLoadClient from "./CardLoadClient";
import { PRODUCT_PAGE_SIZE } from "./constants";
import "./page.css";

async function CardLoad({
  searchable = false,
  locale = "id",
  loadMoreMode = "scroll",
}) {
  const page = await getProductsPage(locale, 0, PRODUCT_PAGE_SIZE);

  return (
    <CardLoadClient
      initialPage={page}
      searchable={searchable}
      locale={locale}
      loadMoreMode={loadMoreMode}
    />
  );
}

export default CardLoad;
