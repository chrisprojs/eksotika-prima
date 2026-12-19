CREATE TABLE "News" (
    "newsId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Education',
    "summary" TEXT NOT NULL,
    "contentHtml" TEXT NOT NULL,
    "coverImage" TEXT,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "NewsProduct" (
    "newsId" INTEGER NOT NULL,
    "productId" INTEGER NOT NULL,
    PRIMARY KEY ("newsId", "productId"),
    CONSTRAINT "NewsProduct_newsId_fkey" FOREIGN KEY ("newsId") REFERENCES "News" ("newsId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "News_slug_key" ON "News"("slug");
