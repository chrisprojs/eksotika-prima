Website: https://christian-antonius-portfolio.netlify.app/

# Eksotika Prima

Eksotika Prima is a rub oil supplier from Makassar to Jakarta. This website helps pharmacies and oil sellers see products and product details.

## Database setup

Product data remains in the website's main Turso libSQL database. News and
news-to-product links are stored in a separate libSQL database and queried
directly by Next.js; related products remain in the main database and are
hydrated using the saved product IDs.

```txt
prisma/schema.prisma
        |
        v
prisma/migrations/
        |
        v
DATABASE_URL + TURSO_AUTH_TOKEN
        |
        v
Main Turso libSQL database
        |
        v
Product + Variant tables

prisma/news/schema.prisma
        |
        v
prisma/news/migrations/
        |
        v
NEWS_DATABASE_URL + NEWS_TURSO_AUTH_TOKEN
        |
        v
Separate news libSQL database
News + NewsProduct (product IDs only)
```

Main files:

```txt
prisma/schema.prisma
prisma/migrations/
src/lib/prisma.js
prisma/news/schema.prisma
prisma/news/migrations/
src/lib/newsPrisma.js
```

Environment variables:

```env
DATABASE_URL="libsql://your-database-name.turso.io"
TURSO_AUTH_TOKEN="your-turso-token"
NEWS_DATABASE_URL="libsql://your-separate-news-database.turso.io"
NEWS_TURSO_AUTH_TOKEN="your-news-database-token"
# Optional override for the shipping API only (news does not use this API)
BACKEND_API_URL="https://eksotika-prima-backend-general.vercel.app/api/v1"
```

If both databases use the same Turso token, `NEWS_TURSO_AUTH_TOKEN` can be
omitted. Keep database credentials server-only; do not use the `NEXT_PUBLIC_`
prefix.

## Cart shipping details

The cart saves recipient details in an AES-256-GCM encrypted, HttpOnly,
SameSite=Lax cookie that expires after 90 days. Generate a secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Set the generated value as `CHECKOUT_COOKIE_SECRET` in `.env.local` and in the
production hosting environment. Keep it server-only; do not use a
`NEXT_PUBLIC_` variable or commit the secret. The cart uses the shipping API's
country search and ECO, REGULAR, and EXPRESS rate quotes.

Generate Prisma client:

```powershell
npm run prisma:generate
```

Create a new migration after changing `prisma/schema.prisma`:

```powershell
npx prisma migrate dev --name your_migration_name --create-only
```

Apply main database migrations to Turso:

Prisma CLI cannot apply migrations directly to `libsql://` with this setup. Apply the SQL files to Turso using Turso CLI or a libSQL script.

```powershell
Get-Content -Raw .\prisma\migrations\20251110173201_init\migration.sql | turso db shell YOUR_DB_NAME
```

For a new news database, apply its migration to that database instead:

```powershell
Get-Content -Raw .\prisma\news\migrations\20261219140000_init_news\migration.sql | turso db shell YOUR_NEWS_DB_NAME
```

Apply later news migrations from `prisma/news/migrations/` to the same news
database, in timestamp order. Turso migrations are applied from SQL because
Prisma Migrate does not connect directly to `libsql://` with this adapter.

## Database localization

Localized text is saved as JSON inside the same text column.
Indonesian text uses the `id` key. English text uses the `en` key.
If English text is missing, that row is not shown on English pages.

```txt
Browser opens /en/product/1 or /en/news/story
        |
        v
Next.js reads localized news directly from the separate news database
        |
        v
Next.js loads linked Product records from the main database
        |
        v
Product text uses src/lib/dbLocalization.js
        |
        v
Page shows localized news and products. News without an English slug is hidden
```

JSON column pattern:

```json
{
  "id": "Minyak Cap Tawon",
  "en": "Tawon Oil"
}
```

Main fields that can contain localized JSON:

```txt
Product: title, merk, detail
News:    slug, title, summary, contentHtml (stored in news-db)

`produsen` stays plain text and is not localized.

Rows without `en` are hidden from English pages and English API responses.
```

Apply localization migration to Turso:

```powershell
Get-Content -Raw .\prisma\migrations\20260710000000_add_database_localization\migration.sql | turso db shell YOUR_DB_NAME
```

Example product English update:

```sql
UPDATE Product
SET title = json_set(
        CASE WHEN json_valid(title) AND json_type(title) = 'object'
             THEN title
             ELSE json_object('id', title)
        END,
        '$.en',
        'Bear Brand Balm'
    ),
    merk = json_set(
        CASE WHEN json_valid(merk) AND json_type(merk) = 'object'
             THEN merk
             ELSE json_object('id', merk)
        END,
        '$.en',
        'Bear'
    ),
    detail = json_set(
        CASE WHEN json_valid(detail) AND json_type(detail) = 'object'
             THEN detail
             ELSE json_object('id', detail)
        END,
        '$.en',
        'Original multipurpose rubbing balm.'
    )
WHERE productId = 39;
```

Example product update by API:

```powershell
Invoke-RestMethod -Method Put `
  -Uri "http://localhost:3000/api/admins?product_id=39" `
  -Headers @{ "admin-key" = "your-admin-key" } `
  -ContentType "application/json" `
  -Body '{
    "titleEn": "Bear Brand Balm",
    "merkEn": "Bear",
    "detailEn": "Original multipurpose rubbing balm."
  }'
```

Example news update by API:

```powershell
Invoke-RestMethod -Method Put `
  -Uri "http://localhost:3000/api/news?news_id=1" `
  -Headers @{ "admin-key" = "your-admin-key" } `
  -ContentType "application/json" `
  -Body '{
    "slugEn": "5-rubbing-oils-to-help-relieve-stomach-aches",
    "titleEn": "5 Rubbing Oils to Help Relieve Stomach Aches"
  }'
```

Example news create body with JSON text:

```json
{
  "slug": {
    "id": "contoh-berita",
    "en": "example-news"
  },
  "title": {
    "id": "Contoh Berita",
    "en": "Example News"
  },
  "summary": {
    "id": "Ringkasan pendek berita.",
    "en": "Short news summary."
  },
  "contentHtml": {
    "id": "<p>Isi berita bahasa Indonesia.</p>",
    "en": "<p>English news content.</p>"
  },
  "productIds": [1]
}
```
## Set up the separate news database

Generate both Prisma clients and apply the news database migration:

```powershell
npm run prisma:generate
Get-Content -Raw .\prisma\news\migrations\20261219140000_init_news\migration.sql | turso db shell YOUR_NEWS_DB_NAME
```

For existing news in the main database, set both database URLs and run the
copy before applying the main database migration that removes its old news
tables:

```powershell
npm run news:transfer
```

The transfer preserves news IDs, localized text, publication dates, and
related product IDs. It can be rerun to sync records and links. After
confirming the transfer, apply
`prisma/migrations/20261219140000_move_news_to_separate_database/migration.sql`
to the main database to remove its old `News` and `NewsProduct` tables. Do not
apply that drop migration before the transfer completes.

## Dynamic news page

Flow:

```txt
Admin sends news HTML + product IDs
        |
        v
/api/news -> separate news database
        |
        v
News + NewsProduct tables (product IDs only)
        |
        +--> Next.js loads related products from the main database
        |
        v
/news/[slug]
        |
        +--> left: news HTML
        |
        +--> right: related products
```

Main files:

```txt
src/app/news/page.js
src/app/news/[slug]/page.js
src/app/api/news/route.js
src/app/api/news/newsService.js
src/lib/newsHtml.js
```

Create news by API:

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://localhost:3000/api/news `
  -Headers @{ "admin-key" = "your-admin-key" } `
  -ContentType "application/json" `
  -Body '{
    "slug": "contoh-berita",
    "title": "Contoh Berita",
    "summary": "Ringkasan pendek berita.",
    "contentHtml": "<h2>Judul Bagian</h2><p>Isi berita bisa pakai HTML.</p>",
    "coverImage": null,
    "productIds": [1, 2]
  }'
```

Edit news by API:

```powershell
Invoke-RestMethod -Method Put `
  -Uri "http://localhost:3000/api/news?news_id=1" `
  -Headers @{ "admin-key" = "your-admin-key" } `
  -ContentType "application/json" `
  -Body '{
    "slug": "contoh-berita-update",
    "title": "Contoh Berita Update",
    "summary": "Ringkasan baru.",
    "contentHtml": "<p>Isi berita baru.</p>",
    "productIds": [1]
  }'
```

Open news page:

```txt
http://localhost:3000/news
http://localhost:3000/news/contoh-berita
```

## Important note

News HTML is saved in the database as `contentHtml`.

The page removes dangerous tags like `<script>` before showing the HTML.

## Home Page

![Home Page](documentation/1.jpg)

## Product Detail Page

![Product Detail Page](documentation/2.jpg)

## Product Page

![Product Page](documentation/3.jpg)
