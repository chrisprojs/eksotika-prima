"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NewsCard from "@/components/newsCard/page";
import { getMorePublishedNews } from "@/app/news/actions";

const PAGE_SIZE = 20;

export default function NewsList({ initialNews, locale, text }) {
  const [news, setNews] = useState(initialNews);
  const [hasMore, setHasMore] = useState(initialNews.length === PAGE_SIZE);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const sentinelRef = useRef(null);
  const isLoadingRef = useRef(false);

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingRef.current) {
      return;
    }

    isLoadingRef.current = true;
    setIsLoading(true);
    setError(null);

    try {
      const nextNews = await getMorePublishedNews(locale, news.length);
      if (!Array.isArray(nextNews)) {
        throw new Error("News response must be an array");
      }

      setNews((currentNews) => [...currentNews, ...nextNews]);
      setHasMore(nextNews.length === PAGE_SIZE);
    } catch (loadError) {
      console.error("Error loading more news:", loadError);
      setError(text.loadError);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, [hasMore, locale, news.length, text.loadError]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!hasMore || error || !sentinel) {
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
  }, [error, hasMore, loadMore]);

  return (
    <>
      <section className="news-list-grid">
        {news.map((item) => (
          <NewsCard news={item} key={item.newsId} locale={locale} />
        ))}
      </section>
      {hasMore ? (
        <div className="news-list-pagination" ref={sentinelRef}>
          {isLoading ? (
            <section
              className="news-list-grid news-list-loading"
              aria-label={text.loading}
              aria-busy="true"
            >
              <p className="news-list-loading-label" role="status">
                <span className="news-list-loading-indicator" aria-hidden="true" />
                {text.loading}
              </p>
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  className="news-card-skeleton"
                  aria-hidden="true"
                  key={index}
                >
                  <div className="news-skeleton-block news-card-skeleton-image" />
                  <div className="news-card-skeleton-body">
                    <div className="news-skeleton-block news-skeleton-date" />
                    <div className="news-skeleton-block news-skeleton-title" />
                    <div className="news-skeleton-block news-skeleton-summary" />
                    <div className="news-skeleton-block news-skeleton-meta" />
                  </div>
                </div>
              ))}
            </section>
          ) : null}
          {error ? (
            <div role="alert">
              <p>{error}</p>
              <button type="button" onClick={loadMore}>
                {text.retry}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
