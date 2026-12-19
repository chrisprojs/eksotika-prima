import { createClient } from "@libsql/client";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

const sourceUrl = process.env.DATABASE_URL;
const targetUrl = process.env.NEWS_DATABASE_URL;

if (!sourceUrl) {
  throw new Error("DATABASE_URL must point to the existing main database");
}
if (!targetUrl) {
  throw new Error("NEWS_DATABASE_URL must point to the separate news database");
}
if (sourceUrl === targetUrl) {
  throw new Error("DATABASE_URL and NEWS_DATABASE_URL must be different");
}

function createDatabaseClient(url, authToken) {
  return createClient(
    url.startsWith("file:") ? { url } : { url, authToken },
  );
}

const source = createDatabaseClient(sourceUrl, process.env.TURSO_AUTH_TOKEN);
const target = createDatabaseClient(
  targetUrl,
  process.env.NEWS_TURSO_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN,
);

try {
  const [newsResult, linksResult] = await Promise.all([
    source.execute(`
      SELECT newsId, slug, title, category, summary, contentHtml, coverImage,
             isPublished, createdAt, updatedAt
      FROM News
      ORDER BY newsId
    `),
    source.execute(`
      SELECT newsId, productId
      FROM NewsProduct
      ORDER BY newsId, productId
    `),
  ]);

  await target.execute("DELETE FROM NewsProduct");

  for (const row of newsResult.rows) {
    await target.execute({
      sql: `
        INSERT INTO News (
          newsId, slug, title, category, summary, contentHtml, coverImage,
          isPublished, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(newsId) DO UPDATE SET
          slug = excluded.slug,
          title = excluded.title,
          category = excluded.category,
          summary = excluded.summary,
          contentHtml = excluded.contentHtml,
          coverImage = excluded.coverImage,
          isPublished = excluded.isPublished,
          createdAt = excluded.createdAt,
          updatedAt = excluded.updatedAt
      `,
      args: [
        row.newsId,
        row.slug,
        row.title,
        row.category,
        row.summary,
        row.contentHtml,
        row.coverImage,
        row.isPublished,
        row.createdAt,
        row.updatedAt,
      ],
    });
  }

  for (const row of linksResult.rows) {
    await target.execute({
      sql: `
        INSERT INTO NewsProduct (newsId, productId)
        VALUES (?, ?)
        ON CONFLICT(newsId, productId) DO NOTHING
      `,
      args: [row.newsId, row.productId],
    });
  }

  console.log(
    `Copied ${newsResult.rows.length} news records and ${linksResult.rows.length} product links.`,
  );
} finally {
  source.close();
  target.close();
}
