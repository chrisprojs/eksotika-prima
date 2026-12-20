"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import Card from "../card/page";
import { getMoreProducts } from "./actions";
import { PRODUCT_PAGE_SIZE } from "./constants";
import { getTranslations } from "@/lib/i18n";

function CardLoadClient({
  initialPage,
  searchable = false,
  locale = "id",
  loadMoreMode,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [products, setProducts] = useState(initialPage.products);
  const [nextOffset, setNextOffset] = useState(initialPage.nextOffset);
  const [hasMore, setHasMore] = useState(initialPage.hasMore);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinelRef = useRef(null);
  const isLoadingRef = useRef(false);
  const text = getTranslations(locale).productList;

  const filteredProducts = products.filter((product) =>
    product.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingRef.current) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);
    setError(false);

    try {
      const nextPage = await getMoreProducts(locale, nextOffset);

      if (
        !Array.isArray(nextPage.products) ||
        !Number.isSafeInteger(nextPage.nextOffset) ||
        typeof nextPage.hasMore !== "boolean"
      ) {
        throw new Error("Invalid product page response");
      }

      setProducts((currentProducts) => [
        ...currentProducts,
        ...nextPage.products,
      ]);
      setNextOffset(nextPage.nextOffset);
      setHasMore(nextPage.hasMore);
    } catch (loadError) {
      console.error("Error loading more products:", loadError);
      setError(true);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, [hasMore, locale, nextOffset]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (
      loadMoreMode !== "scroll" ||
      !hasMore ||
      error ||
      !sentinel
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "300px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [error, hasMore, loadMore, loadMoreMode]);

  return (
    <>
      {searchable && (
        <div className="product-bar">
          <input
            type="text"
            placeholder={text.searchPlaceholder}
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="product-input"
          />
        </div>
      )}
      <div className="cardLoad-grid">
        {filteredProducts.map((product) => (
          <Card key={product.productId} product={product} locale={locale} />
        ))}
      </div>
      {hasMore && loadMoreMode === "scroll" ? (
        <div className="cardLoad-pagination-sentinel" ref={sentinelRef} />
      ) : null}
      {isLoading ? (
        <section
          className="cardLoad-grid cardLoad-loading"
          aria-label={text.loadingMore}
          aria-busy="true"
        >
          <p className="cardLoad-loading-label" role="status">
            <span className="cardLoad-loading-spinner" aria-hidden="true" />
            {text.loadingMore}
          </p>
          {Array.from({ length: 6 }, (_, index) => (
            <div className="cardLoad-skeleton" aria-hidden="true" key={index}>
              <div className="cardLoad-skeleton-image" />
              <div className="cardLoad-skeleton-body">
                <div className="cardLoad-skeleton-line cardLoad-skeleton-title" />
                <div className="cardLoad-skeleton-line cardLoad-skeleton-badge" />
                <div className="cardLoad-skeleton-line cardLoad-skeleton-price" />
              </div>
            </div>
          ))}
        </section>
      ) : null}
      {error ? (
        <div className="cardLoad-load-error" role="alert">
          <p>{text.loadError}</p>
          <button type="button" onClick={loadMore}>
            {text.retry}
          </button>
        </div>
      ) : null}
      {hasMore && loadMoreMode === "button" ? (
        <div className="cardLoad-load-more">
          <button
            type="button"
            onClick={loadMore}
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {text.loadMore}
            <ChevronDown size={18} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </>
  );
}

export default CardLoadClient;