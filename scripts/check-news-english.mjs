import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());
const backendURL =
  process.env.BACKEND_API_URL ||
  "https://eksotika-prima-backend-general.vercel.app/api/v1";
const response = await fetch(
  `${backendURL.replace(/\/+$/, "")}/news/llms`,
);
if (!response.ok) {
  throw new Error(`News API request failed (${response.status})`);
}

const rows = await response.json();
const report = rows.map((row) => {
  const { slug, title, summary, contentHtml } = row.localized?.en || {};
  const fields = { slug, title, summary, contentHtml };
  const badFields = Object.entries(fields)
    .filter(([, value]) => typeof value === "string" && /â|Ã|�|\.\.\.<\/p>|\.\.\.$/.test(value))
    .map(([field]) => field);

  return {
    newsId: row.newsId,
    enSlug: slug || "",
    enTitleLength: title?.length || 0,
    enSummaryLength: summary?.length || 0,
    enContentLength: contentHtml?.length || 0,
    badFields,
    enContentPreview: String(contentHtml || "").slice(0, 140),
  };
});

console.log(JSON.stringify(report, null, 2));