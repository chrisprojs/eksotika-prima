Website: https://christian-antonius-portfolio.netlify.app/

# Eksotika Prima

Eksotika Prima is a rub oil supplier from Makassar to Jakarta. This website helps pharmacies and oil sellers see products and product details.

## Data and API architecture

The Next.js project owns the website UI and server-rendered pages. It does not
connect to a database or own database migrations. Product, variant, and news
data are managed by the Go backend in
`../eksotika-prima-backend`; Next.js server-rendered pages read that data
directly from the backend's public endpoints. The cart also reads public
product data directly from the backend.

Set `BACKEND_API_URL` to the backend origin (without `/api/v1`) for server-side
requests and `NEXT_PUBLIC_BACKEND_API_URL` for browser-side public reads. Both
default to `https://eksotika-prima-backend-general.vercel.app`. Configure
`ADMIN_API_KEY` only in the Go backend. The Next.js `src/app/api` directory is
removed; admin clients call the backend's protected `/api/v1/admin/...`
endpoints directly with `Authorization: Bearer <ADMIN_API_KEY>`. Never put the
key in website code or expose it with a `NEXT_PUBLIC_` prefix.

Public product reads use `GET /api/v1/products?description=false`.
Public news reads use `GET /api/v1/news?contentHtml=false`. Set the
`Accept-Language` header to `en` or `id` to select the content language; it
defaults to `en`. The optional description/content flags default to false so
list pages do not transfer long text fields. Detail pages request the full text
explicitly. Both endpoints also support `limit` and `offset`. Public reads do
not pass through Next.js API routes. Images are served from `public/asset` at
`/asset/...`.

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

Localized values remain stored by the backend as JSON objects with `id` and
`en` keys. The public API returns the selected language as a plain string and
hides records without the requested language's required slug/title.

Create a product through the protected backend API:

```powershell
Invoke-RestMethod -Method Post `
  -Uri "http://localhost:8081/api/v1/admin/products" `
  -Headers @{ Authorization = "Bearer your-admin-key" } `
  -ContentType "application/json" `
  -Body '{
    "title": { "id": "Contoh Produk", "en": "Example Product" },
    "merk": { "id": "Contoh Merek", "en": "Example Brand" },
    "produsen": "Contoh Produsen",
    "detail": { "id": "Deskripsi produk.", "en": "Product description." },
    "variants": [
      { "size": "100 ml", "weight": 0.1, "fromPrice": 0, "price": 10000 }
    ]
  }'
```

## Dynamic news page

Flow:

```txt
Admin sends news HTML + product IDs
        |
        v
/api/v1/admin/news -> Go backend admin news API
        |
        v
News + NewsProduct tables (product IDs only)
        |
        +--> Next.js loads related products from the Go backend product API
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
src/lib/newsService.js
src/lib/newsHtml.js
```

Admin integrations should call the backend management API directly, using its
admin key. For example:

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://localhost:8081/api/v1/admin/news `
  -Headers @{ Authorization = "Bearer your-admin-key" } `
  -ContentType "application/json" `
  -Body '{
    "slug": { "id": "contoh-berita", "en": "example-news" },
    "title": { "id": "Contoh Berita", "en": "Example News" },
    "category": "Education",
    "summary": { "id": "Ringkasan pendek berita.", "en": "Short summary." },
    "contentHtml": {
      "id": "<h2>Judul Bagian</h2><p>Isi berita.</p>",
      "en": "<h2>Section heading</h2><p>News content.</p>"
    },
    "isPublished": true,
    "coverImage": null,
    "productIds": [1, 2]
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
